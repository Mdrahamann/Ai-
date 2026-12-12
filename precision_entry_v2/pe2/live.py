"""Live alerts-only paper bot: scan at each 5m close, alert, track every signal's lifecycle. Never places orders."""
import json, logging, os, sqlite3, threading, time, urllib.request, urllib.parse
from collections import defaultdict, deque
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
from . import okx
from .series import Series
from .models import Ctx, model_a, model_b, model_c, trend_up_1h, targets, CFG
from .regime import Regime
from .execution import net_rr, worst_fill, floor_tick, COST, half_spread
from collections import Counter

UK = ZoneInfo("Europe/London")
log = logging.getLogger("pe2")
ACTIVE = ("WATCH", "CONFIRMED", "WAITING FOR ENTRY", "PAPER FILLED")
NAMES = {"A": "A · Trend continuation (first pullback)", "B": "B · Momentum breakout", "C": "C · Liquidity reversal"}
METHOD_TXT = {"A": "market at first quote after confirmation", "B": "shallow pullback limit", "C": "deep structural retest limit"}


def uk(ms, fmt="%H:%M"):
    return datetime.fromtimestamp(ms / 1000, timezone.utc).astimezone(UK).strftime(fmt)


def fmtp(x, tick):
    if x is None:
        return "none"
    d = max(0, len(f"{tick:.12f}".rstrip("0").split(".")[1]))
    return f"{x:,.{d}f}"


# ------------------------------------------------------------------ persistence
def open_db(path):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    db = sqlite3.connect(path, check_same_thread=False)
    db.executescript("""
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS signals(id TEXT PRIMARY KEY, created_ts INTEGER, model TEXT, method TEXT, inst TEXT, side TEXT,
        status TEXT, confirm_ts INTEGER, expiry_ts INTEGER, plan REAL, worst REAL, sl REAL, tp1 REAL, tp2 REAL, rr REAL,
        cancel_kind TEXT, cancel_level REAL, tick REAL, fill_px REAL, fill_ts INTEGER, exit_px REAL, exit_ts INTEGER,
        r REAL, checked_ts INTEGER, data TEXT);
    CREATE TABLE IF NOT EXISTS events(ts INTEGER, signal_id TEXT, status TEXT, note TEXT);
    CREATE TABLE IF NOT EXISTS alerts(key TEXT PRIMARY KEY, ts INTEGER);
    CREATE TABLE IF NOT EXISTS session(day TEXT PRIMARY KEY, losses INTEGER, pnl_pct REAL, halted INTEGER);
    CREATE TABLE IF NOT EXISTS flow(inst TEXT, minute INTEGER, buy REAL, sell REAL, PRIMARY KEY(inst, minute)) WITHOUT ROWID;
    """)
    return db


# ------------------------------------------------------------------ telegram (separate config, env secrets)
class Notifier:
    def __init__(self, dry):
        self.token = os.environ.get("PE2_TELEGRAM_TOKEN")
        self.chat = os.environ.get("PE2_TELEGRAM_CHAT_ID")
        self.dry = dry or not (self.token and self.chat)

    def send(self, text):
        log.info("ALERT\n%s", text)
        if self.dry:
            print(text + "\n" + "-" * 40, flush=True)
            return
        data = urllib.parse.urlencode({"chat_id": self.chat, "text": text, "disable_web_page_preview": "true"}).encode()
        for attempt in range(3):
            try:
                urllib.request.urlopen(f"https://api.telegram.org/bot{self.token}/sendMessage", data=data, timeout=15).read()
                return
            except Exception as e:
                log.warning("telegram send failed (%s), retry %d", e, attempt + 1)
                time.sleep(2 * (attempt + 1))


