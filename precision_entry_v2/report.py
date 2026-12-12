#!/usr/bin/env python3
"""Turn data/backtest.sqlite into reports/BACKTEST_REPORT.md (all numbers computed, nothing typed in)."""
import json, os, random, sqlite3, sys
from collections import defaultdict, Counter
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

ROOT = os.path.dirname(os.path.abspath(__file__))
UK = ZoneInfo("Europe/London")
FILLED = ("TP HIT", "SL HIT", "TIME EXIT")
NOT_SIGNAL = ("RR_REJECT", "NA", "NO_TARGET")
MODELS = {"A": "A trend continuation", "B": "B momentum breakout", "C": "C liquidity reversal", "BASE": "Baseline"}
METH = {"A": "A market after confirm", "B": "B shallow pullback", "C": "C deep structural retest"}


def d(ms):
    return datetime.fromtimestamp(ms / 1000, timezone.utc).astimezone(UK).strftime("%d %b %Y")


def stats(rs, seed=7):
    sig = [r for r in rs if r["status"] not in NOT_SIGNAL]
    fills = sorted([r for r in sig if r["status"] in FILLED], key=lambda r: r["confirm_ts"])
    R = [r["r"] for r in fills]
    wins, losses = [x for x in R if x > 0], [x for x in R if x <= 0]
    eq = pk = dd = 0.0; cl = mcl = 0
    for x in R:
        eq += x; pk = max(pk, eq); dd = max(dd, pk - eq)
        cl = cl + 1 if x <= 0 else 0; mcl = max(mcl, cl)
    st = Counter(r["status"] for r in sig)
    ci = boot(R, seed) if len(R) >= 20 else None
    mean = lambda v: sum(v) / len(v) if v else None
    return dict(signals=len(sig), filled=len(fills), fill_pct=100 * len(fills) / len(sig) if sig else None,
                missed=st["MISSED"], tp_before=sum(1 for r in sig if r["status"] == "MISSED" and "TP" in r.get("why", "")),
                invalidated=st["INVALIDATED"], expired=st["EXPIRED"], unknown=st["UNKNOWN"],
                win=100 * len(wins) / len(R) if R else None, avg_win=mean(wins), avg_loss=mean(losses),
                pf=(sum(wins) / -sum(losses)) if losses and sum(losses) < 0 else None, maxdd=dd,
                exp_trade=mean(R), exp_signal=sum(R) / len(sig) if sig else None, max_consec_loss=mcl, ci=ci,
                delay=mean([r["confirm_delay_min"] for r in sig]), fill_delay=mean([r["delay_min"] for r in fills]),
                dist=mean([r["dist_pct"] for r in sig if "dist_pct" in r]),
                mae=mean([r["mae_r"] for r in fills]), mfe=mean([r["mfe_r"] for r in fills]),
                sl_rate=100 * sum(1 for r in fills if r["status"] == "SL HIT") / len(fills) if fills else None,
                total_r=sum(R))


def boot(R, seed, n=2000):
    rnd = random.Random(seed)
    m = sorted(sum(rnd.choice(R) for _ in R) / len(R) for _ in range(n))
    return m[int(0.025 * n)], m[int(0.975 * n)]


def f(x, p=2, pct=False):
    if x is None:
        return "–"
    return f"{x:.{p}f}" + ("%" if pct else "")


def row(name, s):
    ci = f"[{f(s['ci'][0])}, {f(s['ci'][1])}]" if s["ci"] else "n<20"
    return (f"| {name} | {s['signals']} | {s['filled']} | {f(s['fill_pct'], 1, 1)} | {s['missed']} ({s['tp_before']}) | "
            f"{s['invalidated']} | {s['expired']} | {s['unknown']} | {f(s['win'], 1, 1)} | {f(s['avg_win'])} | {f(s['avg_loss'])} | "
            f"{f(s['pf'])} | {f(s['maxdd'], 1)} | {f(s['exp_trade'], 3)} {ci} | {f(s['exp_signal'], 3)} | {s['max_consec_loss']} |")


