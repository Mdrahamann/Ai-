"""Cached OKX history for the audit: candles and timestamped public trades (real prints, not quotes)."""
import json, os, sqlite3
from pe2 import okx

DB = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "audit_cache.sqlite")


def _db():
    db = sqlite3.connect(DB)
    db.execute("CREATE TABLE IF NOT EXISTS c(inst, bar, ts, o, h, l, c, vb, vq, PRIMARY KEY(inst, bar, ts))")
    db.execute("CREATE TABLE IF NOT EXISTS tr(inst, a, b, j, PRIMARY KEY(inst, a, b))")
    db.execute("CREATE TABLE IF NOT EXISTS f(inst, ts, rate, PRIMARY KEY(inst, ts))")
    return db


def candles(inst, bar, start, end):
    db = _db()
    have = db.execute("SELECT COUNT(*), MIN(ts), MAX(ts) FROM c WHERE inst=? AND bar=? AND ts>=? AND ts<?", (inst, bar, start, end)).fetchone()
    need = (end - start) // okx.BAR_MS[bar]
    if have[0] < need * 0.98:
        rows = okx.history_candles(inst, bar, start, end)
        db.executemany("INSERT OR REPLACE INTO c VALUES(?,?,?,?,?,?,?,?,?)", [(inst, bar, *r[:7]) for r in rows]); db.commit()
    return db.execute("SELECT ts,o,h,l,c,vb,vq FROM c WHERE inst=? AND bar=? AND ts>=? AND ts<? ORDER BY ts", (inst, bar, start, end)).fetchall()


def trades(inst, a, b):
    """All public trades with a <= ts < b as (ts, px, sz, side), oldest first. OKX keeps ~3 months."""
    db = _db()
    r = db.execute("SELECT j FROM tr WHERE inst=? AND a=? AND b=?", (inst, a, b)).fetchone()
    if r:
        return json.loads(r[0])
    out, after = [], b
    for _ in range(400):
        d = okx.get("/api/v5/market/history-trades", instId=inst, type=2, after=after, limit=100)
        if not d:
            break
        rows = [(int(x["ts"]), float(x["px"]), float(x["sz"]), x["side"]) for x in d]
        out += [t for t in rows if a <= t[0] < b]
        oldest = min(t[0] for t in rows)
        if oldest < a:
            break
        after = oldest
    out = sorted(set(out))
    db.execute("INSERT OR REPLACE INTO tr VALUES(?,?,?,?)", (inst, a, b, json.dumps(out))); db.commit()
    return out


def funding(inst, start):
    db = _db()
    rows = okx.funding_history(inst, start)
    db.executemany("INSERT OR REPLACE INTO f VALUES(?,?,?)", [(inst, t, r) for t, r in rows]); db.commit()
    return rows