# ------------------------------------------------------------------ websocket feed (optional dependency)
class Feed:
    """OKX public WebSocket: tickers (bid/ask/ts) and trades (genuine taker side -> per-minute buy/sell volume).
    Auto-reconnects with backoff. Falls back silently to REST if `websockets` is not installed."""
    URL = "wss://ws.okx.com:8443/ws/v5/public"

    def __init__(self, enabled):
        self.quotes, self.flow, self.insts = {}, defaultdict(lambda: deque(maxlen=240)), set()
        self.ok, self.lock = False, threading.Lock()
        self.enabled = enabled
        if enabled:
            try:
                import websockets  # noqa: F401
            except ImportError:
                log.warning("websockets not installed: using REST quotes, no live trade-side volume")
                self.enabled = False
        if self.enabled:
            threading.Thread(target=self._run, daemon=True).start()

    def set_insts(self, insts):
        with self.lock:
            self.insts = set(insts)
        self._resub = True

    def quote(self, inst):
        q = self.quotes.get(inst)
        return q if q and self.ok else None

    def _run(self):
        import asyncio
        asyncio.run(self._loop())

    async def _loop(self):
        import asyncio, websockets
        backoff = 1
        while True:
            try:
                async with websockets.connect(self.URL, ping_interval=20, ping_timeout=20, max_size=2 ** 22) as ws:
                    subbed = set()
                    self.ok, backoff = True, 1
                    log.info("websocket connected")
                    while True:
                        with self.lock:
                            want = set(self.insts)
                        if want != subbed:
                            add = [{"channel": c, "instId": i} for i in want - subbed for c in ("tickers", "trades")]
                            rem = [{"channel": c, "instId": i} for i in subbed - want for c in ("tickers", "trades")]
                            for k in range(0, len(add), 40):
                                await ws.send(json.dumps({"op": "subscribe", "args": add[k:k + 40]}))
                            if rem:
                                await ws.send(json.dumps({"op": "unsubscribe", "args": rem}))
                            subbed = want
                        try:
                            msg = await asyncio.wait_for(ws.recv(), timeout=25)
                        except asyncio.TimeoutError:
                            await ws.send("ping"); continue
                        if msg == "pong":
                            continue
                        self._handle(json.loads(msg))
            except Exception as e:
                self.ok = False
                log.warning("websocket error %s; reconnect in %ss", e, backoff)
                await asyncio.sleep(backoff)
                backoff = min(backoff * 2, 60)

    def _handle(self, m):
        arg, data = m.get("arg", {}), m.get("data")
        if not data:
            return
        ch, inst = arg.get("channel"), arg.get("instId")
        if ch == "tickers":
            x = data[0]
            self.quotes[inst] = dict(bid=float(x["bidPx"]), ask=float(x["askPx"]), last=float(x["last"]), ts=int(x["ts"]))
        elif ch == "trades":
            for t in data:
                mi = int(t["ts"]) // 60_000
                dq = self.flow[inst]
                if not dq or dq[-1][0] != mi:
                    dq.append([mi, 0.0, 0.0])
                dq[-1][1 if t["side"] == "buy" else 2] += float(t["sz"]) * float(t["px"])

    def cvd(self, inst, minutes=60):
        dq = self.flow.get(inst)
        if not dq:
            return None
        now = int(time.time() // 60)
        rows = [x for x in dq if x[0] >= now - minutes]
        return (sum(x[1] for x in rows) - sum(x[2] for x in rows)) if rows else None


# ------------------------------------------------------------------ the bot
class Bot:
    def __init__(self, cfg, dry=False):
        self.cfg, self.db = cfg, open_db(cfg["db_path"])
        self.note = Notifier(dry)
        self.feed = Feed(cfg.get("websocket", True))
        self.instr, self.universe, self.uni_ts = {}, [], 0
        self.offset = 0

    # ---- universe: top-N by 24h quote volume + top gainers/losers among liquid contracts
    def refresh_universe(self):
        self.instr = okx.instruments()
        tk = okx.tickers()
        ex = set(self.cfg["exclude_bases"])
        live = [i for i in self.instr if i in tk and i.split("-")[0] not in ex]
        live.sort(key=lambda i: -tk[i]["qv24"])
        uni = live[:self.cfg["universe_top_volume"]]
        pool = live[:self.cfg["gainers_losers_min_volume_rank"]]
        chg = sorted(pool, key=lambda i: (tk[i]["last"] / tk[i]["open24"] - 1) if tk[i]["open24"] else 0)
        k = self.cfg["gainers_losers_each"]
        for i in chg[:k] + chg[-k:]:
            if i not in uni:
                uni.append(i)
        self.universe, self.uni_ts = uni, time.time()
        self.feed.set_insts(uni)
        log.info("universe %d contracts", len(uni))

    def quote(self, inst):
        q = self.feed.quote(inst)
        if q is None:
            q = okx.ticker(inst)
            q["src"] = "REST"
        else:
            q = dict(q, src="WS")
        return q

    def now_ms(self):
        return int(time.time() * 1000 + self.offset)

    # ---- one scan at a 5m close
    def scan(self):
        self.offset = okx.server_time_ms() - time.time() * 1000
        if time.time() - self.uni_ts > 3600:
            self.refresh_universe()
        now = self.now_ms()
        checked, errors, found = 0, [], []
        with ThreadPoolExecutor(4) as ex:
            for res in ex.map(lambda i: self._scan_inst(i, now), self.universe):
                if isinstance(res, str):
                    errors.append(res)
                else:
                    checked += 1; found += res
        self.persist_flow()
        log.info("scan: %d/%d checked, %d new candidates, errors=%d", checked, len(self.universe), len(found), len(errors))
        if checked == 0:
            log.error("DATA UNAVAILABLE: %s", errors[:1])
        for item in found:
            self.handle_new(item)
        return checked, len(self.universe), errors

    def _scan_inst(self, inst, now):
        try:
            tick = self.instr[inst]["tick"]
            raw = {b: [r for r in okx.recent_candles(inst, b, 300) if r[7] == 1 and r[0] + okx.BAR_MS[b] <= now]
                   for b in ("5m", "15m", "1h")}
        except okx.OkxError as e:
            return f"{inst}: {e}"
        if min(len(v) for v in raw.values()) < 120:
            return f"{inst}: insufficient history"
        reg = Regime(Series(raw["1h"], "1h"))
        last5 = raw["5m"][-1][0] + 300_000
        out = []
        for side, mirror in (("LONG", False), ("SHORT", True)):
            ctx = Ctx(inst, side, tick, Series(raw["5m"], "5m", mirror), Series(raw["15m"], "15m", mirror),
                      Series(raw["1h"], "1h", mirror), reg)
            rej = Counter()
            opps = []
            en = self.cfg["models_enabled"]
            if "A" in en: opps += model_a(ctx)
            if "B" in en: opps += model_b(ctx, rej)
            if "C" in en: opps += model_c(ctx, rej)
            for o in opps:
                if o["confirm_ts"] == last5:                       # confirmed on the candle that just closed
                    out.append(("ENTRY", ctx, o))
            if self.cfg.get("watch_alerts") and "A" in en:
                w = watch_a(ctx)
                if w:
                    out.append(("WATCH", ctx, w))
        return out

    # ---- alerts
    def handle_new(self, item):
        kind, ctx, o = item
        cfg, now = self.cfg, self.now_ms()
        if kind == "WATCH":
            key = f"WATCH|{ctx.inst}|{ctx.side}|{o['level']}|{o['trigger']}"
            if not self._first(key):
                return
            self._record_watch(ctx, o)
            self.note.send(format_watch(ctx, o, self.quote(ctx.inst)))
            return
        model = o["model"]
        method, sk = cfg["entry_method"][model], cfg["stop_kind"][model]
        key = f"{model}|{ctx.inst}|{ctx.side}|{o['confirm_ts']}"
        if not self._first(key):
            return
        sl = o["stop_struct"] if sk == "struct" else o["stop_va"]
        tp = o["tp1"]
        sgn = -1 if ctx.side == "SHORT" else 1
        plan = {"A": o["close"], "B": o["shallow"], "C": o["deep"]}[method]
        reason = None
        if tp is None:
            reason = "no untouched structural target"
        elif plan is None or plan <= sl + ctx.tick or plan >= tp:
            reason = "entry method has no valid price for this setup"
        elif abs(o["close"] - sl) < cfg.get("min_stop_atr15", 0) * o["atr15"]:
            reason = f"stop inside {cfg['min_stop_atr15']} x ATR(15m) noise"
        if reason:
            log.info("skip %s: %s", key, reason); return
        if method != "A":
            plan = floor_tick(plan, ctx.tick)
        rr = net_rr(method, plan, sl, tp, ctx.tick)
        if rr < cfg["min_net_rr"]:
            log.info("skip %s: net R:R %.2f < %.1f", key, rr, cfg["min_net_rr"]); return
        worst = worst_fill(method, sl, tp, ctx.tick, cfg["min_net_rr"])
        halted, why = self.session_halted()
        blk = self.blackout()
        q = self.quote(ctx.inst)
        age = (now - q["ts"]) / 1000
        px = q["ask"] if sgn == 1 else q["bid"]                    # real price
        lpx = sgn * px                                             # long space
        status = "WAITING FOR ENTRY"
        if halted or blk:
            log.info("no alert for %s: %s", key, why if halted else f"news blackout {blk}"); status = "EXPIRED"
        elif method == "A":
            if age > cfg["quote_max_age_s"]:
                status = "CONFIRMED"                                # quote unverified: no entry alert
            elif lpx - half_spread(px, ctx.tick) > worst:           # quote already contains the half-spread; don't count it twice
                status = "MISSED"                                   # never chase
            elif lpx <= sl:
                status = "INVALIDATED"
            else:
                status = "PAPER FILLED"
        sid = key
        row = dict(id=sid, created_ts=now, model=model, method=method, inst=ctx.inst, side=ctx.side, status=status,
                   confirm_ts=o["confirm_ts"], expiry_ts=min(o["expiry"], o["confirm_ts"] + 3_600_000) if method != "A" else o["confirm_ts"] + 300_000,
                   plan=sgn * plan, worst=sgn * worst, sl=sgn * sl, tp1=sgn * tp, tp2=sgn * o["tp2"] if o["tp2"] else None, rr=rr,
                   cancel_kind=(o.get("cancel") or (None, None))[0], cancel_level=sgn * o["cancel"][1] if o.get("cancel") else None,
                   tick=ctx.tick, fill_px=px if status == "PAPER FILLED" else None, fill_ts=now if status == "PAPER FILLED" else None,
                   exit_px=None, exit_ts=None, r=None, checked_ts=o["confirm_ts"],
                   data=json.dumps(dict(regime=o["regime"], feats=o["feats"], level=sgn * o.get("level", 0), trigger=sgn * o["trigger"] if o.get("trigger") else None,
                                        quote=q, cvd60=self.feed.cvd(ctx.inst), setup_ts=o["setup_ts"])))
        self.db.execute(f"INSERT OR REPLACE INTO signals({','.join(row)}) VALUES({','.join('?' * len(row))})", list(row.values()))
        self.event(sid, status, f"rr={rr:.2f} quote={px} age={age:.1f}s src={q.get('src')}")
        self.db.commit()
        if status in ("PAPER FILLED", "WAITING FOR ENTRY"):
            self.note.send(format_entry(ctx, o, row, q, age) + (f"\n⚠️ {cfg['backtest_note']}" if cfg.get("backtest_note") else ""))
        elif status == "MISSED":
            log.info("%s MISSED at alert time: quote %s beyond worst fill %s", sid, px, row["worst"])

    def persist_flow(self):
        """Store completed minutes of genuine taker buy/sell volume (USDT) for later feature evaluation."""
        cur = int(time.time() // 60)
        rows = [(i, m, b, s_) for i, dq in list(self.feed.flow.items()) for m, b, s_ in list(dq) if m < cur]
        if rows:
            self.db.executemany("INSERT OR REPLACE INTO flow VALUES(?,?,?,?)", rows); self.db.commit()

    def _first(self, key):
        try:
            self.db.execute("INSERT INTO alerts VALUES(?,?)", (key, self.now_ms())); self.db.commit(); return True
        except sqlite3.IntegrityError:
            return False                                            # duplicate alert prevention

    def _record_watch(self, ctx, w):
        sgn = -1 if ctx.side == "SHORT" else 1
        sid = f"WATCH|{ctx.inst}|{ctx.side}|{w['setup_ts']}"
        self.db.execute("INSERT OR IGNORE INTO signals(id, created_ts, model, method, inst, side, status, confirm_ts, expiry_ts, tick, data) "
                        "VALUES(?,?,?,?,?,?,?,?,?,?,?)", (sid, self.now_ms(), "A", "-", ctx.inst, ctx.side, "WATCH", None, w["expiry"],
                                                         ctx.tick, json.dumps(dict(level=sgn * w["level"], trigger=sgn * w["trigger"]))))
        self.event(sid, "WATCH", f"trigger {sgn * w['trigger']}")
        self.db.commit()

    def event(self, sid, status, note=""):
        self.db.execute("INSERT INTO events VALUES(?,?,?,?)", (self.now_ms(), sid, status, note))

    # ---- risk / session
    def session_day(self):
        return datetime.now(UK).strftime("%Y-%m-%d")

    def session_halted(self):
        r = self.db.execute("SELECT losses, pnl_pct, halted FROM session WHERE day=?", (self.session_day(),)).fetchone()
        if r and r[2]:
            return True, f"session halted ({r[0]} losses, {r[1]:.2f}%)"
        return False, ""

    def book_result(self, r_mult, loss):
        day = self.session_day()
        cur = self.db.execute("SELECT losses, pnl_pct, halted FROM session WHERE day=?", (day,)).fetchone() or (0, 0.0, 0)
        losses, pnl = cur[0] + (1 if loss else 0), cur[1] + r_mult * self.cfg["risk_per_trade_pct"]
        halted = int(losses >= self.cfg["session_max_losses"] or pnl <= -self.cfg["session_max_drawdown_pct"])
        self.db.execute("INSERT OR REPLACE INTO session VALUES(?,?,?,?)", (day, losses, pnl, halted))
        if halted and not cur[2]:
            self.note.send(f"⛔ Paper session stopped for today ({losses} losses, {pnl:.2f}%). No new entry alerts until tomorrow (UK).")

    def blackout(self):
        now = datetime.now(UK).strftime("%Y-%m-%d %H:%M")
        for b in self.cfg.get("news_blackouts_uk", []):
            if b["start"] <= now < b["end"]:
                return b.get("label", "blackout")
        return None

    # ---- lifecycle tracking on closed 1m candles (same rules as the backtest)
    def track(self):
        rows = self.db.execute("SELECT id, inst, side, status, plan, sl, tp1, tick, expiry_ts, checked_ts, cancel_kind, cancel_level, fill_px, method, rr "
                               "FROM signals WHERE status IN ('CONFIRMED','WAITING FOR ENTRY','PAPER FILLED','WATCH')").fetchall()
        now = self.now_ms()
        for sid, inst, side, st, plan, sl, tp, tick, exp, chk, ck, cl, fpx, method, rr in rows:
            if st == "WATCH":
                if exp and now > exp:
                    self.set_status(sid, "EXPIRED", "watch expired")
                continue
            if st == "CONFIRMED":
                self.set_status(sid, "EXPIRED", "quote unverified within entry window"); continue
            sg = -1 if side == "SHORT" else 1
            try:
                c1 = [r for r in okx.recent_candles(inst, "1m", 100) if r[7] == 1 and r[0] >= chk]
            except okx.OkxError as e:
                log.warning("track %s: %s", sid, e); continue
            for ts, o, h, l, c, *_ in c1:
                H, Lw = (h, l) if sg == 1 else (-l, -h)            # long space
                P, S, T = sg * plan, sg * sl, sg * tp
                if st == "WAITING FOR ENTRY":
                    fill = Lw <= P - tick
                    hit_tp = H >= T
                    if fill and hit_tp:
                        self.set_status(sid, "UNKNOWN", "fill and TP in same 1m candle"); st = "UNKNOWN"; break
                    if hit_tp:
                        self.set_status(sid, "MISSED", "TP reached before entry"); st = "MISSED"; break
                    if ck and ((ck.startswith("5m") and ts % 300_000 == 240_000) or (ck.startswith("15m") and ts % 900_000 == 840_000)):
                        cc = self._close_of(inst, "5m" if ck.startswith("5m") else "15m", ts + 60_000)
                        if cc is not None and sg * cc < sg * cl:
                            self.set_status(sid, "INVALIDATED", f"{ck} {cl} before entry"); st = "INVALIDATED"; break
                    if fill:
                        self.db.execute("UPDATE signals SET status='PAPER FILLED', fill_px=?, fill_ts=? WHERE id=?", (plan, ts, sid))
                        self.event(sid, "PAPER FILLED", f"limit {plan} traded through")
                        self.note.send(f"✅ PAPER FILLED · {inst} {side} at {plan} (limit traded through, {uk(ts + 60_000)} UK)")
                        st = "PAPER FILLED"
                        if Lw <= S:
                            self.close_trade(sid, inst, side, "SL HIT", sl, ts, plan, tick, method); st = "SL HIT"; break
                        continue
                    if ts + 60_000 >= exp:
                        self.set_status(sid, "EXPIRED", "limit not filled before expiry"); st = "EXPIRED"; break
                elif st == "PAPER FILLED":
                    a, b = Lw <= S, H >= T
                    if a and b:
                        self.set_status(sid, "UNKNOWN", "SL and TP in same 1m candle"); st = "UNKNOWN"; break
                    if a or b:
                        self.close_trade(sid, inst, side, "SL HIT" if a else "TP HIT", sl if a else tp, ts, fpx or plan, tick, method)
                        st = "closed"; break
            if c1 and st in ("WAITING FOR ENTRY", "PAPER FILLED"):
                self.db.execute("UPDATE signals SET checked_ts=? WHERE id=?", (c1[-1][0] + 60_000, sid))
        self.db.commit()

    def _close_of(self, inst, bar, close_t):
        for r in okx.recent_candles(inst, bar, 3):
            if r[0] + okx.BAR_MS[bar] == close_t and r[7] == 1:
                return r[4]
        return None

    def close_trade(self, sid, inst, side, status, px, ts, fill, tick, method):
        sg = -1 if side == "SHORT" else 1
        plan, sl = self.db.execute("SELECT plan, sl FROM signals WHERE id=?", (sid,)).fetchone()
        gross = sg * (px - fill)
        cost = (COST["taker"] if method == "A" else COST["maker"]) * fill + (COST["maker"] * px if status == "TP HIT" else
                (COST["taker"] + COST["slip"]) * px + half_spread(px, tick))
        risk = sg * (plan - sl) + (COST["taker"] if method == "A" else COST["maker"]) * plan + (COST["taker"] + COST["slip"]) * sl + half_spread(sl, tick)
        r = (gross - cost) / risk
        self.db.execute("UPDATE signals SET status=?, exit_px=?, exit_ts=?, r=? WHERE id=?", (status, px, ts + 60_000, r, sid))
        self.event(sid, status, f"exit {px} r={r:.2f}")
        self.book_result(r, r <= 0)
        self.note.send(f"{'🎯' if status == 'TP HIT' else '🛑'} {status} · {inst} {side} at {px} ({uk(ts + 60_000)} UK) · {r:+.2f}R net (paper)")

    def set_status(self, sid, st, note):
        self.db.execute("UPDATE signals SET status=? WHERE id=?", (st, sid))
        self.event(sid, st, note)
        log.info("%s -> %s (%s)", sid, st, note)


# ------------------------------------------------------------------ model A watch state (breakout + retest, trigger known, not yet closed through)
def watch_a(ctx):
    s5, s15 = ctx.s5, ctx.s15
    now = s5.t[-1]
    from bisect import bisect_right
    for j in range(s15.n - 1, max(s15.n - 17, 0), -1):           # breakouts within the 4h expiry
        k = bisect_right(ctx.sh15_known, s15.ts[j]) - 1
        if k < 0:
            continue
        pi, lvl, _ = ctx.sh15[k]
        if s15.c[j] <= lvl or any(s15.c[x] > lvl for x in range(pi + 3, j)):
            continue
        T15, exp = s15.t[j], s15.t[j] + 4 * 3_600_000
        if now > exp or not trend_up_1h(ctx, T15):
            return None
        if any(s15.c[x] < lvl for x in range(j + 1, s15.n)):
            return None
        i0 = s5.idx_open_at_or_after(T15)
        r = s5.first_low_le(i0, lvl)
        if r is None:
            return None
        p = bisect_right(ctx.sh5_piv, r - 1)
        if p >= len(ctx.sh5):
            return None
        pi5, pp, kt = ctx.sh5[p]
        if any(s5.c[x] > pp for x in range(pi5 + 3, s5.n)):
            return None                                           # already triggered (entry path handles it)
        tps = targets(ctx, now, pp)
        return dict(level=lvl, trigger=pp, setup_ts=T15, expiry=exp, low=min(s5.l[r:]), tp1=tps[0] if tps else None,
                    regime=ctx.regime(now))
    return None


# ------------------------------------------------------------------ message formats
def _trend_txt(side, regime):
    return ("Bullish — higher 1H highs & lows" if side == "LONG" else "Bearish — lower 1H highs & lows") + f" (regime: {regime.replace('_', ' ').lower()})"


def format_entry(ctx, o, row, q, age):
    t, side, sg = ctx.tick, ctx.side, -1 if ctx.side == "SHORT" else 1
    up = side == "LONG"
    status = "PAPER ENTRY NOW" if row["status"] == "PAPER FILLED" else "WAIT"
    px = q["ask"] if up else q["bid"]
    word = "above" if up else "below"
    lvl = o.get("level")
    s15 = {"A": f"Closed {word} swing level {fmtp(sg * lvl, t)} at {uk(o['setup_ts'])} UK (confirmed)",
           "B": f"Broke {word} 4h range {'high' if up else 'low'} {fmtp(sg * lvl, t)} at {uk(o['setup_ts'])} UK (confirmed)",
           "C": f"Swept 1H {'low' if up else 'high'} {fmtp(sg * lvl, t)} and closed back at {uk(o['setup_ts'])} UK (confirmed)"}[o["model"]]
    c5 = (f"Closed {word} {fmtp(sg * o['trigger'], t)} at {uk(o['confirm_ts'])} UK (confirmed)" if o.get("trigger") is not None
          else f"Confirmed at {uk(o['confirm_ts'])} UK close {fmtp(sg * o['close'], t)}")
    lo, hi = sorted([row["plan"], row["worst"]])
    reason = {"A": f"1H trend intact; the first {'pullback' if up else 'bounce'} to the 15m breakout level held and a 5m candle closed through the {'pullback lower high' if up else 'bounce higher low'}.",
              "B": "Range expansion on above-average volume, not overextended.",
              "C": "Liquidity sweep reclaimed, 5m structure shift with displacement and a fair value gap."}[o["model"]]
    return "\n".join([
        f"{'🟢 LONG' if up else '🔴 SHORT'}", f"Coin: {ctx.inst.replace('-USDT-SWAP', '')} (USDT perp)", "Exchange: OKX",
        f"Strategy: {NAMES[o['model']]} — entry {METHOD_TXT[row['method']]}", f"Status: {status}",
        f"1H trend: {_trend_txt(side, o['regime']) if o['model'] == 'A' else o['regime'].replace('_', ' ').lower()}",
        f"15m structure: {s15}", f"5m confirmation: {c5}", "",
        f"Current price: {fmtp(px, t)} ({'ask' if up else 'bid'}, {uk(q['ts'], '%H:%M:%S')} UK, {age:.0f}s old)",
        f"Entry price: {fmtp(row['plan'], t)}{' (limit — wait for fill)' if row['method'] != 'A' else ''}",
        f"Acceptable entry range: {fmtp(lo, t)} – {fmtp(hi, t)}",
        f"Stop loss: {fmtp(row['sl'], t)}", f"TP1: {fmtp(row['tp1'], t)}", f"TP2: {fmtp(row['tp2'], t)}",
        f"Net R:R: {row['rr']:.2f} (to TP1, after fees/spread/slippage/funding est.)",
        f"Expiry (UK time): {uk(row['expiry_ts'])}", "", f"Reason: {reason}", "NEWS UNVERIFIED · paper alert only, no order placed"])


def format_watch(ctx, w, q):
    t, sg, up = ctx.tick, -1 if ctx.side == "SHORT" else 1, ctx.side == "LONG"
    word = "above" if up else "below"
    px = q["ask"] if up else q["bid"]
    return "\n".join([
        f"{'🟢 LONG' if up else '🔴 SHORT'} · WATCH", f"Coin: {ctx.inst.replace('-USDT-SWAP', '')} (USDT perp)", "Exchange: OKX",
        f"Strategy: {NAMES['A']}", "Status: WAIT",
        f"1H trend: {_trend_txt(ctx.side, w['regime'])}",
        f"15m structure: Closed {word} {fmtp(sg * w['level'], t)} at {uk(w['setup_ts'])} UK (confirmed); first pullback has touched it",
        f"5m confirmation: NOT YET — wait for a 5m candle to CLOSE {word} {fmtp(sg * w['trigger'], t)}", "",
        f"Current price: {fmtp(px, t)}",
        "Entry price: provisional — only after that 5m close",
        f"Stop loss: provisional {fmtp(sg * w['low'] - sg * t, t)} (moves if the pullback extends)",
        f"TP1: {fmtp(sg * w['tp1'], t) if w['tp1'] is not None else 'none — would be skipped'} (provisional)",
        f"Cancel if: a 15m candle closes {'below' if up else 'above'} {fmtp(sg * w['level'], t)}",
        f"Expiry (UK time): {uk(w['expiry'])}", "",
        "Reason: Trend continuation setup awaiting candle-close confirmation. NEWS UNVERIFIED · paper only"])
