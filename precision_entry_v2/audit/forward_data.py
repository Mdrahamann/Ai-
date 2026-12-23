#!/usr/bin/env python3
"""Download the UNTOUCHED forward window (v1 data end -> last closed 5m candle) for the fixed v1 universe, plus funding."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from pe2 import okx, store

db = store.market_db()
meta = json.loads(db.execute("SELECT v FROM meta WHERE k='universe'").fetchone()[0])
end = (okx.server_time_ms() // 300_000) * 300_000
for inst in meta["insts"]:
    rows = okx.history_candles(inst, "5m", meta["end"], end)
    store.put_candles(db, inst, "5m", rows)
    f = okx.funding_history(inst, meta["end"] - 86_400_000)
    db.executemany("INSERT OR REPLACE INTO funding VALUES(?,?,?)", [(inst, t, r) for t, r in f])
    print(inst, len(rows), flush=True)
db.execute("INSERT OR REPLACE INTO meta VALUES('forward', ?)", (json.dumps(dict(start=meta["end"], end=end)),))
db.commit()
print("done", end, flush=True)
nc = db.execute("SELECT v FROM meta WHERE k='universe_noncrypto'").fetchone()
if nc:
    for inst in json.loads(nc[0])["insts"]:
        f = okx.funding_history(inst, meta["start"])
        db.executemany("INSERT OR REPLACE INTO funding VALUES(?,?,?)", [(inst, t, r) for t, r in f])
        print(inst, "funding", len(f), flush=True)
    db.commit()
