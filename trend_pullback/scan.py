#!/usr/bin/env python3
"""First-pullback trend-continuation paper scanner for Binance USDT-M perpetuals.
Stateless: rebuilds the candle sequence from fresh public data on every run.
Usage: python3 trend_pullback/scan.py [--top 50] [--verbose]
Rules and cost assumptions live in ../CLAUDE.md."""
import json, sys, time, argparse, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

BASE = "https://fapi.binance.com"
OKX = "https://www.okx.com"
EX = "binance"          # set by --exchange; "okx" uses OKX public USDT-margined perpetual (SWAP) data
EX_LABEL = {"binance": "Binance", "okx": "OKX"}
OKX_BAR = {"1h": "1H", "15m": "15m", "5m": "5m"}
BAR_MS = {"1h": 3600_000, "15m": 900_000, "5m": 300_000}
UK = ZoneInfo("Europe/London")
FEE = 0.0005        # taker fee per side (entry and exit), fraction of notional
SLIP = 0.0002       # slippage on each market fill (entry, stop exit)
EXPIRY_MS = 4 * 3600_000
ENTRY_WINDOW_MS = 5 * 60_000
QUOTE_MAX_AGE_MS = 15_000
MIN_RR = 2.0


class DataError(Exception):
    pass


def get(path, **params):
    q = "&".join(f"{k}={v}" for k, v in params.items())
    url = f"{BASE}{path}" + (f"?{q}" if q else "")
    try:
        with urllib.request.urlopen(url, timeout=15) as r:
            body = r.read()
    except urllib.error.HTTPError as e:
        try:
            msg = json.loads(e.read()).get("msg", "")
        except Exception:
            msg = ""
        raise DataError(f"HTTP {e.code} from {path}: {msg[:140]}")
    except Exception as e:
        raise DataError(f"{path}: {e}")
    data = json.loads(body)
    if isinstance(data, dict) and "code" in data and "msg" in data and data.get("code") != 200:
        raise DataError(f"{path}: {data['msg'][:140]}")
    return data


def okx_get(path, **params):
    q = "&".join(f"{k}={v}" for k, v in params.items())
    url = f"{OKX}{path}" + (f"?{q}" if q else "")
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "trend-pullback-scanner/1.0"})
            with urllib.request.urlopen(req, timeout=15) as r:
                data = json.loads(r.read())
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < 3:
                time.sleep(1 + attempt); continue
            raise DataError(f"OKX HTTP {e.code} from {path}")
        except Exception as e:
            raise DataError(f"OKX {path}: {e}")
        if data.get("code") == "50011" and attempt < 3:      # rate limit
            time.sleep(1 + attempt); continue
        if data.get("code") != "0":
            raise DataError(f"OKX {path}: code {data.get('code')} {data.get('msg', '')[:120]}")
        return data["data"]
    raise DataError(f"OKX {path}: rate limited")


def quote(sym):
    """(bid, ask, timestamp_ms) for the exact contract."""
    if EX == "okx":
        q = okx_get("/api/v5/market/ticker", instId=sym)[0]
        return float(q["bidPx"]), float(q["askPx"]), int(q["ts"])
    q = get("/fapi/v1/ticker/bookTicker", symbol=sym)
    return float(q["bidPrice"]), float(q["askPrice"]), int(q["time"])


def uk(ms):
    return datetime.fromtimestamp(ms / 1000, timezone.utc).astimezone(UK).strftime("%H:%M")


def klines(sym, interval, limit, now_ms):
    if EX == "okx":
        raw = okx_get("/api/v5/market/candles", instId=sym, bar=OKX_BAR[interval], limit=min(limit, 300))
        c = [dict(o=int(k[0]), op=float(k[1]), h=float(k[2]), l=float(k[3]), c=float(k[4]), t=int(k[0]) + BAR_MS[interval])
             for k in reversed(raw) if k[8] == "1"]          # confirm == 1: candle closed
    else:
        raw = get("/fapi/v1/klines", symbol=sym, interval=interval, limit=limit)
        c = [dict(o=int(k[0]), op=float(k[1]), h=float(k[2]), l=float(k[3]), c=float(k[4]), t=int(k[6]) + 1) for k in raw]
    c = [k for k in c if k["t"] <= now_ms]          # completed candles only (t = close time)
    if len(c) < 30:
        raise DataError(f"{sym} {interval}: only {len(c)} completed candles")
    return c


