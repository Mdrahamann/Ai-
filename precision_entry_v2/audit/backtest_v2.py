#!/usr/bin/env python3
"""Audit backtest: every opportunity simulated with the ORIGINAL accounting (v1, reproduces the v1 report) and the
CORRECTED accounting (v2: R from the actual fill, funding only after entry, tick-grid stops, alert delay for market entry).
Universe: the fixed v1 crypto universe (+ untouched forward window if downloaded) and metadata-verified non-crypto contracts.
Output: data/backtest_v2.sqlite"""
import json, os, sqlite3, sys, time
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from collections import Counter
from multiprocessing import Pool
from pe2 import okx, store
from pe2.series import Series, aggregate
from pe2.models import Ctx, model_a, model_b, model_c, baseline
from pe2.regime import Regime
from pe2.execution import simulate, Refiner
from backtest import fetch_1m_factory, funding_factory, WARMUP_D

DELAYS = (60_000, 120_000)


def full_1m_factory(db, inst, mirror):
    def fetch(ts5):
        rows = db.execute("SELECT ts,o,h,l,c FROM candles WHERE inst=? AND bar='1m' AND ts>=? AND ts<? ORDER BY ts",
                          (inst, ts5, ts5 + 300_000)).fetchall()
        if len(rows) < 5:
            try:
                raw = okx.history_candles(inst, "1m", ts5, ts5 + 300_000)
            except okx.OkxError:
                return None
            store.put_candles(db, inst, "1m", raw)
            rows = [r[:5] for r in raw]
        if len(rows) < 5:
            return None
        return [(t, -o, -l, -h, -c) for t, o, h, l, c in rows] if mirror else rows
    return fetch


def run_inst(arg):
    inst, tick, start_bt, group = arg
    okx._lim.gap = 1 / 2.5
    db = store.market_db()
    rows = store.load_candles(db, inst, "5m")
    if len(rows) < 288 * 40:
        return inst, [], 0
    btc = store.load_candles(db, "BTC-USDT-SWAP", "5m")
    btc_reg = Regime(Series(aggregate(btc, "1h"), "1h"))
    r15, r1h = aggregate(rows, "15m"), aggregate(rows, "1h")
    reg = Regime(Series(r1h, "1h"))
    lookup = funding_factory(db)
    start = max(start_bt, rows[0][0] + WARMUP_D * 86_400_000)
    out, calls = [], 0
    for side, mirror in (("LONG", False), ("SHORT", True)):
        ctx = Ctx(inst, side, tick, Series(rows, "5m", mirror), Series(r15, "15m", mirror), Series(r1h, "1h", mirror), reg)
        ref = Refiner(fetch_1m_factory(db, inst, mirror))
        f1 = full_1m_factory(db, inst, mirror)
        for o in model_a(ctx) + model_b(ctx, Counter()) + model_c(ctx, Counter()) + baseline(ctx):
            if o["confirm_ts"] < start:
                continue
            b = btc_reg.btc_up(o["confirm_ts"])
            base = dict(model=o["model"], inst=inst, group=group, side=side, confirm_ts=o["confirm_ts"], regime=o["regime"],
                        btc_aligned=None if b is None else (b if side == "LONG" else not b), atr15=o["atr15"])
            cfgs = [("A", "struct")] if o["model"] == "BASE" else [(m, s) for m in "ABC" for s in ("struct", "va")]
            for m, s in cfgs:
                for ver, fixed, delay in (("v1", False, 0), ("v2", True, 0)) + tuple((f"v2d{d // 1000}", True, d) for d in DELAYS
                                                                                     if m == "A" and o["model"] != "BASE"):
                    r = simulate(o, m, s, ctx, ref, lookup, gate=True, delay_ms=delay, fetch_1m=f1 if delay else None, fixed=fixed)
                    rec = dict(base, ver=ver, delay_s=delay // 1000, **{k: r.get(k) for k in (
                        "method", "stop_kind", "status", "why", "r", "rr_plan", "hold_min", "exit_ts", "risk_px", "mae_r", "mfe_r")})
                    if r.get("exit_ts") is not None and r.get("hold_min") is not None:
                        rec["t_in"] = r["exit_ts"] - int(r["hold_min"] * 60_000)
                    out.append(rec)
        calls += ref.calls
    return inst, out, calls


def main():
    db = store.market_db()
    meta = json.loads(db.execute("SELECT v FROM meta WHERE k='universe'").fetchone()[0])
    nc = db.execute("SELECT v FROM meta WHERE k='universe_noncrypto'").fetchone()
    start_bt = meta["start"] + WARMUP_D * 86_400_000
    jobs = [(i, meta["ticks"][i], start_bt, "crypto") for i in meta["insts"]]
    if nc:
        nc = json.loads(nc[0])
        jobs += [(i, nc["ticks"][i], 0, nc["groups"][i]) for i in nc["insts"]]
    out = sqlite3.connect(os.path.join(store.DATA, "backtest_v2.sqlite"))
    out.execute("DROP TABLE IF EXISTS rec"); out.execute("CREATE TABLE rec(j TEXT)")
    t0 = time.time()
    with Pool(3) as pool:
        for inst, recs, calls in pool.imap_unordered(run_inst, jobs):
            out.executemany("INSERT INTO rec VALUES(?)", [(json.dumps(r),) for r in recs]); out.commit()
            print(f"{inst}: {len(recs)} rows, refinements {calls}, {time.time() - t0:.0f}s", flush=True)
    fw = db.execute("SELECT v FROM meta WHERE k='forward'").fetchone()
    out.execute("CREATE TABLE IF NOT EXISTS info(k TEXT PRIMARY KEY, v TEXT)")
    out.execute("INSERT OR REPLACE INTO info VALUES('meta', ?)", (json.dumps(dict(start_bt=start_bt, v1_end=meta["end"],
                forward=json.loads(fw[0]) if fw else None)),))
    out.commit()
    print("done")


if __name__ == "__main__":
    main()
