#!/usr/bin/env python3
"""Backtest all models x entry methods x stop types on the downloaded OKX history.
Writes every simulated opportunity to data/backtest.sqlite, then run report.py.
Usage: python3 backtest.py [--workers 3] [--insts BTC-USDT-SWAP,ETH-USDT-SWAP]"""
import argparse, json, os, sqlite3, sys, time
from collections import Counter
from multiprocessing import Pool
from pe2 import store, okx
from pe2.series import Series, aggregate
from pe2.models import Ctx, model_a, model_b, model_c, baseline, CFG
from pe2.regime import Regime
from pe2.execution import simulate, Refiner, COST

WARMUP_D = 30
METHODS = ("A", "B", "C")
STOPS = ("struct", "va")


def fetch_1m_factory(db, inst, mirror):
    def fetch(ts5):
        rows = db.execute("SELECT h,l FROM candles WHERE inst=? AND bar='1m' AND ts>=? AND ts<? ORDER BY ts",
                          (inst, ts5, ts5 + 300_000)).fetchall()
        if len(rows) < 5:
            try:
                raw = okx.history_candles(inst, "1m", ts5, ts5 + 300_000)
            except okx.OkxError:
                return None
            store.put_candles(db, inst, "1m", raw)
            rows = [(r[2], r[3]) for r in raw]
        return [(-l, -h) for h, l in rows] if mirror else rows
    return fetch


def funding_factory(db):
    cache = {}

    def lookup(inst, t, t_in=None):
        if inst not in cache:
            rows = db.execute("SELECT ts, rate FROM funding WHERE inst=? ORDER BY ts", (inst,)).fetchall()
            cache[inst] = (rows[0][0] if rows else None, rows)
        first, rows = cache[inst]
        if first is None or t < first:
            return None
        lo = t - 8 * 3_600_000 if t_in is None else max(t - 8 * 3_600_000, t_in)
        return sum(r for ts, r in rows if lo < ts <= t)
    return lookup


def run_inst(arg):
    inst, tick, start_bt = arg
    okx._lim.gap = 1 / 2.5                                      # share the IP rate limit between workers
    db = store.market_db()
    rows = store.load_candles(db, inst, "5m")
    if len(rows) < 288 * 60:
        return inst, [], Counter(), 0
    btc = store.load_candles(db, "BTC-USDT-SWAP", "5m")
    btc_reg = Regime(Series(aggregate(btc, "1h"), "1h"))
    r15, r1h = aggregate(rows, "15m"), aggregate(rows, "1h")
    reg = Regime(Series(r1h, "1h"))
    lookup = funding_factory(db)
    out, rejects, calls = [], Counter(), 0
    for side, mirror in (("LONG", False), ("SHORT", True)):
        ctx = Ctx(inst, side, tick, Series(rows, "5m", mirror), Series(r15, "15m", mirror), Series(r1h, "1h", mirror), reg)
        ref = Refiner(fetch_1m_factory(db, inst, mirror))
        opps = model_a(ctx) + model_b(ctx, rejects) + model_c(ctx, rejects) + baseline(ctx)
        for o in opps:
            if o["confirm_ts"] < start_bt:
                continue
            b = btc_reg.btc_up(o["confirm_ts"])
            o["feats"]["btc_aligned"] = None if b is None else (b if side == "LONG" else not b)
            f = lookup(inst, (o["confirm_ts"] // (8 * 3_600_000)) * 8 * 3_600_000)
            o["feats"]["funding"] = f
            meths = ("A",) if o["model"] == "BASE" else METHODS
            for m in meths:
                for st in (("struct",) if o["model"] == "BASE" else STOPS):
                    for gate in (True, False):
                        r = simulate(o, m, st, ctx, ref, lookup, gate=gate)
                        out.append(record(o, r, gate, mirror))
        calls += ref.calls
    return inst, out, rejects, calls


def record(o, r, gate, mirror):
    sgn = -1 if mirror else 1
    real = lambda x: None if x is None else sgn * x
    keep = {k: o[k] for k in ("model", "inst", "side", "setup_ts", "confirm_ts", "regime", "feats")}
    keep.update(close=real(o["close"]), tp1=real(o["tp1"]), tp2=real(o["tp2"]), level=real(o.get("level")),
                confirm_delay_min=(o["confirm_ts"] - o["setup_ts"]) / 60_000, gate=gate, atr15=o["atr15"])
    r = dict(r)
    for k in ("plan", "sl", "tp", "fill_px", "fill_try"):
        if k in r:
            r[k] = real(r[k])
    keep.update(r)
    return keep


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--workers", type=int, default=3)
    ap.add_argument("--insts")
    a = ap.parse_args()
    db = store.market_db()
    meta = json.loads(db.execute("SELECT v FROM meta WHERE k='universe'").fetchone()[0])
    insts = a.insts.split(",") if a.insts else meta["insts"]
    start_bt = meta["start"] + WARMUP_D * 86_400_000
    out_db = sqlite3.connect(os.path.join(store.DATA, "backtest.sqlite"))
    out_db.execute("DROP TABLE IF EXISTS rec"); out_db.execute("CREATE TABLE rec(j TEXT)")
    out_db.execute("DROP TABLE IF EXISTS info"); out_db.execute("CREATE TABLE info(k TEXT PRIMARY KEY, v TEXT)")
    rej, t0, total = Counter(), time.time(), 0
    with Pool(a.workers) as pool:
        for inst, recs, rj, calls in pool.imap_unordered(run_inst, [(i, meta["ticks"][i], start_bt) for i in insts]):
            out_db.executemany("INSERT INTO rec VALUES(?)", [(json.dumps(r),) for r in recs])
            out_db.commit(); rej.update(rj); total += len(recs)
            print(f"{inst}: {len(recs)} simulated rows, 1m refinements {calls}, {time.time() - t0:.0f}s", flush=True)
    out_db.execute("INSERT INTO info VALUES('meta', ?)", (json.dumps(dict(start_bt=start_bt, end=meta["end"], insts=insts,
                   rejects=rej, cfg=CFG, cost=COST)),))
    out_db.commit()
    print("rows", total, "rejects", dict(rej))


if __name__ == "__main__":
    sys.exit(main())
