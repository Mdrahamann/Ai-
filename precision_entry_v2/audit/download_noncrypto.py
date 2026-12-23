#!/usr/bin/env python3
"""Download 5m history for the top non-crypto OKX USDT perpetuals (metadata-verified) over the backtest window."""
import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from concurrent.futures import ThreadPoolExecutor
from pe2 import okx, store

LEVERAGED = set(okx.LEVERAGED_HINTS)


def main(n=14):
    db = store.market_db()
    meta = json.loads(db.execute("SELECT v FROM meta WHERE k='universe'").fetchone()[0])
    ins, tk = okx.instruments(), okx.tickers()
    nc = sorted([i for i in ins if ins[i]["category"] != "crypto" and i in tk], key=lambda i: -tk[i]["qv24"])[:n]
    groups = {i: ("leveraged-ETF-linked" if i.split("-")[0] in LEVERAGED else ins[i]["category"]) for i in nc}
    db.execute("INSERT OR REPLACE INTO meta VALUES('universe_noncrypto', ?)", (json.dumps(dict(
        insts=nc, ticks={i: ins[i]["tick"] for i in nc}, groups=groups, listTime={i: ins[i]["listTime"] for i in nc})),))
    db.commit()

    def one(inst):
        s = max(meta["start"], ins[inst]["listTime"] - ins[inst]["listTime"] % 300_000)
        rows = okx.history_candles(inst, "5m", s, meta["end"])
        d = store.market_db(); store.put_candles(d, inst, "5m", rows)
        print(inst, groups[inst], len(rows), flush=True)

    with ThreadPoolExecutor(4) as ex:
        list(ex.map(one, nc))
    print("done")


if __name__ == "__main__":
    main()
