"""Candidate engine: 1H volatility-adjusted channel breakout. Shared by candidate/backtest.py and candidate/live.py.

Everything works in "long space": short setups are evaluated on mirrored prices (o,h,l,c) -> (-o,-l,-h,-c), so one
code path serves both sides. Settings are the pre-registered starting values (candidate/PREREGISTRATION.md)."""
import math
from decimal import Decimal
from pe2.execution import COST, half_spread, floor_tick
from pe2.series import atr as wilder_atr

SET = dict(channel=20, atr_n=14, stop_atr=2.0, tp1_r=2.0, tp2_r=3.0, split=0.5, time_exit_h=24,
           pullback_expiry_h=4, quote_max_age_s=15, max_chase_atr=0.1, entry_window_s=300)
H1, M15, M5, M1 = 3_600_000, 900_000, 300_000, 60_000


# ------------------------------------------------------------------ helpers
def mirror(rows):
    return [(r[0], -r[1], -r[3], -r[2], -r[4]) for r in rows]


def decimals(tick):
    return max(0, -Decimal(str(tick)).normalize().as_tuple().exponent)


def fmt(px, tick):
    return f"{px:.{decimals(tick)}f}"


def levels(fill, atr, tick):
    """Long-space stop/targets from the ACTUAL fill: stop rounded away from entry, targets rounded toward entry."""
    sl = floor_tick(fill - SET["stop_atr"] * atr, tick)
    r = fill - sl
    return sl, floor_tick(fill + SET["tp1_r"] * r, tick), floor_tick(fill + SET["tp2_r"] * r, tick)


def fill_price(raw, tick, cm=1.0):
    """Market buy (long space) at a traded/quoted price: half spread + slippage inside the price."""
    return raw + cm * (half_spread(abs(raw), tick) + COST["slip"] * abs(raw))


def exit_cost(kind, px, tick, cm=1.0):
    if kind in ("TP1", "TP2"):
        return cm * COST["maker"] * abs(px)
    return cm * ((COST["taker"] + COST["slip"]) * abs(px) + half_spread(abs(px), tick))


def net_risk(fill, sl, tick, cm=1.0):
    return (fill - sl) + cm * COST["taker"] * abs(fill) + exit_cost("SL", sl, tick, cm)


# ------------------------------------------------------------------ signals
def signals(h1):
    """h1: long-space completed 1H rows (ts,o,h,l,c). Breakout of the PREVIOUS `channel` candles (breakout candle excluded).
    Only windows of exactly `channel` consecutive hours are used (a data gap never fakes a channel)."""
    n = SET["channel"]
    if len(h1) <= n:
        return []
    a = wilder_atr([r[2] for r in h1], [r[3] for r in h1], [r[4] for r in h1], SET["atr_n"])
    out = []
    for i in range(max(n, SET["atr_n"]), len(h1)):
        if h1[i][0] - h1[i - n][0] != n * H1:
            continue
        level = max(r[2] for r in h1[i - n:i])
        if h1[i][4] > level:
            out.append(dict(i=i, T=h1[i][0] + H1, level=level, atr=a[i], close=h1[i][4]))
    return out


