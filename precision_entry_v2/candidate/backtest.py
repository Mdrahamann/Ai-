#!/usr/bin/env python3
"""Candidate backtest: 1H channel breakout, methods M (market) and P (first pullback) on identical signals.
Usage: python3 candidate/backtest.py --period dev|test   (writes candidate/results_<period>.json and appends variants_log.md)"""
import argparse, json, os, sys
from datetime import datetime, timezone
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from pe2 import okx, store
from pe2.series import aggregate
from candidate.engine import (SET, H1, M5, M1, mirror, levels, fill_price, signals, Position, funding_cost, pullback_state)

INSTS = ("BTC-USDT-SWAP", "ETH-USDT-SWAP")
DEV_START = int(datetime(2025, 12, 11, 6, 45, tzinfo=timezone.utc).timestamp() * 1000)
DEV_END = int(datetime(2026, 9, 12, tzinfo=timezone.utc).timestamp() * 1000)
DELAYS = (0, 60, 120, 300)
COSTS = (1.0, 2.0)


def one_minute(db, inst, flip):
    cache = {}

    def get(ts5):
        if ts5 not in cache:
            rows = db.execute("SELECT ts,o,h,l,c FROM candles WHERE inst=? AND bar='1m' AND ts>=? AND ts<? ORDER BY ts",
                              (inst, ts5, ts5 + M5)).fetchall()
            if len(rows) < 5:
                try:
                    raw = okx.history_candles(inst, "1m", ts5, ts5 + M5)
                    store.put_candles(db, inst, "1m", raw)
                    rows = [r[:5] for r in raw]
                except okx.OkxError:
                    rows = []
            cache[ts5] = (mirror(rows) if flip else [tuple(r) for r in rows]) if len(rows) == 5 else None
        return cache[ts5]
    return get


def run_position(fill, t_fill, atr, tick, c5, idx5, get1m, cm):
    """Walk exits from the fill minute: rest of the fill's 5m block in 1m, then 5m candles (1m refinement), 24 h time exit."""
    sl, tp1, tp2 = levels(fill, atr, tick)
    pos = Position(fill, t_fill, sl, tp1, tp2, tick, cm)
    t_end = t_fill + SET["time_exit_h"] * H1
    refine = lambda ts, dur: [r + (M1,) for r in (get1m(ts) or [])] or None if dur == M5 else None
    blk = t_fill - t_fill % M5
    rows = get1m(blk)
    if not rows:
        return None, "NO_1M_DATA"
    last_close = None
    for r in rows:
        if r[0] >= t_fill:
            pos.bar(r[0], M1, *r[1:5], refine=None); last_close = r[4]
    j = idx5.get(blk + M5)
    while j is not None and j < len(c5) and not pos.done:
        ts = c5[j][0]
        if ts + M5 > t_end:                                     # tail inside the last block: minute by minute
            tail = get1m(ts) or []
            for r in tail:
                if r[0] + M1 <= t_end and not pos.done:
                    pos.bar(r[0], M1, *r[1:5]); last_close = r[4]
            break
        pos.bar(ts, M5, *c5[j][1:5], refine=refine); last_close = c5[j][4]
        j += 1
    if not pos.done:
        if c5[-1][0] + M5 < t_end:
            return pos, "OPEN_AT_DATA_END"
        pos.time_exit(last_close, t_end)
    return pos, "CLOSED"