def flip(cs):
    """Mirror candles so short logic can reuse long logic (prices negated)."""
    return [dict(o=k["o"], op=-k["op"], t=k["t"], h=-k["l"], l=-k["h"], c=-k["c"]) for k in cs]


def swing_highs(cs):
    """(index, price, known_at_ms): high above the 2 candles each side; known when i+2 closes."""
    return [(i, cs[i]["h"], cs[i + 2]["t"]) for i in range(2, len(cs) - 2)
            if cs[i]["h"] > max(cs[i - 1]["h"], cs[i - 2]["h"], cs[i + 1]["h"], cs[i + 2]["h"])]


def swing_lows(cs):
    return [(i, cs[i]["l"], cs[i + 2]["t"]) for i in range(2, len(cs) - 2)
            if cs[i]["l"] < min(cs[i - 1]["l"], cs[i - 2]["l"], cs[i + 1]["l"], cs[i + 2]["l"])]


def trend_up(h1):
    sh, sl = swing_highs(h1), swing_lows(h1)
    if len(sh) < 2 or len(sl) < 2:
        return False, "insufficient 1H swings"
    ok = sh[-1][1] > sh[-2][1] and sl[-1][1] > sl[-2][1]
    return ok, (sh[-2][1], sh[-1][1], sl[-2][1], sl[-1][1])


def untouched_highs(cs, extra_high, entry):
    """Confirmed swing highs above entry never traded through since formation."""
    out = []
    for i, p, _ in swing_highs(cs):
        later = max([k["h"] for k in cs[i + 1:]] + [extra_high])
        if later < p and p > entry:
            out.append(p)
    return out


def evaluate(h1, m15, m5, now):
    """Long-side logic on (possibly mirrored) candles. Returns a state dict."""
    st = {"stage": "no_trend"}
    ok, info = trend_up(h1)
    if not ok:
        return st
    st.update(stage="trend", trend=info)
    # latest 15m close above the most recent already-confirmed swing high (first close above it)
    sh = swing_highs(m15)
    brk = None
    for j in range(len(m15)):
        known = [s for s in sh if s[2] <= m15[j]["o"]]          # confirmed before candle j opened
        if not known:
            continue
        lvl_i, lvl, _ = known[-1]
        if m15[j]["c"] > lvl and all(m15[k]["c"] <= lvl for k in range(lvl_i + 3, j)):
            brk = (j, lvl)
    if not brk:
        return st
    j, lvl = brk
    tb = m15[j]["t"]
    if now - tb > EXPIRY_MS:
        st["stage"] = "trend"          # latest breakout already expired
        return st
    st.update(stage="breakout", level=lvl, tb=tb, expiry=tb + EXPIRY_MS)
    cancel_closes = [k for k in m15 if k["t"] > tb and k["c"] < lvl]
    after = [i for i, k in enumerate(m5) if k["o"] >= tb]
    r = next((i for i in after if m5[i]["l"] <= lvl), None)
    if r is None:
        if cancel_closes:
            st["stage"] = "cancelled"
        return st
    st.update(stage="retest", retest_t=m5[r]["t"])
    # first confirmed 5m swing high (lower high) whose pivot is at/after the retest
    piv = next(((i, p, kt) for i, p, kt in swing_highs(m5) if i >= r), None)
    trig = None
    if piv:
        pi, pp, pk = piv
        st.update(stage="trigger_formed", trigger=pp, trigger_known=pk)
        trig = next((i for i in range(pi + 3, len(m5)) if m5[i]["c"] > pp), None)
    end_t = m5[trig]["t"] if trig is not None else now
    if any(k["t"] <= end_t for k in cancel_closes):
        st["stage"] = "cancelled"
        return st
    if trig is None:
        if now > tb + EXPIRY_MS:
            st["stage"] = "expired"
        return st
    if m5[trig]["t"] > tb + EXPIRY_MS:
        st["stage"] = "expired"
        return st
    low = min(k["l"] for k in m5[r:trig + 1])
    st.update(stage="confirmed", conf_t=m5[trig]["t"], conf_close=m5[trig]["c"], pb_low=low)
    if now - m5[trig]["t"] > ENTRY_WINDOW_MS:
        st["stage"] = "stale"          # one attempt only: confirmation older than 5 min
    return st