HEAD = ("| Config | Signals | Filled | Fill % | Missed (TP-before-entry) | Invalidated | Expired | Unknown | Win % | Avg win R | "
        "Avg loss R | PF | Max DD R | Exp/trade R [95% CI] | Exp/signal R | Max consec. losses |\n|" + "---|" * 16)


def main():
    db = sqlite3.connect(os.path.join(ROOT, "data", "backtest.sqlite"))
    meta = json.loads(db.execute("SELECT v FROM info WHERE k='meta'").fetchone()[0])
    recs = [json.loads(r[0]) for r in db.execute("SELECT j FROM rec")]
    t0, t1 = meta["start_bt"], meta["end"]
    cut1, cut2 = t0 + (t1 - t0) * 0.5, t0 + (t1 - t0) * 0.75
    period = lambda r: "train" if r["confirm_ts"] < cut1 else "validation" if r["confirm_ts"] < cut2 else "test"
    G = defaultdict(list)
    for r in recs:
        G[(r["model"], r["method"], r["stop_kind"], r["gate"])].append(r)
    L = []
    w = L.append
    w("# Precision Entry V2 — backtest report\n")
    w(f"Generated {datetime.now(UK):%d %b %Y %H:%M} UK by `report.py` from `data/backtest.sqlite`. Every number below is computed from simulated "
      "paper trades on OKX USDT-perpetual history; nothing is hand-entered.\n")
    w(f"- Period: {d(t0)} → {d(t1)} ({(t1 - t0) / 86_400_000:.0f} days). Chronological split: train {d(t0)}–{d(cut1)}, "
      f"validation –{d(cut2)}, **untouched test** –{d(t1)}.")
    w(f"- Universe: {len(meta['insts'])} OKX USDT perpetuals (top current 24h quote volume, listed before the period start, non-crypto excluded). "
      "**Survivorship bias remains:** delisted contracts are not available from OKX and are missing.")
    w("- R = net P&L ÷ planned net risk (entry→stop distance + entry and stop-exit costs). Costs: taker 0.05%, maker 0.02%, "
      "slippage 0.02% on market/stop fills, half-spread max(1 tick, 0.01%)/2 on market/stop fills, funding (actual OKX history for the last ~3 months, "
      "otherwise a conservative 0.01% per 8h charged).")
    w("- Limit fills require a trade-through of ≥1 tick. Same-candle conflicts re-sequenced on 1m; unresolved = UNKNOWN (excluded from P&L, counted).")
    w("- 'Signals' = alerts that passed the 2:1 net R:R gate at their planned entry. Missed/invalidated/expired/unknown are not wins or losses.\n")

    # 1. headline: every model x entry method x stop, full period, gated
    w("## 1. All configurations, full period (gated alerts)\n")
    w(HEAD)
    for mo in ("A", "B", "C", "BASE"):
        for me in ("A", "B", "C"):
            for sk in ("struct", "va"):
                rs = G.get((mo, me, sk, True))
                if rs:
                    w(row(f"{mo} / {METH[me]} / {'structural' if sk == 'struct' else 'vol-adj'} stop", stats(rs)))
    w("")

    # 2. entry-method comparison on identical opportunities (ungated)
    w("## 2. Entry methods on identical opportunities (no R:R gate, structural stop, full period)\n")
    w("Same opportunity list for all three methods. Measures the execution problems directly.\n")
    w("| Model / method | Opportunities | Fill % | TP before entry % | Invalidated before entry % | Expired % | Unknown | Avg confirm delay (min) | "
      "Avg distance to entry % | Avg fill delay (min) | SL-hit % of fills | Avg MAE R | Avg MFE R | Exp/trade R | Exp/opportunity R |\n|" + "---|" * 15)
    for mo in ("A", "B", "C"):
        base_ids = None
        for me in ("A", "B", "C"):
            rs = [r for r in G.get((mo, me, "struct", False), []) if r["status"] not in ("NA", "NO_TARGET")]
            n = len(rs)
            if not n:
                continue
            s = stats(rs)
            pc = lambda k: 100 * k / n
            na = sum(1 for r in G.get((mo, me, 'struct', False), []) if r['status'] == 'NA')
            w(f"| {mo} / {METH[me]} (n/a for {na}) | {n} | {f(s['fill_pct'], 1, 1)} | {f(pc(s['tp_before']), 1, 1)} | {f(pc(s['invalidated']), 1, 1)} | "
              f"{f(pc(s['expired']), 1, 1)} | {s['unknown']} | {f(s['delay'], 0)} | {f(s['dist'], 3)} | {f(s['fill_delay'], 0)} | {f(s['sl_rate'], 1, 1)} | "
              f"{f(s['mae'])} | {f(s['mfe'])} | {f(s['exp_trade'], 3)} | {f(s['exp_signal'], 3)} |")
    w("\n'n/a' = that method had no valid price for the opportunity (e.g. structural level not between stop and close).\n")

    # 3. chronological split: select on train, check validation, report test
    w("## 3. Chronological train → validation → untouched test\n")
    w("For each model the configuration (entry method × stop) with the best net expectancy **per signal** on the training period "
      "(minimum 30 filled trades) is selected, then reported unchanged on validation and test.\n")
    w(HEAD)
    chosen = {}
    for mo in ("A", "B", "C", "BASE"):
        best = None
        for (m2, me, sk, gt), rs in G.items():
            if m2 != mo or not gt:
                continue
            s = stats([r for r in rs if period(r) == "train"])
            if s["filled"] >= 30 and (best is None or s["exp_signal"] > best[0]):
                best = (s["exp_signal"], me, sk)
        if not best:
            w(f"| {mo}: no configuration had ≥30 filled training trades | " + "– | " * 15)
            continue
        chosen[mo] = best[1:]
        for p in ("train", "validation", "test"):
            rs = [r for r in G[(mo, best[1], best[2], True)] if period(r) == p]
            w(row(f"{mo} [{METH[best[1]]}, {best[2]}] — {p}", stats(rs)))
    w("")

    # 4. walk-forward
    w("## 4. Walk-forward (3-month rolling selection → next month out-of-sample)\n")
    months = sorted({datetime.fromtimestamp(r['confirm_ts'] / 1000, timezone.utc).strftime('%Y-%m') for r in recs})
    mon = lambda r: datetime.fromtimestamp(r['confirm_ts'] / 1000, timezone.utc).strftime('%Y-%m')
    w("| Model | OOS months | OOS signals | OOS filled | Fill % | Win % | PF | Exp/trade R [95% CI] | Exp/signal R | Max DD R | Configs chosen |\n|" + "---|" * 11)
    for mo in ("A", "B", "C", "BASE"):
        oos, picks = [], Counter()
        cfgs = [(me, sk) for (m2, me, sk, gt) in G if m2 == mo and gt]
        for k in range(3, len(months)):
            train = set(months[k - 3:k])
            best = None
            for me, sk in cfgs:
                s = stats([r for r in G[(mo, me, sk, True)] if mon(r) in train])
                if s["filled"] >= 15 and (best is None or s["exp_signal"] > best[0]):
                    best = (s["exp_signal"], me, sk)
            if best and best[0] > 0:                              # only trade a config that was positive in-sample
                picks[f"{best[1]}/{best[2]}"] += 1
                oos += [r for r in G[(mo, best[1], best[2], True)] if mon(r) == months[k]]
        s = stats(oos)
        ci = f"[{f(s['ci'][0])}, {f(s['ci'][1])}]" if s["ci"] else "n<20"
        w(f"| {MODELS[mo]} | {len(months) - 3} | {s['signals']} | {s['filled']} | {f(s['fill_pct'], 1, 1)} | {f(s['win'], 1, 1)} | {f(s['pf'])} | "
          f"{f(s['exp_trade'], 3)} {ci} | {f(s['exp_signal'], 3)} | {f(s['maxdd'], 1)} | {dict(picks) or 'none positive in-sample'} |")
    w("\nMonths where no configuration was positive in the prior 3 months are sat out (no forced trades).\n")

    # 5. regime
    w("## 5. Performance by market regime (train-selected configuration, full period)\n")
    regs = ("BULL_TREND", "BEAR_TREND", "RANGING", "HIGH_VOLATILITY", "LOW_LIQUIDITY")
    w("| Model | " + " | ".join(regs) + " |\n|" + "---|" * 6)
    for mo, (me, sk) in chosen.items():
        cells = []
        for rg in regs:
            s = stats([r for r in G[(mo, me, sk, True)] if r["regime"] == rg])
            cells.append(f"n={s['filled']}, exp {f(s['exp_trade'], 2)}R, win {f(s['win'], 0, 1)}")
        w(f"| {MODELS[mo]} | " + " | ".join(cells) + " |")
    w("\nCells show filled trades, net expectancy per trade and win rate. Small n = not meaningful.\n")

    # 6. stops
    w("## 6. Structural vs volatility-adjusted structural stop (gated, full period)\n")
    w("| Model / method | Struct: filled, SL-hit %, exp/trade R | Vol-adj: filled, SL-hit %, exp/trade R |\n|---|---|---|")
    for mo in ("A", "B", "C"):
        for me in ("A", "B", "C"):
            a, b = stats(G.get((mo, me, "struct", True), [])), stats(G.get((mo, me, "va", True), []))
            w(f"| {mo} / {METH[me]} | {a['filled']}, {f(a['sl_rate'], 1, 1)}, {f(a['exp_trade'], 3)} | {b['filled']}, {f(b['sl_rate'], 1, 1)}, {f(b['exp_trade'], 3)} |")
    w("")

    # 6b. stop distance vs normal volatility
    w("### 6b. Is the stop inside normal noise? Stop distance in ATR14(15m) units (market entry, structural stop, no R:R gate)\n")
    w("| Model | < 0.5 ATR | 0.5–1 ATR | 1–2 ATR | ≥ 2 ATR |\n|---|---|---|---|---|")
    buckets = [(0, 0.5), (0.5, 1), (1, 2), (2, 1e9)]
    for mo in ("A", "B", "C"):
        rs = [r for r in G.get((mo, "A", "struct", False), []) if r.get("atr15") and "risk_px" in r]
        cells = []
        for lo, hi in buckets:
            s = stats([r for r in rs if lo <= abs(r["risk_px"]) / r["atr15"] < hi])
            cells.append(f"n={s['filled']}, SL-hit {f(s['sl_rate'], 0, 1)}, exp {f(s['exp_trade'])}R")
        w(f"| {MODELS[mo]} | " + " | ".join(cells) + " |")
    w("\nMinimum stop distance chosen on **train** (best exp/trade, ≥30 trades), then applied unchanged to **test** (gated alerts, market entry, structural stop):\n")
    w("| Model | Chosen min stop (ATR) | Train: trades, exp R | Test without rule: trades, exp R [CI] | Test with rule: trades, exp R [CI] |\n|---|---|---|---|---|")
    for mo in ("A", "B", "C"):
        rs = [r for r in G.get((mo, "A", "struct", True), []) if r.get("atr15") and "risk_px" in r]
        best = None
        for th in (0, 0.5, 0.75, 1.0, 1.5):
            s = stats([r for r in rs if period(r) == "train" and abs(r["risk_px"]) / r["atr15"] >= th])
            if s["filled"] >= 30 and (best is None or s["exp_trade"] > best[1]):
                best = (th, s["exp_trade"], s["filled"])
        if not best:
            continue
        t0s = stats([r for r in rs if period(r) == "test"])
        t1s = stats([r for r in rs if period(r) == "test" and abs(r["risk_px"]) / r["atr15"] >= best[0]])
        ci = lambda s: f"[{f(s['ci'][0])}, {f(s['ci'][1])}]" if s["ci"] else "n<20"
        w(f"| {MODELS[mo]} | {best[0]} | {best[2]}, {f(best[1], 3)} | {t0s['filled']}, {f(t0s['exp_trade'], 3)} {ci(t0s)} | {t1s['filled']}, {f(t1s['exp_trade'], 3)} {ci(t1s)} |")
    w("")

    # 7. features
    w("## 7. Do the extra features help? (train-selected configuration; train vs test)\n")
    w("A feature is only worth using as a filter if the split holds on the untouched test period too.\n")
    w("| Model | Feature | Train: with / without (n, exp R) | Test: with / without (n, exp R) |\n|---|---|---|---|")
    feats = [("relvol ≥ 1.5 on confirm candle", lambda r: (r["feats"].get("relvol") or 0) >= 1.5),
             ("price on trade side of daily VWAP", lambda r: r["feats"].get("above_vwap")),
             ("BTC 1H EMA20/50 aligned", lambda r: r["feats"].get("btc_aligned")),
             ("own 1H EMA20/50 aligned", lambda r: r["feats"].get("ema_trend")),
             ("1H ATR% above 1.0", lambda r: (r["feats"].get("atr_pct") or 0) > 1.0)]
    for mo, (me, sk) in chosen.items():
        rs = G[(mo, me, sk, True)]
        for name, fn in feats:
            cell = []
            for p in ("train", "test"):
                y = stats([r for r in rs if period(r) == p and fn(r)]); n = stats([r for r in rs if period(r) == p and not fn(r)])
                cell.append(f"{y['filled']}, {f(y['exp_trade'])} / {n['filled']}, {f(n['exp_trade'])}")
            w(f"| {mo} | {name} | {cell[0]} | {cell[1]} |")
    for mo, (me, sk) in chosen.items():
        rs = [r for r in G[(mo, me, sk, True)] if r["feats"].get("funding") is not None]
        crowd = lambda r: (r["feats"]["funding"] > 0) == (r["side"] == "LONG")
        y, n = stats([r for r in rs if crowd(r)]), stats([r for r in rs if not crowd(r)])
        w(f"| {mo} | trade side pays funding (crowded) — only last ~3 months have data | – | {y['filled']}, {f(y['exp_trade'])} / {n['filled']}, {f(n['exp_trade'])} |")
    w(f"\nFunding history exists only for the last ~3 months (OKX limit), so the funding split above is not a train/test comparison and is not conclusive. "
      "CVD / aggressive buyer-seller volume / OI: OKX serves only recent history for these, so they **cannot be backtested over 12 months**; "
      "the live bot records genuine trade-side (taker) volume from the trades stream so they can be evaluated later.\n")

    # 8. session risk rule on test
    w("## 8. Session risk rule on the test period (0.25% risk per trade; stop the UK day after 3 losses or −1%)\n")
    w("| Model | Trades without rule | Total R | Trades with rule | Total R with rule | Days stopped |\n|---|---|---|---|---|---|")
    for mo, (me, sk) in chosen.items():
        fills = sorted([r for r in G[(mo, me, sk, True)] if period(r) == "test" and r["status"] in FILLED], key=lambda r: r["confirm_ts"])
        kept, day, losses, dd, stopped = [], None, 0, 0.0, set()
        for r in fills:
            dy = datetime.fromtimestamp(r["confirm_ts"] / 1000, timezone.utc).astimezone(UK).date()
            if dy != day:
                day, losses, dd = dy, 0, 0.0
            if dy in stopped:
                continue
            kept.append(r); dd += 0.25 * r["r"]
            losses += r["r"] <= 0
            if losses >= 3 or dd <= -1.0:
                stopped.add(dy)
        w(f"| {MODELS[mo]} | {len(fills)} | {f(sum(r['r'] for r in fills), 1)} | {len(kept)} | {f(sum(r['r'] for r in kept), 1)} | {len(stopped)} |")
    w("")
    w("## 9. Setup rejections (counts over the full history)\n")
    w(", ".join(f"{k}: {v}" for k, v in sorted(meta["rejects"].items())) + "\n")
    os.makedirs(os.path.join(ROOT, "reports"), exist_ok=True)
    open(os.path.join(ROOT, "reports", "BACKTEST_REPORT.md"), "w").write("\n".join(L))
    json.dump({k: list(v) for k, v in chosen.items()}, open(os.path.join(ROOT, "reports", "chosen_configs.json"), "w"))
    print("\n".join(L))


if __name__ == "__main__":
    sys.exit(main())
