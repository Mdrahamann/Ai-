"""SQLite persistence: market-data cache (data/market.sqlite) kept separate from the bot DB (data/bot.sqlite)."""
import os, sqlite3

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")


def market_db(path=None):
    os.makedirs(DATA, exist_ok=True)
    db = sqlite3.connect(path or os.path.join(DATA, "market.sqlite"), timeout=120)
    db.executescript("""
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS candles(inst TEXT, bar TEXT, ts INTEGER, o REAL, h REAL, l REAL, c REAL,
        vbase REAL, vquote REAL, PRIMARY KEY(inst, bar, ts)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS funding(inst TEXT, ts INTEGER, rate REAL, PRIMARY KEY(inst, ts)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS taker(inst TEXT, ts INTEGER, sell REAL, buy REAL, PRIMARY KEY(inst, ts)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);
    """)
    return db


def put_candles(db, inst, bar, rows):
    db.executemany("INSERT OR REPLACE INTO candles VALUES(?,?,?,?,?,?,?,?,?)",
                   [(inst, bar, r[0], r[1], r[2], r[3], r[4], r[5], r[6]) for r in rows])
    db.commit()


def load_candles(db, inst, bar, start=0, end=1 << 62):
    return db.execute("SELECT ts,o,h,l,c,vbase,vquote FROM candles WHERE inst=? AND bar=? AND ts>=? AND ts<? ORDER BY ts",
                      (inst, bar, start, end)).fetchall()