def targets(h1, m15, m5, entry):
    last5 = max(k["h"] for k in m5[-3:])
    c = untouched_highs(m15, max([k["h"] for k in m5 if k["o"] >= m15[-1]["t"]] + [last5]), entry)
    c += untouched_highs(h1, max([k["h"] for k in m15 if k["o"] >= h1[-1]["t"]] + [last5]), entry)
    return min(c) if c else None


def net_rr(side, e, sl, tp):
    if side == "LONG":
        rew = (tp - e) - FEE * (e + tp) - SLIP * e
        risk = (e - sl) + FEE * (e + sl) + SLIP * (e + sl)
    else:
        rew = (e - tp) - FEE * (e + tp) - SLIP * e
        risk = (sl - e) + FEE * (e + sl) + SLIP * (e + sl)
    return rew / risk if risk > 0 else 0.0


def worst_fill(side, sl, tp, tick):
    if side == "LONG":
        k = 1 + FEE + SLIP
        e = (tp * (1 - FEE) + 2 * sl * (1 - FEE - SLIP)) / (3 * k)
        return int(e / tick + 1e-9) * tick
    m = 1 - FEE - SLIP
    e = (tp * (1 + FEE) + 2 * sl * (1 + FEE + SLIP)) / (3 * m)
    return -int(-e / tick + 1e-9) * tick


def scan_symbol(sym, tick, now, offset):
    h1 = klines(sym, "1h", 300, now)
    m15 = klines(sym, "15m", 500, now)
    m5 = klines(sym, "5m", 500, now)
    res = []
    for side in ("LONG", "SHORT"):
        sgn = 1 if side == "LONG" else -1
        H, M15, M5 = (h1, m15, m5) if sgn == 1 else (flip(h1), flip(m15), flip(m5))
        st = evaluate(H, M15, M5, now)
        st.update(sym=sym, side=side, tick=tick, m5=m5[-72:])
        if st["stage"] in ("retest", "trigger_formed", "breakout", "confirmed"):
            ref = st.get("trigger", st["level"])
            tp = targets(H, M15, M5, st["conf_close"] if st["stage"] == "confirmed" else ref)
            if tp is None:
                st["stage"] = "no_target"
            else:
                st["tp"] = sgn * tp
        for k in ("level", "trigger", "conf_close"):
            if k in st:
                st[k] = sgn * st[k]
        if "pb_low" in st:
            st["sl"] = sgn * st["pb_low"] - sgn * tick
        if st["stage"] in ("retest", "trigger_formed"):
            # SL can only move further away, so if 2:1 already fails at the trigger price it can never pass
            r = next(i for i, k in enumerate(M5) if k["t"] == st["retest_t"])
            ext = sgn * min(k["l"] for k in M5[r:]) - sgn * tick
            if st["stage"] == "trigger_formed" and net_rr(side, st["trigger"], ext, st["tp"]) < MIN_RR:
                st["stage"] = "rr_fail"
        if st["stage"] == "confirmed":
            post = [k for k in M5 if k["t"] > st["conf_t"]]
            if any(k["l"] <= st["pb_low"] - tick or k["h"] >= sgn * st["tp"] for k in post):
                st["stage"] = "invalidated"   # stop or target traded after confirmation
            else:
                finish_confirmed(st, now, offset)
        res.append(st)
    return res


