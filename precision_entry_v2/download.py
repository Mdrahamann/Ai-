#!/usr/bin/env python3
"""Download/refresh historical OKX data for backtesting into data/market.sqlite.
Usage: python3 download.py --months 13 --symbols 30"""
import argparse, json, time, sys
from pe2 import okx, store

# Tokenised commodities / stocks are not crypto: excluded from the crypto universe
NON_CRYPTO = {"XAU", "XAG", "PAXG", "XAUT", "TSLA", "NVDA", "AAPL", "MSTR", "COIN", "SPY", "QQQ", "CL", "BRENT", "NATGAS", "COPPER"}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--months", type=float, default=13.0)
    ap.add_argument("--symbols", type=int, default=30)
    ap.add_argument("--end", type=int, help="end timestamp ms (default: last UTC midnight)")
    a = ap.parse_args()
    now = okx.server_time_ms()
    end = a.end or (now // 86_400_000) * 86_400_000
    start = end - int(a.months * 30.44 * 86_400_000)
    ins, tk = okx.instruments(), okx.tickers()
    # Universe: highest current 24h quote volume, listed before the start (survivorship bias: delisted contracts excluded)
    elig = [i for i in ins if ins[i]["listTime"] and ins[i]["listTime"] < start and i in tk
            and i.split("-")[0] not in NON_CRYPTO]
    elig.sort(key=lambda i: -tk[i]["qv24"])
    uni = elig[:a.symbols]
    if "BTC-USDT-SWAP" not in uni:
        uni = ["BTC-USDT-SWAP"] + uni[:-1]
    db = store.market_db()
    db.execute("INSERT OR REPLACE INTO meta VALUES('universe', ?)", (json.dumps({"start": start, "end": end, "insts": uni,
               "ticks": {i: ins[i]["tick"] for i in uni}, "rule": "top by current 24h quote volume, listed before start"}),))
    db.commit()
    print(f"universe {len(uni)}: {', '.join(u.replace('-USDT-SWAP', '') for u in uni)}", flush=True)
    import threading
    from concurrent.futures import ThreadPoolExecutor
    lock = threading.Lock()

    def one(arg):
        n, inst = arg
        dbt = store.market_db()
        have = dbt.execute("SELECT MIN(ts), MAX(ts), COUNT(*) FROM candles WHERE inst=? AND bar='5m'", (inst,)).fetchone()
        t0 = time.time()
        if have[2] and have[0] <= start + 300_000 and have[1] >= end - 300_000:
            msg = "cached"
        else:
            rows = okx.history_candles(inst, "5m", start, end)
            with lock:
                store.put_candles(dbt, inst, "5m", rows)
            msg = f"5m {len(rows)} rows {time.time() - t0:.0f}s"
        try:
            f = okx.funding_history(inst, start)
            tv = okx.taker_volume(inst, "5m", 100)
            with lock:
                dbt.executemany("INSERT OR REPLACE INTO funding VALUES(?,?,?)", [(inst, t, r) for t, r in f])
                dbt.executemany("INSERT OR REPLACE INTO taker VALUES(?,?,?,?)", [(inst, t, s, b) for t, s, b in tv])
                dbt.commit()
        except okx.OkxError as e:
            msg += f" | order-flow history unavailable: {e}"
        print(f"[{n}/{len(uni)}] {inst} {msg}", flush=True)

    with ThreadPoolExecutor(4) as ex:
        list(ex.map(one, enumerate(uni, 1)))
    print("done", flush=True)


if __name__ == "__main__":
    sys.exit(main())
