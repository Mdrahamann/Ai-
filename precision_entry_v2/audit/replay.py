#!/usr/bin/env python3
"""Replay the ORIGINAL live-bot logic (tag pe2-v2-original) candle by candle on OKX history, then simulate
entry/exit twice: (1) exactly as the original live tracker did, (2) corrected. Prints every signal.
Entry quotes are NOT available historically: the entry is bounded with real OKX trade prints in the
alert window [confirm+8s, confirm+60s] (the live scan ran 8 s after the close and took ~10-30 s).
Usage: python3 audit/replay.py ARB XRP RESOLV FLOKI --start 2026-12-15T01:45"""
import argparse, json, os, sys
from datetime import datetime, timezone
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from zoneinfo import ZoneInfo
from pe2 import okx
from pe2.series import Series
from pe2.models import Ctx, model_a, model_b, model_c
from pe2.regime import Regime
from pe2.execution import net_rr, worst_fill, COST, half_spread
from audit import okxhist as H
from collections import Counter

UK = ZoneInfo("Europe/London")
uk = lambda ms: datetime.fromtimestamp(ms / 1000, timezone.utc).astimezone(UK).strftime("%d %b %H:%M:%S")
CFG = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "config.example.json")))


def scan_signals(inst, tick, c5, c15, c1h, start, end):
    """Every entry signal the original bot would have produced (confirm on the candle that just closed)."""
    out, seen = [], set()
    for k5 in range(len(c5)):
        T = c5[k5][0] + 300_000
        if T < start or T > end:
            continue
        w5 = c5[max(0, k5 - 299):k5 + 1]
        w15 = [r for r in c15 if r[0] + 900_000 <= T][-300:]
        w1h = [r for r in c1h if r[0] + 3_600_000 <= T][-300:]
        if min(len(w5), len(w15), len(w1h)) < 120:
            continue
        reg = Regime(Series(w1h, "1h"))
        for side, mir in (("LONG", False), ("SHORT", True)):
            ctx = Ctx(inst, side, tick, Series(w5, "5m", mir), Series(w15, "15m", mir), Series(w1h, "1h", mir), reg)
            rej = Counter()
            for o in model_a(ctx) + model_b(ctx, rej) + model_c(ctx, rej):
                key = (o["model"], side, o["confirm_ts"])
                if o["confirm_ts"] == T and key not in seen:
                    seen.add(key)
                    out.append((ctx, o))
    return out


def evaluate(inst, tick, ctx, o, c1m, fund):
    side, sg = ctx.side, (1 if ctx.side == "LONG" else -1)
    model = o["model"]; method = CFG["entry_method"][model]; sk = CFG["stop_kind"][model]
    T = o["confirm_ts"]
    sl, tp = (o["stop_struct"] if sk == "struct" else o["stop_va"]), o["tp1"]
    rec = dict(inst=inst, model=model, side=side, method=method, confirm=uk(T), regime=o["regime"],
               close=sg * o["close"], trigger=sg * o["trigger"] if o.get("trigger") else None)
    if tp is None:
        return dict(rec, status="SKIP no target")
    plan = o["close"]
    if plan <= sl + tick or plan >= tp:
        return dict(rec, status="SKIP invalid price")
    rr = net_rr(method, plan, sl, tp, tick)
    rec.update(sl=sg * sl, tp=sg * tp, rr_alert=round(rr, 2))
    if rr < CFG["min_net_rr"]:
        return dict(rec, status="SKIP R:R")
    worst = worst_fill(method, sl, tp, tick, CFG["min_net_rr"])
    rec["worst"] = sg * worst
    # ---- entry: real trade prints in the alert window (aggressor side matching our order where possible)
    tr = H.trades(inst, T + 8_000, T + 60_000)
    want = "buy" if side == "LONG" else "sell"
    prints = [t for t in tr if t[3] == want] or tr
    if not prints:
        return dict(rec, status="UNKNOWN entry (no trades in alert window)")
    lp = [sg * t[1] for t in prints]                       # long space
    mid = next((t for t in prints if t[0] >= T + 30_000), prints[-1])
    ok = [x - half_spread(abs(x), tick) <= worst and x > sl for x in lp]
    if not any(ok):
        return dict(rec, status="MISSED (all alert-window prints beyond worst fill)", entry_range=(min(lp) * sg, max(lp) * sg))
    rec.update(entry_time=uk(mid[0]), entry=mid[1], entry_lo=min(t[1] for t in prints), entry_hi=max(t[1] for t in prints),
               entry_certain=all(ok))
    E, Te = sg * mid[1], mid[0]
    # ---- exits
    m1 = [r for r in c1m if r[0] >= T]
    rec["orig"] = exit_scan(m1, sl, tp, sg, start_ts=T)                       # original tracker: from the confirm minute
    rec["corr"] = exit_corrected(inst, m1, sl, tp, sg, Te)
    for key in ("orig", "corr"):
        x = rec[key]
        if x["reason"] in ("SL", "TP"):
            px = sg * x["px"]
            if key == "orig":                                              # original live close_trade() formula
                fee_in = COST["taker"] * abs(E)
                cost = fee_in + (COST["maker"] * abs(px) if x["reason"] == "TP" else (COST["taker"] + COST["slip"]) * abs(px) + half_spread(abs(px), tick))
                risk = (plan - sl) + COST["taker"] * abs(plan) + (COST["taker"] + COST["slip"]) * abs(sl) + half_spread(abs(sl), tick)
                x.update(cost=cost, r=((px - E) - cost) / risk, funding=0.0)
            else:
                f = sum(r for t, r in fund if Te < t <= x["ts"]) * abs(E) * sg
                fee_in = COST["taker"] * abs(E) + COST["slip"] * abs(E)
                cost = fee_in + (COST["maker"] * abs(px) if x["reason"] == "TP" else (COST["taker"] + COST["slip"]) * abs(px) + half_spread(abs(px), tick)) + f
                risk = (E - sl) + COST["taker"] * abs(E) + COST["slip"] * abs(E) + (COST["taker"] + COST["slip"]) * abs(sl) + half_spread(abs(sl), tick)
                x.update(cost=cost, r=((px - E) - cost) / risk, funding=f)
            x["time"] = uk(x["ts"])
    rec["status"] = "FILLED"
    return rec