def finish_confirmed(st, now, offset):
    side, tick, sl, tp = st["side"], st["tick"], st["sl"], st["tp"]
    st["worst"] = worst_fill(side, sl, tp, tick)
    try:
        bid, ask, qt = quote(st["sym"])
        age = (time.time() * 1000 + offset) - qt
        px = ask if side == "LONG" else bid
        if age > QUOTE_MAX_AGE_MS:
            raise DataError("quote stale")
    except (DataError, KeyError, ValueError):
        st["status"] = "CONFIRMED — QUOTE UNVERIFIED"
        st["entry"] = st["conf_close"]
        st["rr"] = net_rr(side, st["entry"], sl, tp)
        if st["rr"] < MIN_RR:
            st["stage"] = "rr_fail"
        return
    st["entry"], st["quote_t"] = px, qt
    st["rr"] = net_rr(side, px, sl, tp)
    beyond = px > st["worst"] if side == "LONG" else px < st["worst"]
    through_sl = px <= sl if side == "LONG" else px >= sl
    if through_sl:
        st["stage"] = "invalidated"
    elif beyond:
        st["status"] = "MISSED"
    elif st["rr"] >= MIN_RR:
        st["status"] = "PAPER ENTRY NOW"
    else:
        st["stage"] = "rr_fail"


def fmt(x, tick):
    if x is None:
        return "pending"
    d = max(0, len(f"{tick:.10f}".rstrip("0").split(".")[1]))
    return f"{x:.{d}f}"


def render(st):
    t, side = st["tick"], st["side"]
    up = side == "LONG"
    ex = EX_LABEL[EX]
    status = st.get("status", "WATCH")
    word = "above" if up else "below"
    P = lambda x: (f"{fmt(x, t)} ({ex})" if x is not None else "pending")
    L = [f"{st['sym']} | {ex} | {side} | {status}",
         "1H trend: higher highs and higher lows" if up else "1H trend: lower highs and lower lows",
         f"15m breakout price: {P(st['level'])}"]
    if st["stage"] == "confirmed":
        L.append(f"5m confirmation: 5m closed at {P(st['conf_close'])} at {uk(st['conf_t'])} UK "
                 f"({word} trigger {fmt(st['trigger'], t)}).")
        rng = f"{'≤' if up else '≥'} {fmt(st['worst'], t)} ({ex}) and {'above' if up else 'below'} the stop"
        L += [f"Entry range: {rng}; quote used {fmt(st['entry'], t)}",
              f"Stop loss: {P(st['sl'])}", f"Take profit: {P(st['tp'])}", f"Net reward-to-risk: {st['rr']:.2f}"]
    else:
        trig = st.get("trigger")
        L.append(f"5m confirmation: Wait for a 5m candle to close {word} {P(trig)}." if trig is not None
                 else "5m confirmation: pending (5m trigger not formed yet).")
        L += ["Entry range: pending", "Stop loss: pending", f"Take profit: {P(st.get('tp'))}",
              "Net reward-to-risk: pending"]
        if "retest_t" not in st:
            nxt = f"Next: price must pull back to {fmt(st['level'], t)} on 5m, then form a 5m {'lower high' if up else 'higher low'}."
        elif trig is None:
            nxt = f"Next: a confirmed 5m {'lower high' if up else 'higher low'} must form; trigger pending."
        else:
            nxt = f"Next: a 5m close {word} {fmt(trig, t)} before expiry."
        L.append(nxt)
    L.append(f"Cancel if: a 15m candle closes {'below' if up else 'above'} {fmt(st['level'], t)} ({ex}), "
             f"or no entry by {uk(st['expiry'])} UK.")
    return "\n".join(L)


