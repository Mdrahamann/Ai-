"""Live PAPER candidate: 1H channel breakout on BTC/ETH (OKX). Alerts only; never places orders.
Same engine as candidate/backtest.py. Separate database (data/candidate.sqlite) and log (logs/candidate.log).
Telegram: six-line entry/WAIT cards and one brief daily summary. Diagnostics go to the log only."""
import json, logging, sqlite3, time
from datetime import datetime, timedelta
from pe2 import okx
from pe2.live import Notifier, uk, UK
from pe2.execution import COST
from candidate.engine import (SET, H1, M5, M1, mirror, levels, signals, Position, funding_cost, pullback_state, fmt)

log = logging.getLogger("candidate")
SCHEMA = """
CREATE TABLE IF NOT EXISTS positions(id TEXT PRIMARY KEY, method TEXT, inst TEXT, side TEXT, status TEXT, sig_ts INTEGER,
    conf_ts INTEGER, quote_px REAL, quote_ts INTEGER, fill REAL, fill_ts INTEGER, sl REAL, tp1 REAL, tp2 REAL, tick REAL, atr REAL,
    contracts REAL, state TEXT, checked_ts INTEGER, last_close REAL, r REAL, r_lo REAL, r_hi REAL, exit_ts INTEGER, alerted INTEGER, data TEXT);
CREATE TABLE IF NOT EXISTS alerts(key TEXT PRIMARY KEY, ts INTEGER);
CREATE TABLE IF NOT EXISTS events(ts INTEGER, id TEXT, kind TEXT, note TEXT);
CREATE TABLE IF NOT EXISTS daily(day TEXT PRIMARY KEY, ts INTEGER);
"""


def base(inst):
    return inst.split("-")[0]