def exit_scan(m1, sl, tp, sg, start_ts):
    for ts, o, h, l, c, *_ in m1:
        H_, L_ = (h, l) if sg == 1 else (-l, -h)
        a, b = L_ <= sl, H_ >= tp
        if a and b:
            return dict(reason="UNKNOWN", ts=ts + 60_000)
        if a or b:
            return dict(reason="SL" if a else "TP", px=sg * (sl if a else tp), ts=ts + 60_000)
    return dict(reason="OPEN")


def exit_corrected(inst, m1, sl, tp, sg, Te):
    """Only prices AFTER the entry count. Partial entry minute and same-minute SL/TP conflicts use trade prints."""
    for ts, o, h, l, c, *_ in m1:
        if ts + 60_000 <= Te:
            continue
        H_, L_ = (h, l) if sg == 1 else (-l, -h)
        a, b = L_ <= sl, H_ >= tp
        if not (a or b):
            continue
        if ts < Te or (a and b):                                         # needs tick-level sequencing
            for t in H.trades(inst, max(ts, Te), ts + 60_000):
                p = sg * t[1]
                if p <= sl:
                    return dict(reason="SL", px=sg * sl, ts=t[0], by="trades")
                if p >= tp:
                    return dict(reason="TP", px=sg * tp, ts=t[0], by="trades")
            if ts < Te:
                continue                                                 # the touch was before entry: ignore it
            return dict(reason="UNKNOWN", ts=ts + 60_000)
        return dict(reason="SL" if a else "TP", px=sg * (sl if a else tp), ts=ts + 60_000, by="1m")
    return dict(reason="OPEN")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("symbols", nargs="+")
    ap.add_argument("--start", default="2026-12-15T01:45")
    ap.add_argument("--out", default="reports/audit_replay.json")
    a = ap.parse_args()
    start = int(datetime.fromisoformat(a.start).replace(tzinfo=timezone.utc).timestamp() * 1000)
    end = (okx.server_time_ms() // 300_000) * 300_000
    ins = okx.instruments()
    res = []
    for s in a.symbols:
        inst = f"{s}-USDT-SWAP"
        tick = ins[inst]["tick"]
        c1h = H.candles(inst, "1h", start - 320 * 3_600_000, end)
        c15 = H.candles(inst, "15m", start - 320 * 900_000, end)
        c5 = H.candles(inst, "5m", start - 320 * 300_000, end)
        c1m = H.candles(inst, "1m", start, end)
        fund = H.funding(inst, start - 86_400_000)
        sigs = scan_signals(inst, tick, c5, c15, c1h, start, end)
        print(f"{inst}: {len(sigs)} entry signals since {uk(start)} (1m candles {len(c1m)})", flush=True)
        for ctx, o in sigs:
            res.append(evaluate(inst, tick, ctx, o, c1m, fund))
    json.dump(res, open(a.out, "w"), indent=1, default=str)
    for r in res:
        o, c = r.get("orig", {}), r.get("corr", {})
        print(f"{r['inst'][:-10]:7} {r['model']} {r['side']:5} conf {r['confirm']} {r['status'][:40]:40} "
              f"entry {r.get('entry')} sl {r.get('sl')} tp {r.get('tp')} | ORIG {o.get('reason')} {o.get('time','')} r={o.get('r', 0):.2f} "
              f"| CORR {c.get('reason')} {c.get('time','')} r={c.get('r', 0):.2f}")


if __name__ == "__main__":
    main()