def chart_svg(st, path):
    """Labelled 5m candlestick chart (last 72 closed candles) for one idea."""
    cs, t, ex = st["m5"], st["tick"], EX_LABEL[EX]
    lines = [("15m breakout", st.get("level"), "#2f6fde"), ("5m trigger", st.get("trigger"), "#b26b00"),
             ("Stop loss", st.get("sl"), "#c62828"), ("Take profit", st.get("tp"), "#2e7d32")]
    lines = [x for x in lines if x[1] is not None]
    hi = max([k["h"] for k in cs] + [v for _, v, _ in lines]); lo = min([k["l"] for k in cs] + [v for _, v, _ in lines])
    pad = (hi - lo) * 0.05 or 1; hi += pad; lo -= pad
    W, H, L, R, T, B = 1000, 560, 20, 190, 50, 40
    y = lambda v: T + (hi - v) / (hi - lo) * (H - T - B)
    cw = (W - L - R) / len(cs)
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" font-family="Helvetica,Arial" font-size="13">',
         f'<rect width="{W}" height="{H}" fill="#ffffff"/>',
         f'<text x="{L}" y="28" font-size="17" font-weight="bold">{st["sym"]} · {ex} · 5m · {st["side"]} · '
         f'{st.get("status", "WATCH")}</text>']
    for i, k in enumerate(cs):
        x = L + i * cw + cw / 2; col = "#26a69a" if k["c"] >= k["op"] else "#ef5350"
        o.append(f'<line x1="{x:.1f}" x2="{x:.1f}" y1="{y(k["h"]):.1f}" y2="{y(k["l"]):.1f}" stroke="{col}"/>')
        top, bot = y(max(k["c"], k["op"])), y(min(k["c"], k["op"]))
        o.append(f'<rect x="{x - cw * 0.35:.1f}" y="{top:.1f}" width="{cw * 0.7:.1f}" height="{max(bot - top, 1):.1f}" fill="{col}"/>')
        if i % 12 == 0:
            o.append(f'<text x="{x:.1f}" y="{H - 15}" text-anchor="middle" fill="#555">{uk(k["o"])}</text>')
    for name, v, col in lines:
        o.append(f'<line x1="{L}" x2="{W - R}" y1="{y(v):.1f}" y2="{y(v):.1f}" stroke="{col}" stroke-dasharray="6,4" stroke-width="1.5"/>')
        o.append(f'<text x="{W - R + 6}" y="{y(v) + 4:.1f}" fill="{col}">{name} {fmt(v, t)}</text>')
    o.append(f'<text x="{L}" y="{H - 2}" fill="#777" font-size="11">Times UK · closed candles only · prices {ex}</text></svg>')
    open(path, "w").write("\n".join(o))


