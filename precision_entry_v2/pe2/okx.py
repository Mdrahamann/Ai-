"""Minimal OKX public REST client (stdlib only). Public market data, no keys, no orders."""
import json, time, threading, urllib.request, urllib.error

BASE = "https://www.okx.com"
UA = "precision-entry-v2/1.0"          # generic client name (OKX's CDN rejects Python's default UA)
BAR = {"1m": "1m", "5m": "5m", "15m": "15m", "1h": "1H"}
BAR_MS = {"1m": 60_000, "5m": 300_000, "15m": 900_000, "1h": 3_600_000}


class OkxError(Exception):
    pass


class _Limiter:
    """Simple global rate limiter (OKX market endpoints allow ~20 requests / 2 s per IP)."""
    def __init__(self, per_sec):
        self.gap, self.lock, self.next = 1.0 / per_sec, threading.Lock(), 0.0

    def wait(self):
        with self.lock:
            now = time.monotonic()
            t = max(now, self.next)
            self.next = t + self.gap
        if t > now:
            time.sleep(t - now)


_lim = _Limiter(8.0)


def get(path, **params):
    q = "&".join(f"{k}={v}" for k, v in params.items() if v is not None)
    url = f"{BASE}{path}" + (f"?{q}" if q else "")
    last = None
    for attempt in range(6):
        _lim.wait()
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=20) as r:
                d = json.loads(r.read())
        except urllib.error.HTTPError as e:
            last = f"HTTP {e.code} {path}"
            if e.code in (429, 500, 502, 503, 504):
                time.sleep(1.5 * (attempt + 1)); continue
            raise OkxError(last)
        except Exception as e:                       # network glitch: back off and retry
            last = f"{path}: {e}"
            time.sleep(1.5 * (attempt + 1)); continue
        if d.get("code") == "50011":                 # rate limited
            time.sleep(1.5 * (attempt + 1)); continue
        if d.get("code") != "0":
            raise OkxError(f"{path}: code {d.get('code')} {d.get('msg', '')[:120]}")
        return d["data"]
    raise OkxError(f"gave up: {last}")


# OKX instrument metadata `instCategory` (verified against the live instrument list, Dec 2026)
CATEGORY = {"1": "crypto", "3": "stock-linked", "4": "commodity"}
LEVERAGED_HINTS = ("SOXL", "SOXS", "TQQQ", "SQQQ", "KORU", "AMDL", "NVDL", "TSLL", "MSTU", "CONL")


def trades_between(inst, a, b, max_pages=200):
    """Public trade prints (ts, px, sz, side) with a <= ts < b, oldest first. OKX keeps ~3 months."""
    out, after = [], b
    for _ in range(max_pages):
        d = get("/api/v5/market/history-trades", instId=inst, type=2, after=after, limit=100)
        if not d:
            break
        rows = [(int(x["ts"]), float(x["px"]), float(x["sz"]), x["side"]) for x in d]
        out += [t for t in rows if a <= t[0] < b]
        oldest = min(t[0] for t in rows)
        if oldest < a:
            break
        after = oldest
    return sorted(set(out))


def funding_between(inst, a, b):
    """Sum of realised funding rates settled in (a, b]."""
    rows = get("/api/v5/public/funding-rate-history", instId=inst, limit=100)
    return sum(float(x["realizedRate"] or x["fundingRate"]) for x in rows if a < int(x["fundingTime"]) <= b)


def server_time_ms():
    return int(get("/api/v5/public/time")[0]["ts"])


def instruments():
    """Live USDT-margined linear perpetuals: {instId: {tick, lot, ctVal, listTime}}."""
    out = {}
    for x in get("/api/v5/public/instruments", instType="SWAP"):
        if x.get("settleCcy") == "USDT" and x.get("ctType") == "linear" and x.get("state") == "live":
            out[x["instId"]] = dict(tick=float(x["tickSz"]), lot=float(x["lotSz"]),
                                    ctVal=float(x["ctVal"]), listTime=int(x["listTime"] or 0),
                                    category=CATEGORY.get(x.get("instCategory"), f"other:{x.get('instCategory')}"))
    return out


def tickers():
    """{instId: dict(last, bid, ask, ts, qv24 (USDT), open24)} for all SWAP tickers."""
    out = {}
    for x in get("/api/v5/market/tickers", instType="SWAP"):
        try:
            last = float(x["last"])
            out[x["instId"]] = dict(last=last, bid=float(x["bidPx"] or 0), ask=float(x["askPx"] or 0),
                                    ts=int(x["ts"]), qv24=float(x["volCcy24h"]) * last,
                                    open24=float(x["open24h"] or 0))
        except (ValueError, KeyError):
            continue
    return out


def ticker(inst):
    x = get("/api/v5/market/ticker", instId=inst)[0]
    return dict(bid=float(x["bidPx"]), ask=float(x["askPx"]), last=float(x["last"]), ts=int(x["ts"]))


def _rows(raw):
    # [ts, o, h, l, c, vol(contracts), volCcy(base), volCcyQuote(USDT), confirm]
    return [(int(k[0]), float(k[1]), float(k[2]), float(k[3]), float(k[4]), float(k[6]), float(k[7]), int(k[8]))
            for k in raw]


def recent_candles(inst, bar, limit=300):
    """Most recent candles (oldest first), including the forming one (confirm=0)."""
    return list(reversed(_rows(get("/api/v5/market/candles", instId=inst, bar=BAR[bar], limit=limit))))


def history_candles(inst, bar, start_ms, end_ms):
    """Closed candles with start_ms <= ts < end_ms, oldest first (pages of 100 backwards)."""
    out, after = [], end_ms
    while True:
        raw = get("/api/v5/market/history-candles", instId=inst, bar=BAR[bar], after=after, limit=100)
        rows = _rows(raw)
        if not rows:
            break
        out.extend(r for r in rows if r[0] >= start_ms)
        oldest = rows[-1][0]
        if oldest <= start_ms:
            break
        after = oldest
    out.sort()
    return [r for r in out if r[7] == 1 and r[0] < end_ms]


def funding_history(inst, start_ms):
    out, after = [], None
    while True:
        d = get("/api/v5/public/funding-rate-history", instId=inst, limit=100, after=after)
        if not d:
            break
        out += [(int(x["fundingTime"]), float(x["realizedRate"] or x["fundingRate"])) for x in d]
        after = d[-1]["fundingTime"]
        if int(after) <= start_ms:
            break
    return sorted(r for r in out if r[0] >= start_ms)


def taker_volume(inst, period="5m", limit=100, end=None):
    """Genuine aggregated taker sell/buy volume (OKX rubik). Only recent history is served."""
    d = get("/api/v5/rubik/stat/taker-volume-contract", instId=inst, period=period, limit=limit, end=end)
    return sorted((int(x[0]), float(x[1]), float(x[2])) for x in d)   # ts, sellVol, buyVol


def open_interest(inst, period="5m", limit=100, end=None):
    d = get("/api/v5/rubik/stat/contracts/open-interest-history", instId=inst, period=period, limit=limit, end=end)
    return sorted((int(x[0]), float(x[2])) for x in d)               # ts, OI in coin