# ------------------------------------------------------------------ position (two targets, fixed stop)
class Position:
    """Feed candles that START AT OR AFTER the fill (never earlier). refine(ts_open, dur) returns finer candles for the
    same span (1m for a 5m candle, trade prints as zero-length candles for a 1m candle) or None."""

    def __init__(self, fill, t_in, sl, tp1, tp2, tick, cm=1.0, state=None):
        self.fill, self.t_in, self.sl, self.tp1, self.tp2, self.tick, self.cm = fill, t_in, sl, tp1, tp2, tick, cm
        st = state or {}
        self.open = st.get("open", {"TP1": SET["split"], "TP2": 1 - SET["split"]})
        self.exits = st.get("exits", [])                       # [frac, px, kind, ts]
        self.amb = st.get("amb")                               # (exits_if_stop_first, exits_if_targets_first)
        self.last_ts = st.get("last_ts", t_in)

    def state(self):
        return dict(open=self.open, exits=self.exits, amb=self.amb, last_ts=self.last_ts)

    @property
    def done(self):
        return self.amb is not None or not any(v > 1e-12 for v in self.open.values())

    def remaining(self):
        return sum(self.open.values())

    def _close(self, legs, px, kind, ts):
        for k in legs:
            if self.open[k] > 0:
                self.exits.append([self.open[k], px, kind if kind != "TGT" else k, ts]); self.open[k] = 0.0

    def bar(self, ts, dur, o, h, l, c, refine=None):
        if self.done:
            return
        end = ts + dur
        tg = {"TP1": self.tp1, "TP2": self.tp2}
        live = [k for k in ("TP1", "TP2") if self.open[k] > 0]
        if o <= self.sl:                                        # gapped through the stop: worse fill at the open
            self._close(live, o, "SL", ts); self.last_ts = end; return
        gap = [k for k in live if o >= tg[k]]                   # limit targets gapped through: filled at the limit price
        for k in gap:
            self._close([k], tg[k], k, ts)
        live = [k for k in live if k not in gap]
        hit_sl = l <= self.sl
        hit = [k for k in live if h >= tg[k]]
        if hit_sl and hit:
            rows = refine(ts, dur) if (refine and dur > 0) else None
            if rows:
                for r in rows:
                    self.bar(r[0], r[5] if len(r) > 5 else 0, r[1], r[2], r[3], r[4], refine if len(r) > 5 and r[5] > 0 else None)
                    if self.done:
                        break
                self.last_ts = end
                return
            stop_first = [[self.open[k], self.sl, "SL", end] for k in live]
            tgt_first = [[self.open[k], tg[k], k, end] for k in hit] + [[self.open[k], self.sl, "SL", end] for k in live if k not in hit]
            self.amb = (self.exits + stop_first, self.exits + tgt_first)
            self.last_ts = end
            return
        if hit_sl:
            self._close(live, self.sl, "SL", end)
        elif hit:
            self._close(hit, None, "TGT", end)
            for e in self.exits:
                if e[1] is None:
                    e[1] = tg[e[2]]
        self.last_ts = end

    def time_exit(self, px, ts):
        if not self.done:
            self._close([k for k in ("TP1", "TP2") if self.open[k] > 0], px, "TIME", ts)

    def r(self, exits=None, funding=0.0):
        """Net R of a set of exits (default: actual). funding = cost in price units per 1 unit of size (long space)."""
        ex = self.exits if exits is None else exits
        pnl = sum(f * (px - self.fill) - f * exit_cost(k, px, self.tick, self.cm) for f, px, k, _ in ex)
        pnl -= self.cm * COST["taker"] * abs(self.fill) + funding
        return pnl / net_risk(self.fill, self.sl, self.tick, self.cm)

    def open_fraction_at(self, ts, exits=None):
        ex = self.exits if exits is None else exits
        return 1.0 - sum(f for f, px, k, t in ex if t <= ts)


def funding_cost(pos, settlements, side_sign, exits=None):
    """settlements: [(ts, rate or None)] inside (t_in, t_out]. Real rate: paid by longs when positive (side_sign=+1),
    received by shorts. Missing rate: conservative assumed cost for either side."""
    real = 0.0
    for ts, rate in settlements:
        frac = pos.open_fraction_at(ts, exits)
        if frac <= 0:
            continue
        if rate is None:
            real += COST["funding_assumed"] * abs(pos.fill) * frac
        else:
            real += side_sign * rate * abs(pos.fill) * frac
    return real


# ------------------------------------------------------------------ first-pullback state machine (method P)
def pullback_state(sig, c5, now_close=None):
    """Rebuilt from raw 5m candles every time (stateless). c5: long-space completed 5m rows (ts,o,h,l,c).
    Returns dict(state=..., ...) with state in NO_RETEST_YET / TRIGGER_PENDING / WAIT (trigger known) / CONFIRMED /
    CANCELLED / EXPIRED. Confirmation time = close time of the confirming 5m candle."""
    T, L = sig["T"], sig["level"]
    exp = T + SET["pullback_expiry_h"] * H1
    st = dict(state="NO_RETEST_YET", level=L, expiry=exp)
    j0 = next((j for j, r in enumerate(c5) if r[0] >= T), None)
    if j0 is None:
        return st
    retest = trig = known = None
    for j in range(j0, len(c5)):
        ts, o, h, l, c = c5[j][:5]
        e = ts + M5
        if e > exp:
            return dict(st, state="EXPIRED", at=exp)
        if e % M15 == 0 and c < L:                               # a 15m close back below the level cancels
            return dict(st, state="CANCELLED", at=e)
        if retest is None:
            if l <= L:
                retest = j; st.update(state="TRIGGER_PENDING", retest_ts=ts)
            continue
        if trig is None:
            p = j - 2
            if p >= retest and p >= 2 and all(c5[p][2] > c5[q][2] for q in (p - 2, p - 1, p + 1, p + 2)):
                trig, known = c5[p][2], j
                st.update(state="WAIT", trigger=trig, trigger_known=e)
            continue
        if j > known and c > trig:
            return dict(st, state="CONFIRMED", at=e, confirm_close=c)
    return st