RANK = {"PAPER ENTRY NOW": 0, "CONFIRMED — QUOTE UNVERIFIED": 1, "MISSED": 2}
WATCH_RANK = {"trigger_formed": 3, "retest": 4, "breakout": 5}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--top", type=int, default=50)
    ap.add_argument("--verbose", action="store_true")
    ap.add_argument("--exchange", choices=["binance", "okx"], default="binance")
    ap.add_argument("--chart", help="write a labelled SVG chart of the strongest idea to this path")
    a = ap.parse_args()
    global EX
    EX = a.exchange
    now_uk = datetime.now(UK).strftime("%a %d %b %Y %H:%M UK")
    print(f"UK time: {now_uk}")
    if EX == "okx":
        print("Exchange / candle source: OKX USDT-margined perpetuals, official public API (www.okx.com), closed candles")
    else:
        print("Candle source: Binance USDT-M Futures public API (fapi.binance.com), completed candles")
    # one data-source check before fetching charts
    try:
      if EX == "okx":
        server = int(okx_get("/api/v5/public/time")[0]["ts"])
        offset = server - time.time() * 1000
        ins = okx_get("/api/v5/public/instruments", instType="SWAP")
        ticks = {x["instId"]: float(x["tickSz"]) for x in ins
                 if x.get("settleCcy") == "USDT" and x.get("ctType") == "linear" and x.get("state") == "live"}
        # 24h quote volume in USDT = 24h base volume (volCcy24h) x last price
        t24 = [{"symbol": x["instId"], "quoteVolume": float(x["volCcy24h"]) * float(x["last"] or 0)}
               for x in okx_get("/api/v5/market/tickers", instType="SWAP")]
      else:
        get("/fapi/v1/ping")
        server = get("/fapi/v1/time")["serverTime"]
        offset = server - time.time() * 1000
        info = get("/fapi/v1/exchangeInfo")
        ticks = {s["symbol"]: float(next(f["tickSize"] for f in s["filters"] if f["filterType"] == "PRICE_FILTER"))
                 for s in info["symbols"]
                 if s.get("contractType") == "PERPETUAL" and s.get("quoteAsset") == "USDT" and s.get("status") == "TRADING"}
        t24 = get("/fapi/v1/ticker/24hr")
    except (DataError, KeyError, StopIteration, TypeError) as e:
        print(f"DATA UNAVAILABLE — {e}")
        return 2
    ranked = sorted((x for x in t24 if x["symbol"] in ticks), key=lambda x: -float(x["quoteVolume"]))[:a.top]
    syms = [x["symbol"] for x in ranked]
    now = int(time.time() * 1000 + offset)
    results, errors = [], []

    def work(s):
        try:
            return scan_symbol(s, ticks[s], now, offset)
        except DataError as e:
            errors.append(str(e))
            return None

    with ThreadPoolExecutor(8) as ex:
        for r in ex.map(work, syms):
            if r:
                results.extend(r)
    checked = len(syms) - len(errors)
    print(f"Coverage: {checked}/{len(syms)} checked (longs and shorts) | NEWS UNVERIFIED")
    if checked == 0:
        print(f"DATA UNAVAILABLE — no exact-contract candles returned ({errors[0] if errors else 'unknown'})")
        return 2
    if a.verbose:
        for r in results:
            print("  ", r["sym"], r["side"], r["stage"], {k: r[k] for k in ("level", "trigger", "tp") if k in r})
        for e in errors:
            print("   error:", e)
    ideas = [r for r in results if r["stage"] == "confirmed"] + \
            [r for r in results if r["stage"] in WATCH_RANK]
    order = {s: i for i, s in enumerate(syms)}
    ideas.sort(key=lambda r: (RANK.get(r.get("status"), WATCH_RANK.get(r["stage"], 9)), order[r["sym"]]))
    if ideas:
        print()
        print("\n\n".join(render(r) for r in ideas[:2]))
        if a.chart:
            chart_svg(ideas[0], a.chart)
            print(f"\nChart: {a.chart}")
        return 0
    # nothing qualifies: one sentence with actual counts
    def n(stages):
        return len({r["sym"] for r in results if r["stage"] in stages})
    trend = n({"trend", "breakout", "cancelled", "retest", "trigger_formed", "expired", "stale", "no_target", "rr_fail", "invalidated", "confirmed"})
    brk = n({"cancelled", "expired", "stale", "no_target", "rr_fail", "invalidated"})
    canc = n({"cancelled"}); stale = n({"stale"}); notgt = n({"no_target"}); rrf = n({"rr_fail"})
    msg = f"Of {checked} checked, {trend} had a 1H trend in either direction; {brk} had a live or recent breakout with that trend"
    detail = [f"{canc} cancelled by a 15m close back through the level" if canc else "",
              f"{stale} confirmed more than 5 min ago" if stale else "",
              f"{notgt} had no untouched target" if notgt else "",
              f"{rrf} failed 2:1 or traded through stop/target" if rrf else ""]
    detail = [d for d in detail if d]
    print("\n" + msg + (f" ({'; '.join(detail)})" if detail else "") + "; none is a valid first-pullback setup now.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
