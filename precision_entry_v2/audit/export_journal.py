#!/usr/bin/env python3
"""Export and reconcile the LIVE paper journal (data/bot.sqlite). Read-only: the journal is never modified.
Run on the Mac where the bot runs:
    python3 audit/export_journal.py                  # export + flags + corrected re-verification via OKX public data
    python3 audit/export_journal.py --offline        # export + flags only (no network)
Writes audit_out/ (CSV + journal_audit.md). It contains no Telegram token or other secret."""
import argparse, csv, json, os, sqlite3, sys
from collections import defaultdict, Counter
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from pe2 import okx
from pe2.live import trade_r, uk
from pe2.execution import COST
from audit.metrics import stats, fmt_row, HEAD, day

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLOSED = ("TP HIT", "SL HIT", "TIME EXIT")


def snapshot(src, dst):
    s = sqlite3.connect(f"file:{src}?mode=ro", uri=True)
    d = sqlite3.connect(dst)
    s.backup(d); s.close()
    return d


def rows(db, table):
    try:
        cur = db.execute(f"SELECT * FROM {table}")
    except sqlite3.OperationalError:
        return []
    cols = [c[0] for c in cur.description]
    return [dict(zip(cols, r)) for r in cur.fetchall()]


def write_csv(path, data):
    if not data:
        open(path, "w").write(""); return
    keys = sorted({k for d in data for k in d})
    with open(path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=keys); w.writeheader(); w.writerows(data)