def settle(fund, t_in, t_out):
    """Funding settlements in (t_in, t_out]: real OKX rate inside the funding history, None (assumed cost) before it."""
    have = dict(fund)
    first = fund[0][0] if fund else 1 << 62
    out, t = [], (t_in // (8 * H1) + 1) * 8 * H1
    while t <= t_out:
        out.append((t, have.get(t) if t >= first else None))
        t += 8 * H1
    return out


def simulate(inst, period):
    db = store.market_db()
    meta = json.loads(db.execute("SELECT v FROM meta WHERE k='universe'").fetchone()[0])
    tick = meta["ticks"][inst]
    raw5 = [r[:5] for r in store.load_candles(db, inst, "5m")]
    fund = db.execute("SELECT ts, rate FROM funding WHERE inst=? ORDER BY ts", (inst,)).fetchall()
    lo, hi = (DEV_START, DEV_END) if period == "dev" else (DEV_END, 1 << 62)
    out = []
    for side, flip in (("LONG", False), ("SHORT", True)):
        c5 = mirror(raw5) if flip else raw5
        idx5 = {r[0]: k for k, r in enumerate(c5)}
        h1 = [r[:5] for r in aggregate([r + (0, 0) for r in raw5], "1h")]
        h1 = mirror(h1) if flip else h1
        get1m = one_minute(db, inst, flip)
        sg = -1 if flip else 1
        for s in signals(h1):
            if not lo <= s["T"] < hi:
                continue
            base = dict(inst=inst, side=side, T=s["T"], level=sg * s["level"], atr=s["atr"])
            k0 = idx5.get(s["T"], len(c5))
            pb = pullback_state(s, c5[max(0, k0 - 2):k0 + 12 * SET["pullback_expiry_h"] + 1])
            if pb["state"] not in ("CONFIRMED", "CANCELLED", "EXPIRED"):
                pb = dict(pb, state="EXPIRED" if k0 + 12 * SET["pullback_expiry_h"] < len(c5) else "PENDING_AT_DATA_END", at=pb["expiry"])
            for method in ("M", "P"):
                if method == "M":
                    t_conf = s["T"]
                elif pb["state"] == "CONFIRMED":
                    t_conf = pb["at"]
                else:
                    out.append(dict(base, method="P", delay=None, cm=None, status=pb["state"],
                                    end=pb.get("at", pb["expiry"]))); continue
                for d in DELAYS:
                    t_fill = t_conf + d * 1000
                    rows = get1m(t_fill - t_fill % M5)
                    if not rows:
                        for cm in COSTS:
                            out.append(dict(base, method=method, delay=d, cm=cm, status="NO_1M_DATA", end=t_conf))
                        continue
                    raw = next(r[1] for r in rows if r[0] == t_fill - t_fill % M1)
                    if method == "P" and t_fill >= pb["expiry"]:
                        for cm in COSTS:
                            out.append(dict(base, method=method, delay=d, cm=cm, status="EXPIRED_BEFORE_FILL", end=pb["expiry"]))
                        continue
                    for cm in COSTS:
                        fill = fill_price(raw, tick, cm)
                        pos, st = run_position(fill, t_fill, s["atr"], tick, c5, idx5, get1m, cm)
                        if pos is None:
                            out.append(dict(base, method=method, delay=d, cm=cm, status=st, end=t_conf)); continue
                        rec = dict(base, method=method, delay=d, cm=cm, t_conf=t_conf, t_in=t_fill, fill=sg * fill,
                                   sl=sg * pos.sl, tp1=sg * pos.tp1, tp2=sg * pos.tp2)
                        if st == "OPEN_AT_DATA_END":
                            out.append(dict(rec, status=st, end=1 << 62)); continue
                        if pos.amb:
                            r_lo = pos.r(pos.amb[0], funding_cost(pos, settle(fund, t_fill, pos.amb[0][-1][3]), sg, pos.amb[0]))
                            r_hi = pos.r(pos.amb[1], funding_cost(pos, settle(fund, t_fill, pos.amb[1][-1][3]), sg, pos.amb[1]))
                            out.append(dict(rec, status="AMBIGUOUS", r_lo=r_lo, r_hi=r_hi, end=pos.amb[0][-1][3])); continue
                        t_out = max(e[3] for e in pos.exits)
                        f = funding_cost(pos, settle(fund, t_fill, t_out), sg)
                        out.append(dict(rec, status="CLOSED", r=pos.r(funding=f), funding_r=f / (pos.fill - pos.sl),
                                        exits=[[e[0], sg * e[1], e[2], e[3]] for e in pos.exits], end=t_out))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--period", choices=("dev", "test"), required=True)
    a = ap.parse_args()
    okx._lim.gap = 1 / 6
    rows = []
    for inst in INSTS:
        r = simulate(inst, a.period)
        print(inst, len(r), "records", flush=True)
        rows += r
    path = os.path.join(ROOT, "candidate", f"results_{a.period}.json")
    json.dump(rows, open(path, "w"))
    with open(os.path.join(ROOT, "candidate", "variants_log.md"), "a") as fh:
        fh.write(f"- {datetime.now(timezone.utc):%Y-%m-%d %H:%M} UTC backtest period={a.period}: methods M,P × delays {DELAYS} s × costs {COSTS}; "
                 f"settings {json.dumps(SET)}\n")
    print("wrote", path)


if __name__ == "__main__":
    main()
