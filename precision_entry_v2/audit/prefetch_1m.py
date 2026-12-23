#!/usr/bin/env python3
"""Fetch the 1m candles covering every market-entry window of models A/B/C (needed to model alert delay)."""
import json, os, sqlite3, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from concurrent.futures import ThreadPoolExecutor
from pe2 import okx, store

bt = sqlite3.connect("data/backtest.sqlite")
win = {}
for (j,) in bt.execute("SELECT j FROM rec"):
    r = json.loads(j)
    if r["gate"] and r.get("method") == "A" and r["model"] != "BASE":
        win.setdefault(r["inst"], set()).add(r["confirm_ts"])


def one(inst):
    db = store.market_db()
    have = {t for (t,) in db.execute("SELECT ts FROM candles WHERE inst=? AND bar='1m'", (inst,))}
    calls = 0
    for t in sorted(win[inst]):
        if all(t + k * 60_000 in have for k in range(5)):
            continue
        try:
            raw = okx.history_candles(inst, "1m", t, t + 100 * 60_000)
        except okx.OkxError as e:
            print(inst, t, e, flush=True); continue
        calls += 1
        store.put_candles(db, inst, "1m", raw)
        have |= {r[0] for r in raw}
    print(inst, len(win[inst]), "windows", calls, "calls", flush=True)


with ThreadPoolExecutor(3) as ex:
    list(ex.map(one, sorted(win)))
print("done", flush=True)