def corrected_exit(s):
    """Re-run the exit from the actual fill time with OKX 1m candles; trade prints settle partial/conflicting minutes."""
    sg = -1 if s["side"] == "SHORT" else 1
    S, T, t0 = sg * s["sl"], sg * s["tp1"], s["fill_ts"]
    end = min(t0 + COST["max_hold_h"] * 3_600_000, okx.server_time_ms() - 60_000)
    c1 = okx.history_candles(s["inst"], "1m", t0 - t0 % 60_000, end)
    for ts, o, h, l, c, *_ in c1:
        H, L = (h, l) if sg == 1 else (-l, -h)
        a, b = L <= S, H >= T
        if not (a or b):
            continue
        if ts < t0 or (a and b):
            pr = okx.trades_between(s["inst"], max(ts, t0), ts + 60_000)
            hit = next(((("SL" if sg * p <= S else "TP"), t) for t, p, *_ in pr if sg * p <= S or sg * p >= T), None)
            if hit is None:
                if ts < t0:
                    continue
                return dict(status="UNKNOWN", why="SL and TP in one minute; no prints", t_out=ts + 60_000)
            return dict(status="SL HIT" if hit[0] == "SL" else "TP HIT", px=s["sl"] if hit[0] == "SL" else s["tp1"], t_out=hit[1], by="trade prints")
        return dict(status="SL HIT" if a else "TP HIT", px=s["sl"] if a else s["tp1"], t_out=ts + 60_000, by="1m")
    if c1 and c1[-1][0] + 60_000 >= t0 + COST["max_hold_h"] * 3_600_000:
        return dict(status="TIME EXIT", px=c1[-1][4], t_out=c1[-1][0] + 60_000, by="1m")
    return dict(status="OPEN", t_out=None)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", default=os.path.join(ROOT, "data", "bot.sqlite"))
    ap.add_argument("--out", default=os.path.join(ROOT, "audit_out"))
    ap.add_argument("--offline", action="store_true")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    db = snapshot(a.db, os.path.join(a.out, "bot_snapshot.sqlite"))
    sig, ev, alerts, sess, skips = (rows(db, t) for t in ("signals", "events", "alerts", "session", "skips"))
    for s in sig:
        d = json.loads(s.pop("data") or "{}")
        s.update(regime=d.get("regime"), quote=json.dumps(d.get("quote")), level=d.get("level"), trigger=d.get("trigger"))
    write_csv(os.path.join(a.out, "signals_all.csv"), sig)
    write_csv(os.path.join(a.out, "events.csv"), ev)
    write_csv(os.path.join(a.out, "session.csv"), sess)
    write_csv(os.path.join(a.out, "skips.csv"), skips)
    cats = {}
    if not a.offline:
        try:
            cats = {i: v["category"] for i, v in okx.instruments().items()}
        except okx.OkxError as e:
            print("instrument metadata unavailable:", e)
    evs = defaultdict(list)
    for e in ev:
        evs[e["signal_id"]].append(e)
    alert_keys = {x["key"] for x in alerts}
    trades = [s for s in sig if s["fill_ts"] is not None]
    # ---- flags
    flags = []
    def flag(s, code, note):
        flags.append(dict(id=s["id"], inst=s["inst"], code=code, note=note))
    by_inst = defaultdict(list)
    for t in trades:
        by_inst[t["inst"]].append(t)
    losses_by_day, stop_time = defaultdict(list), {}
    for t in sorted([t for t in trades if t["status"] in CLOSED and t["exit_ts"]], key=lambda t: t["exit_ts"]):
        d = day(t["exit_ts"]); losses_by_day[d].append(t)
        L = [x for x in losses_by_day[d] if (x["r"] or 0) <= 0]
        pnl = sum((x["r"] or 0) * 0.25 for x in losses_by_day[d])
        if d not in stop_time and (len(L) >= 3 or pnl <= -1.0):
            stop_time[d] = t["exit_ts"]
    for s in sig:
        if s["id"].startswith("WATCH") and (s["fill_px"] is not None or s["r"] is not None):
            flag(s, "WATCH_BECAME_TRADE", "watch row has fill/result")
        if s["confirm_ts"] and s["created_ts"] - s["confirm_ts"] > 60_000:
            flag(s, "STALE_ALERT", f"alert {(s['created_ts'] - s['confirm_ts']) / 1000:.0f}s after confirmation")
        if s["model"] != "A" and not s["id"].startswith("WATCH") and s["id"] not in alert_keys:
            flag(s, "NO_ALERT_KEY", "signal without dedupe key")
        if cats and cats.get(s["inst"], "unknown") != "crypto":
            flag(s, "NON_CRYPTO", cats.get(s["inst"], "unknown/delisted"))
    for t in trades:
        if t["exit_ts"] and t["exit_ts"] - 60_000 < t["fill_ts"]:
            flag(t, "EXIT_IN_ENTRY_MINUTE", "exit decided on a 1m candle that began before the entry (pre-entry prices may have been used)")
        d = day(t["created_ts"])
        if d in stop_time and t["created_ts"] > stop_time[d]:
            flag(t, "ENTRY_AFTER_SESSION_STOP", f"stop reached {uk(stop_time[d])}")
        for o in by_inst[t["inst"]]:
            if o is t or o["fill_ts"] < t["fill_ts"]:
                continue
            if o["fill_ts"] < (t["exit_ts"] or 1 << 62) and o["fill_ts"] >= t["fill_ts"] and o["id"] != t["id"]:
                flag(o, "OVERLAP_OPPOSITE" if o["side"] != t["side"] else "OVERLAP_SAME_SIDE", f"open while {t['id']} was open")
        if t["status"] in CLOSED and t["r"] is not None and t["exit_px"] is not None:
            r_fix, _, _ = trade_r(t["side"], t["method"], t["fill_px"], t["sl"], t["exit_px"], t["status"], t["tick"], funding_rate=0.0)
            if abs(r_fix - t["r"]) > 0.02:
                flag(t, "R_DENOMINATOR", f"journal r={t['r']:.3f} vs fill-based r (no funding)={r_fix:.3f}")
        ch = [e["status"] for e in sorted(evs[t["id"]], key=lambda e: e["ts"])]
        if not ch or ch[0] not in ("PAPER FILLED", "WAITING FOR ENTRY"):
            flag(t, "EVENT_CHAIN", f"events: {ch}")
    write_csv(os.path.join(a.out, "flags.csv"), flags)
    # ---- corrected re-verification
    recon = []
    for t in sorted(trades, key=lambda t: t["fill_ts"]):
        r0 = dict(id=t["id"], inst=t["inst"], category=cats.get(t["inst"], "?"), model=t["model"], method=t["method"], side=t["side"],
                  regime=t["regime"], confirm_uk=uk(t["confirm_ts"], "%d %b %H:%M:%S") if t["confirm_ts"] else None,
                  alert_uk=uk(t["created_ts"], "%d %b %H:%M:%S"), fill_uk=uk(t["fill_ts"], "%d %b %H:%M:%S"), fill_px=t["fill_px"],
                  sl=t["sl"], tp1=t["tp1"], rr_alert=t["rr"], status_journal=t["status"], exit_px_journal=t["exit_px"],
                  exit_uk_journal=uk(t["exit_ts"], "%d %b %H:%M") if t["exit_ts"] else None, r_journal=t["r"],
                  flags=";".join(sorted({f["code"] for f in flags if f["id"] == t["id"]})))
        if not a.offline:
            try:
                c = corrected_exit(t)
                r0.update(status_corrected=c["status"], exit_corrected_uk=uk(c["t_out"], "%d %b %H:%M:%S") if c.get("t_out") else None,
                          exit_px_corrected=c.get("px"), decided_by=c.get("by"), why=c.get("why"))
                if c["status"] in CLOSED:
                    try:
                        fr = okx.funding_between(t["inst"], t["fill_ts"], c["t_out"])
                    except okx.OkxError:
                        fr = None
                    r, cost, fund = trade_r(t["side"], t["method"], t["fill_px"], t["sl"], c["px"], c["status"], t["tick"], funding_rate=fr)
                    r0.update(r_corrected=r, costs_corrected=cost, funding_corrected=fund, funding_verified=fr is not None, t_out=c["t_out"])
            except okx.OkxError as e:
                r0.update(status_corrected="UNVERIFIED", why=str(e))
        recon.append(r0)
        print(f"{r0['inst'][:-10]:10} {r0['side']:5} {r0['model']} fill {r0['fill_uk']} {r0['status_journal']:9} r={r0['r_journal']} "
              f"-> {r0.get('status_corrected')} r={r0.get('r_corrected')}", flush=True)
    write_csv(os.path.join(a.out, "trades_reconciled.csv"), recon)
    # ---- summary
    L = ["# Live paper journal audit", "",
         f"Signals: {len(sig)} · trades with a fill: {len(trades)} · flags: {len(flags)}", "",
         "## Funnel (all statuses)", "", "| Status | Count |", "|---|---|"]
    L += [f"| {k} | {v} |" for k, v in Counter(s["status"] for s in sig).most_common()]
    L += ["", "## Flags", "", "| Code | Count |", "|---|---|"] + [f"| {k} | {v} |" for k, v in Counter(f["code"] for f in flags).most_common()]
    for label, key, tkey in (("journal (original accounting)", "r_journal", "exit_uk_journal"), ("corrected", "r_corrected", "t_out")):
        L += ["", f"## Results — {label}", "", HEAD]
        tr = lambda pred: [dict(r=x[key], t_in=next(t["fill_ts"] for t in trades if t["id"] == x["id"]), t_out=x.get("t_out"))
                           for x in recon if x.get(key) is not None and pred(x)]
        L.append(fmt_row("All", stats(tr(lambda x: True))))
        for fld in ("model", "side", "regime", "category"):
            for v in sorted({str(x.get(fld)) for x in recon}):
                L.append(fmt_row(f"{fld} = {v}", stats(tr(lambda x, v=v, fld=fld: str(x.get(fld)) == v))))
    open(os.path.join(a.out, "journal_audit.md"), "w").write("\n".join(L))
    print("\n".join(L[:40]))
    print(f"\nWrote {a.out}/ — send the whole folder (no secrets inside).")


if __name__ == "__main__":
    main()
