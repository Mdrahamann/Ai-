#!/usr/bin/env python3
"""candidate/REPORT_<period>.md from candidate/results_<period>.json plus the corrected old bot (data/backtest_v2.sqlite)."""
import argparse, json, os, sqlite3, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from audit.metrics import stats
from audit.report_v2 import one_per_contract as old_one_per_contract, tr as old_tr
from candidate.backtest import DEV_START, DEV_END, DELAYS, COSTS

FILLED = ("CLOSED", "AMBIGUOUS", "OPEN_AT_DATA_END")


def variant(rows, method, delay, cm):
    """Identical signals; one position or pending setup per contract (both sides) for this method."""
    rs = [r for r in rows if r["method"] == method and ((r["delay"] == delay and r["cm"] == cm) or r["delay"] is None)]
    out, busy = [], {}
    for r in sorted(rs, key=lambda r: (r["T"], r["side"])):
        if busy.get(r["inst"], 0) > r["T"]:
            continue
        out.append(r); busy[r["inst"]] = r["end"]
    return out


def line(name, rs):
    opp = len(rs)
    fil = [r for r in rs if r["status"] in FILLED]
    closed = [r for r in fil if r["status"] == "CLOSED"]
    amb = [r for r in fil if r["status"] == "AMBIGUOUS"]
    s = stats([dict(r=r["r"], t_in=r["t_in"], t_out=r["end"]) for r in closed])
    if not s.get("n"):
        return f"| {name} | {opp} | {len(fil)} | – | – | – | – | – | – | – | {len(amb)} |"
    R = [r["r"] for r in closed]
    lo = (sum(R) + sum(r["r_lo"] for r in amb)) / (len(R) + len(amb)) if amb else s["exp"]
    hi = (sum(R) + sum(r["r_hi"] for r in amb)) / (len(R) + len(amb)) if amb else s["exp"]
    ci = s.get("ci_day")
    pf = "–" if s["pf"] is None else f"{s['pf']:.2f}"
    return (f"| {name} | {opp} | {len(fil)} ({100 * len(fil) / max(opp, 1):.0f}%) | {s['n']} | {s['win']:.1f}% | **{s['exp']:+.3f}** | "
            f"{pf} | {s['maxdd']:.1f} R ({s['maxdd'] * 0.25:.1f}%) | "
            f"{('[%+.2f, %+.2f]' % ci) if ci else 'n small'} | [{lo:+.3f}, {hi:+.3f}] | {len(amb)} |")


HEAD = ("| Variant | Opportunities | Filled (fill rate) | Closed trades | Win % | Net exp R/trade | PF | Max DD (R, % at 0.25% risk) | "
        "95% CI (UK-day clusters) | Exp. bounds incl. ambiguous | Ambiguous |\n|---|---|---|---|---|---|---|---|---|---|---|")


def old_bot(period):
    db = sqlite3.connect(os.path.join(ROOT, "data", "backtest_v2.sqlite"))
    rows = [json.loads(j) for (j,) in db.execute("SELECT j FROM rec")]
    live = [x for x in rows if x["ver"] == "v2d60" and x["model"] in "ABC" and x["method"] == "A" and x["stop_kind"] == "va"
            and x["group"] == "crypto"]
    inp = (lambda x: DEV_START <= x["confirm_ts"] < DEV_END) if period == "dev" else (lambda x: x["confirm_ts"] >= DEV_END)
    out = []
    for name, sel in (("Old bot (corrected, v2d60), BTC+ETH only", lambda x: x["inst"] in ("BTC-USDT-SWAP", "ETH-USDT-SWAP")),
                      ("Old bot (corrected, v2d60), full 30-contract universe", lambda x: True)):
        rs = old_one_per_contract([x for x in live if sel(x) and inp(x)])
        fil = [x for x in rs if x["status"] in ("TP HIT", "SL HIT", "TIME EXIT")]
        s = stats(old_tr(rs))
        ci = s.get("ci_day")
        out.append(f"| {name} | {len(rs)} | {len(fil)} | {s.get('n', 0)} | {s.get('win', 0):.1f}% | **{s.get('exp', 0):+.3f}** | "
                   f"{s.get('pf') or 0:.2f} | {s.get('maxdd', 0):.1f} R | {('[%+.2f, %+.2f]' % ci) if ci else 'n small'} | – | – |")
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--period", choices=("dev", "test"), required=True)
    a = ap.parse_args()
    rows = json.load(open(os.path.join(ROOT, "candidate", f"results_{a.period}.json")))
    L = [f"# Candidate (1H channel breakout, BTC+ETH) — {'development' if a.period == 'dev' else 'UNTOUCHED TEST'} period\n",
         "Pre-registered settings: `candidate/PREREGISTRATION.md`. Paper simulation on OKX candles; one position or pending setup per contract.\n",
         "## Primary comparison (60 s alert delay, normal costs)\n", HEAD]
    for m, name in (("M", "Candidate M: market entry after the 1H close"), ("P", "Candidate P: first-pullback entry on the same signals")):
        L.append(line(name, variant(rows, m, 60, 1.0)))
    L += old_bot(a.period)
    L += ["\n## All pre-registered variants (stress tests; none used for selection)\n", HEAD]
    for m in ("M", "P"):
        for d in DELAYS:
            for cm in COSTS:
                L.append(line(f"{m} · delay {d}s · costs ×{cm:g}", variant(rows, m, d, cm)))
    for side in ("LONG", "SHORT"):
        L.append(line(f"M · 60s · ×1 · {side} only", [r for r in variant(rows, "M", 60, 1.0) if r["side"] == side]))
    for inst in ("BTC-USDT-SWAP", "ETH-USDT-SWAP"):
        L.append(line(f"M · 60s · ×1 · {inst}", [r for r in variant(rows, "M", 60, 1.0) if r["inst"] == inst]))
    pv = variant(rows, "P", 60, 1.0)
    from collections import Counter
    L.append("\nMethod P outcome of opportunities (60 s): " + ", ".join(f"{k} {v}" for k, v in Counter(r["status"] for r in pv).most_common()))
    fund = [r.get("funding_r", 0) for r in variant(rows, "M", 60, 1.0) if r["status"] == "CLOSED"]
    if fund:
        L.append(f"\nAverage funding cost (M, 60 s): {sum(fund) / len(fund):+.4f} R/trade (real OKX rates where history exists, assumed 0.01%/8 h before).")
    out = os.path.join(ROOT, "candidate", f"REPORT_{a.period}.md")
    open(out, "w").write("\n".join(L) + "\n")
    print("\n".join(L))


if __name__ == "__main__":
    main()