class Candidate:
    def __init__(self, cfg, dry=False):
        self.cfg = cfg
        self.db = sqlite3.connect(cfg["db_path"], timeout=60)
        self.db.executescript(SCHEMA)
        self.note = Notifier(dry)
        self.instr, self.offset = {}, 0.0

    def now(self):
        return int(time.time() * 1000 + self.offset)

    def event(self, pid, kind, note=""):
        self.db.execute("INSERT INTO events VALUES(?,?,?,?)", (self.now(), pid, kind, note))
        log.info("%s %s %s", pid, kind, note)

    def first(self, key):
        try:
            self.db.execute("INSERT INTO alerts VALUES(?,?)", (key, self.now())); self.db.commit(); return True
        except sqlite3.IntegrityError:
            return False

    def busy(self, inst, method):
        return self.db.execute("SELECT 1 FROM positions WHERE inst=? AND method=? AND status='OPEN'", (inst, method)).fetchone() is not None

    # ------------------------------------------------------------ scanning (after each 5m close)
    def scan(self):
        self.offset = okx.server_time_ms() - time.time() * 1000
        if not self.instr:
            self.instr = okx.instruments()
        now = self.now()
        ok = []
        for inst in self.cfg["insts"]:
            try:
                self.scan_inst(inst, now)
                ok.append(base(inst))
            except okx.OkxError as e:
                log.error("DATA UNAVAILABLE %s: %s", inst, e)
        self.db.commit()
        n_open = self.db.execute("SELECT count(*) FROM positions WHERE status='OPEN'").fetchone()[0]
        log.info("scan ok %d/%d (%s) · open paper positions %d", len(ok), len(self.cfg["insts"]), ",".join(ok), n_open)

    def scan_inst(self, inst, now):
        tick = self.instr[inst]["tick"]
        raw1 = okx.recent_candles(inst, "1h", 100)
        h1 = [r[:5] for r in raw1 if r[7] == 1 and r[0] + H1 <= now]
        forming = next((r for r in raw1 if r[7] == 0), None)
        c5 = [r[:5] for r in okx.recent_candles(inst, "5m", 300) if r[7] == 1 and r[0] + M5 <= now]
        if len(h1) < SET["channel"] + SET["atr_n"] or not c5:
            log.warning("%s insufficient candles", inst); return
        last1, last5 = h1[-1][0] + H1, c5[-1][0] + M5
        for side, flip in (("LONG", False), ("SHORT", True)):
            sg = -1 if flip else 1
            H, C = (mirror(h1), mirror(c5)) if flip else (h1, c5)
            sigs = signals(H)
            # --- method M: breakout on the 1H candle that just closed
            if sigs and sigs[-1]["T"] == last1 and now - last1 <= SET["entry_window_s"] * 1000:
                self.enter("M", inst, side, sigs[-1], last1, tick, now)
            # --- method P: first pullback after a recent breakout (rebuilt from raw candles every scan)
            for s in [s for s in sigs if now - s["T"] <= SET["pullback_expiry_h"] * H1]:
                k0 = next((k for k, r in enumerate(C) if r[0] >= s["T"]), len(C))
                st = pullback_state(s, C[max(0, k0 - 2):])
                if st["state"] == "CONFIRMED" and st["at"] == last5 and now - last5 <= SET["entry_window_s"] * 1000:
                    self.enter("P", inst, side, s, last5, tick, now)
                elif st["state"] == "WAIT" and self.cfg["alert_method"] == "P" and not self.busy(inst, "P"):
                    self.wait_card_p(inst, side, s, st, tick)
            # --- provisional WAIT for method M: the forming 1H candle is beyond the channel
            if self.cfg["alert_method"] == "M" and self.cfg.get("wait_alerts", True) and forming and not self.busy(inst, "M"):
                f = mirror([forming[:5]])[0] if flip else forming[:5]
                win = H[-SET["channel"]:]
                if len(win) == SET["channel"] and win[-1][0] + H1 == forming[0] and f[4] > max(r[2] for r in win):
                    self.wait_card_m(inst, side, f, max(r[2] for r in win), sigs, H, tick, forming[0] + H1)

    # ------------------------------------------------------------ entries (paper fill at a fresh executable quote)
    def enter(self, method, inst, side, sig, conf_ts, tick, now):
        pid = f"{method}|{inst}|{side}|{sig['T']}"
        if not self.first(pid):
            return
        if self.busy(inst, method):
            self.event(pid, "SKIP", "position already open on this contract"); return
        sg = -1 if side == "SHORT" else 1
        q = okx.ticker(inst)
        age = (self.now() - q["ts"]) / 1000
        raw = q["ask"] if sg == 1 else q["bid"]
        row = dict(id=pid, method=method, inst=inst, side=side, sig_ts=sig["T"], conf_ts=conf_ts, quote_px=raw, quote_ts=q["ts"],
                   tick=tick, atr=sig["atr"], alerted=0, data=json.dumps(dict(level=sg * sig["level"], quote=q, age_s=age)))
        if age > SET["quote_max_age_s"] or raw <= 0:
            row["status"] = "QUOTE_UNVERIFIED"                     # no defensible entry: no card
        else:
            px = sg * raw
            fill = px + COST["slip"] * abs(px)                     # the quote already contains the spread
            sl, tp1, tp2 = levels(fill, sig["atr"], tick)
            pos = Position(fill, q["ts"], sl, tp1, tp2, tick)
            ct = self.instr[inst].get("ctVal") or 1
            lot = self.instr[inst].get("lot") or 1
            per_ct = (fill - sl) * ct
            contracts = (self.cfg["paper_risk_usdt"] / per_ct // lot) * lot if per_ct > 0 else 0
            row.update(status="OPEN", fill=sg * fill, fill_ts=q["ts"], sl=sg * sl, tp1=sg * tp1, tp2=sg * tp2, contracts=contracts,
                       state=json.dumps(pos.state()), checked_ts=q["ts"])
        self.db.execute(f"INSERT INTO positions({','.join(row)}) VALUES({','.join('?' * len(row))})", list(row.values()))
        self.event(pid, row["status"], f"quote {raw} age {age:.1f}s level {sg * sig['level']} atr {sig['atr']:.6g}")
        if row["status"] == "OPEN" and method == self.cfg["alert_method"]:
            self.note.send(self.entry_card(row, conf_ts)); self.db.execute("UPDATE positions SET alerted=1 WHERE id=?", (pid,))
        self.db.commit()

    def entry_card(self, p, conf_ts):
        t, sg = p["tick"], (-1 if p["side"] == "SHORT" else 1)
        chase = p["quote_px"] + sg * SET["max_chase_atr"] * p["atr"]
        lo, hi = sorted((p["quote_px"], chase))
        valid = conf_ts + SET["entry_window_s"] * 1000
        side_px = "ask" if sg == 1 else "bid"
        cmp = "≤" if sg == 1 else "≥"
        return "\n".join([
            f"{base(p['inst'])} | OKX | {p['side']} | PAPER ENTRY NOW | {uk(self.now(), '%H:%M:%S')} UK",
            f"Current {fmt(p['quote_px'], t)} | Entry {fmt(lo, t)}–{fmt(hi, t)}",
            f"SL {fmt(p['sl'], t)} | TP1 {fmt(p['tp1'], t)} | TP2 {fmt(p['tp2'], t)}",
            f"Enter if {side_px} {cmp} {fmt(chase, t)} before {uk(valid)} UK",
            f"Exit if SL {fmt(p['sl'], t)} trades (all) · 50% at TP1, 50% at TP2 · rest at market {uk(p['fill_ts'] + SET['time_exit_h'] * H1, '%d %b %H:%M')} UK",
            f"Entry valid until {uk(valid)} UK | News unverified"])

    def wait_card_m(self, inst, side, f, level, sigs, H, tick, close_ts):
        key = f"WAITM|{inst}|{side}|{close_ts}"
        if not self.first(key):
            return
        sg = -1 if side == "SHORT" else 1
        from pe2.series import atr as wilder_atr
        a = wilder_atr([r[2] for r in H], [r[3] for r in H], [r[4] for r in H], SET["atr_n"])[-1]
        sl, tp1, tp2 = levels(f[4], a, tick)
        word = "above" if sg == 1 else "below"
        self.note.send("\n".join([
            f"{base(inst)} | OKX | {side} | WAIT | {uk(self.now(), '%H:%M')} UK",
            f"Current {fmt(sg * f[4], tick)} | Entry provisional ≈{fmt(sg * f[4], tick)} (market after the 1H close)",
            f"SL ≈{fmt(sg * sl, tick)} | TP1 ≈{fmt(sg * tp1, tick)} | TP2 ≈{fmt(sg * tp2, tick)} (provisional; reset from actual entry)",
            f"Enter if the 1H candle closing {uk(close_ts)} UK closes {word} {fmt(sg * level, tick)}",
            "Exit if SL trades (all) · 50% at TP1, 50% at TP2 · rest at market 24h after entry",
            f"Entry valid until {uk(close_ts + SET['entry_window_s'] * 1000)} UK | News unverified"]))
        self.event(key, "WAIT", f"level {sg * level} current {sg * f[4]} atr {a:.6g}")

    def wait_card_p(self, inst, side, s, st, tick):
        key = f"WAITP|{inst}|{side}|{s['T']}|{st['trigger']}"
        if not self.first(key):
            return
        sg = -1 if side == "SHORT" else 1
        sl, tp1, tp2 = levels(st["trigger"], s["atr"], tick)
        word, back = ("above", "below") if sg == 1 else ("below", "above")
        self.note.send("\n".join([
            f"{base(inst)} | OKX | {side} | WAIT | {uk(self.now(), '%H:%M')} UK",
            f"Current {fmt(okx.ticker(inst)['last'], tick)} | Entry provisional ≈{fmt(sg * st['trigger'], tick)} (market after confirmation)",
            f"SL ≈{fmt(sg * sl, tick)} | TP1 ≈{fmt(sg * tp1, tick)} | TP2 ≈{fmt(sg * tp2, tick)} (provisional; reset from actual entry)",
            f"Enter if a 5m candle closes {word} {fmt(sg * st['trigger'], tick)}",
            "Exit if SL trades (all) · 50% at TP1, 50% at TP2 · rest at market 24h after entry",
            f"Entry valid until {uk(st['expiry'])} UK (void on a 15m close {back} {fmt(sg * s['level'], tick)}) | News unverified"]))
        self.event(key, "WAIT", f"trigger {sg * st['trigger']}")

    # ------------------------------------------------------------ exit tracking (prices after the fill only)
    def candles_since(self, inst, start):
        now = self.now()
        if now - start > 95 * M1:
            rows = okx.history_candles(inst, "1m", start - start % M1, now)
        else:
            rows = [r for r in okx.recent_candles(inst, "1m", 100) if r[7] == 1]
        return [r[:5] for r in rows if r[0] + M1 > start and r[0] + M1 <= now]

    def track(self):
        rows = self.db.execute("SELECT id, inst, side, fill, fill_ts, sl, tp1, tp2, tick, state, checked_ts, last_close FROM positions "
                               "WHERE status='OPEN'").fetchall()
        for pid, inst, side, fill, fts, sl, tp1, tp2, tick, state, chk, last_close in rows:
            sg = -1 if side == "SHORT" else 1
            pos = Position(sg * fill, fts, sg * sl, sg * tp1, sg * tp2, tick, state=json.loads(state))
            t_end = fts + SET["time_exit_h"] * H1

            def prints(ts, dur, a=None):
                tr = okx.trades_between(inst, max(ts, fts if a is None else a), ts + M1)
                return [(t, sg * p, sg * p, sg * p, sg * p, 0) for t, p, *_ in tr] or None
            try:
                for ts, o, h, l, c in self.candles_since(inst, chk):
                    if ts + M1 > t_end or pos.done:
                        break
                    if ts < fts:                                       # the fill's own minute: only prints after the fill
                        for b in prints(ts, M1) or []:
                            pos.bar(b[0], 0, *b[1:5])
                    else:
                        L, Hh = (l, h) if sg == 1 else (-h, -l)
                        pos.bar(ts, M1, sg * o, Hh, L, sg * c, refine=lambda t, d: prints(t, d, t) if d == M1 else None)
                    chk, last_close = ts + M1, sg * c
            except okx.OkxError as e:
                log.warning("track %s: %s", pid, e); continue
            if not pos.done and self.now() >= t_end and chk >= t_end - M1 and last_close is not None:
                pos.time_exit(last_close, t_end)
            if pos.done:
                self.close(pid, inst, sg, pos)
            self.db.execute("UPDATE positions SET state=?, checked_ts=?, last_close=? WHERE id=?",
                            (json.dumps(pos.state()), chk, last_close, pid))
        self.db.commit()

    def close(self, pid, inst, sg, pos):
        try:
            fund = okx.funding_history(inst, pos.t_in - 8 * H1)
        except okx.OkxError:
            fund = []
        def settle(t_out):
            have = dict(fund); out, t = [], (pos.t_in // (8 * H1) + 1) * 8 * H1
            while t <= t_out:
                out.append((t, have.get(t))); t += 8 * H1
            return out
        if pos.amb:
            lo = pos.r(pos.amb[0], funding_cost(pos, settle(pos.amb[0][-1][3]), sg, pos.amb[0]))
            hi = pos.r(pos.amb[1], funding_cost(pos, settle(pos.amb[1][-1][3]), sg, pos.amb[1]))
            self.db.execute("UPDATE positions SET status='AMBIGUOUS', r_lo=?, r_hi=?, exit_ts=? WHERE id=?", (lo, hi, pos.amb[0][-1][3], pid))
            self.event(pid, "AMBIGUOUS", f"r between {lo:.3f} and {hi:.3f}")
            return
        t_out = max(e[3] for e in pos.exits)
        r = pos.r(funding=funding_cost(pos, settle(t_out), sg))
        self.db.execute("UPDATE positions SET status='CLOSED', r=?, exit_ts=? WHERE id=?", (r, t_out, pid))
        self.event(pid, "CLOSED", f"r={r:.3f} exits={[(e[0], sg * e[1], e[2], uk(e[3], '%d %b %H:%M')) for e in pos.exits]}")

    # ------------------------------------------------------------ daily summary (Telegram, brief)
    def daily(self):
        now_uk = datetime.now(UK)
        if now_uk.hour == 0 and now_uk.minute < 5:
            return
        day = (now_uk - timedelta(days=1)).strftime("%Y-%m-%d")
        if self.db.execute("SELECT 1 FROM daily WHERE day=?", (day,)).fetchone():
            return
        first = self.db.execute("SELECT min(quote_ts) FROM positions").fetchone()[0]
        started = self.db.execute("SELECT min(ts) FROM alerts").fetchone()[0]
        start = int(datetime.strptime(day, "%Y-%m-%d").replace(tzinfo=UK).timestamp() * 1000)
        end = start + 86_400_000
        if started is None or started >= end:                      # bot was not running that day
            self.db.execute("INSERT INTO daily VALUES(?,?)", (day, self.now())); self.db.commit(); return
        lines = [f"Candidate paper summary · {day} (UK)"]
        for m in (self.cfg["alert_method"], "P" if self.cfg["alert_method"] == "M" else "M"):
            d = self.db.execute("SELECT count(*), sum(r > 0), coalesce(sum(r),0) FROM positions WHERE method=? AND status='CLOSED' AND exit_ts>=? AND exit_ts<?",
                                (m, start, end)).fetchone()
            t = self.db.execute("SELECT count(*), coalesce(sum(r),0) FROM positions WHERE method=? AND status='CLOSED'", (m,)).fetchone()
            o = self.db.execute("SELECT count(*) FROM positions WHERE method=? AND status='OPEN'", (m,)).fetchone()[0]
            a = self.db.execute("SELECT count(*) FROM positions WHERE method=? AND status='AMBIGUOUS'", (m,)).fetchone()[0]
            tag = "alerts" if m == self.cfg["alert_method"] else "silent paper"
            lines.append(f"{m} ({tag}): {d[0]} closed, {d[1] or 0} wins, {d[2]:+.2f}R · total {t[1]:+.2f}R over {t[0]} · {o} open"
                         + (f" · {a} ambiguous" if a else ""))
        self.note.send("\n".join(lines))
        self.db.execute("INSERT INTO daily VALUES(?,?)", (day, self.now())); self.db.commit()
