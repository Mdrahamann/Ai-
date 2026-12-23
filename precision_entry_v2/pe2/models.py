"""Three independent signal models + a simple baseline. Every rule/threshold is in CFG and documented in README.
All logic is written long-only on a Ctx whose series may be mirrored (prices negated) for shorts.
Only information known at each candle's close is used (no look-ahead)."""
from bisect import bisect_right
from .series import ema

CFG = {
    "A": dict(expiry_h=4),
    "B": dict(box=16, box_max_atr1h=1.5, rng_min_atr15=1.2, body_min=0.5, relvol_min=1.5,
              ext_max_atr1h=1.0, climax_atr15=4.0, ema_ext_atr1h=3.0, cooldown=16),
    "C": dict(liq_min_age_h=4, mss_window=24, disp_body_atr5=1.0, disp_body_frac=0.6, ob_lookback=6),
    "BASE": dict(atr_stop=1.0, rr=2.5, cooldown=4),
    "entry": dict(shallow_frac=0.382, pending_min=60),
    "stop": dict(va_atr15=0.3),
}


class Ctx:
    """One instrument, one side. s5/s15/s1h are Series (mirrored for SHORT)."""
    def __init__(self, inst, side, tick, s5, s15, s1h, regime):
        self.inst, self.side, self.tick = inst, side, tick
        self.s5, self.s15, self.s1h, self.regime = s5, s15, s1h, regime
        self.e20, self.e50 = ema(s1h.c, 20), ema(s1h.c, 50)
        self.sh15, _ = s15.swings(); self.sh5, _ = s5.swings()
        self.sh15_known = [x[2] for x in self.sh15]
        self.sh5_piv = [x[0] for x in self.sh5]
        # daily (UTC) VWAP on 5m, in this ctx's price space
        self.vwap, num, den, day = [], 0.0, 0.0, None
        for i in range(s5.n):
            d = s5.ts[i] // 86_400_000
            if d != day:
                num = den = 0.0; day = d
            tp = (s5.h[i] + s5.l[i] + s5.c[i]) / 3
            num += tp * s5.vq[i]; den += s5.vq[i]
            self.vwap.append(num / den if den else tp)

    def h1_idx(self, T):
        return self.s1h.idx_closed_by(T)


def trend_up_1h(ctx, T):
    sh, sl = ctx.s1h.swings_known(T)
    return len(sh) >= 2 and len(sl) >= 2 and sh[-1][1] > sh[-2][1] and sl[-1][1] > sl[-2][1]


def targets(ctx, T, ref, n=2):
    """Nearest untouched, already-confirmed 15m/1H swing highs above ref, known by T. Never invented."""
    s5, cands = ctx.s5, set()
    for ser in (ctx.s15, ctx.s1h):
        sh, _ = ser.swings_known(T)
        for i, p, _k in reversed(sh[-400:]):
            if p <= ref:
                continue
            start = s5.idx_open_at_or_after(ser.t[i])           # first 5m candle after the pivot candle closed
            hit = s5.first_high_ge(start, p)
            if hit is None or s5.t[hit] > T:                      # not traded through by T (5m precision)
                cands.add(p)
    out = []
    for p in sorted(cands):
        if not out or p - out[-1] >= ctx.tick:
            out.append(p)
        if len(out) == n:
            break
    return out


def _opp(ctx, model, setup_ts, i_conf, stop, shallow, deep, cancel, expiry, extra):
    s5 = ctx.s5
    T, close = s5.t[i_conf], s5.c[i_conf]
    tps = targets(ctx, T, close)
    k = ctx.s15.idx_closed_by(T)
    a15 = ctx.s15.atr[k] if k >= 0 else 0.0
    feats = features(ctx, i_conf)
    return dict(model=model, inst=ctx.inst, side=ctx.side, setup_ts=setup_ts, confirm_ts=T, i_conf=i_conf,
                close=close, stop_struct=stop - ctx.tick, stop_va=_floor_tick(stop - ctx.tick - CFG["stop"]["va_atr15"] * a15, ctx.tick),
                stop_va_raw=stop - ctx.tick - CFG["stop"]["va_atr15"] * a15,
                shallow=shallow, deep=deep, tp1=tps[0] if tps else None, tp2=tps[1] if len(tps) > 1 else None,
                cancel=cancel, expiry=expiry, atr15=a15, regime=ctx.regime(T), feats=feats, **extra)


def _floor_tick(px, tick):
    """Round a long-space stop DOWN to the tick grid (further from entry; mirrored shorts round up in real prices)."""
    from .execution import floor_tick
    return floor_tick(px, tick)


def features(ctx, i):
    s5 = ctx.s5
    k = ctx.h1_idx(s5.t[i])
    base = sum(s5.vq[max(0, i - 20):i]) / max(1, min(20, i))
    return dict(relvol=round(s5.vq[i] / base, 3) if base else None,
                above_vwap=s5.c[i] > ctx.vwap[i],
                ema_trend=ctx.e20[k] > ctx.e50[k] if k >= 0 else None,
                atr_pct=round(ctx.s1h.atr[k] / abs(ctx.s1h.c[k]) * 100, 4) if k >= 0 else None)


# ---------------------------------------------------------------- MODEL A: trend continuation, first pullback
def model_a(ctx):
    s5, s15, cfg = ctx.s5, ctx.s15, CFG["A"]
    out, seen = [], set()
    for j in range(s15.n):
        k = bisect_right(ctx.sh15_known, s15.ts[j]) - 1          # latest swing confirmed before candle j opened
        if k < 0:
            continue
        pi, lvl, _ = ctx.sh15[k]
        if s15.c[j] <= lvl or any(s15.c[x] > lvl for x in range(pi + 3, j)):
            continue                                              # not a first close above this level
        T15 = s15.t[j]
        if not trend_up_1h(ctx, T15):
            continue
        exp = T15 + cfg["expiry_h"] * 3_600_000
        i0 = s5.idx_open_at_or_after(T15)
        e = s5.idx_closed_by(exp) + 1
        r = s5.first_low_le(i0, lvl, e)                          # first 5m touch of the level (breakout candle excluded)
        if r is None:
            continue
        cancel_t = next((s15.t[x] for x in range(j + 1, s15.n) if s15.t[x] <= exp and s15.c[x] < lvl), None)
        if cancel_t is not None and cancel_t <= s5.t[r]:
            continue
        p = bisect_right(ctx.sh5_piv, r - 1)                     # first 5m swing high with pivot >= retest
        if p >= len(ctx.sh5):
            continue
        pi5, pp, _ = ctx.sh5[p]
        trig = next((x for x in range(pi5 + 3, e) if s5.c[x] > pp), None)
        if trig is None or (cancel_t is not None and cancel_t <= s5.t[trig]) or trig in seen:
            continue
        seen.add(trig)
        low = min(s5.l[r:trig + 1])
        deep = lvl if low < lvl < s5.c[trig] else None
        sh = s5.c[trig] - CFG["entry"]["shallow_frac"] * (s5.c[trig] - low)
        out.append(_opp(ctx, "A", T15, trig, low, sh, deep, ("15m_close_below", lvl), exp,
                        dict(level=lvl, trigger=pp)))
    return out


# ---------------------------------------------------------------- MODEL B: momentum breakout
def model_b(ctx, rejects):
    s15, s5, s1h, cfg = ctx.s15, ctx.s5, ctx.s1h, CFG["B"]
    out, last = [], -10 ** 9
    for j in range(max(cfg["box"], 20), s15.n):
        if j - last < cfg["cooldown"]:
            continue
        k1 = s1h.idx_closed_by(s15.ts[j])
        if k1 < 20:
            continue
        a1h, a15 = s1h.atr[k1], s15.atr[j - 1]
        bh = max(s15.h[j - cfg["box"]:j]); bl = min(s15.l[j - cfg["box"]:j])
        if bh - bl > cfg["box_max_atr1h"] * a1h or s15.c[j] <= bh:
            continue
        rng, body = s15.h[j] - s15.l[j], s15.c[j] - s15.o[j]
        base = sum(s15.vq[j - 20:j]) / 20
        relvol = s15.vq[j] / base if base else 0
        if rng < cfg["rng_min_atr15"] * a15 or body < cfg["body_min"] * rng or relvol < cfg["relvol_min"]:
            continue
        if s15.c[j] - bh > cfg["ext_max_atr1h"] * a1h:
            rejects["B_extended"] += 1; continue
        if rng > cfg["climax_atr15"] * a15:
            rejects["B_climax"] += 1; continue
        if s15.c[j] - ctx.e20[k1] > cfg["ema_ext_atr1h"] * a1h:
            rejects["B_ema_extended"] += 1; continue
        i_conf = s5.idx_closed_by(s15.t[j])                       # last 5m candle of the breakout 15m candle
        if i_conf < 0 or s5.t[i_conf] != s15.t[j]:
            continue
        last = j
        low = s15.l[j]
        close = s15.c[j]
        deep = bh if low < bh < close else None
        sh = close - CFG["entry"]["shallow_frac"] * (close - low)
        out.append(_opp(ctx, "B", s15.t[j], i_conf, low, sh, deep, ("15m_close_below", bh),
                        s15.t[j] + CFG["entry"]["pending_min"] * 60_000, dict(level=bh, relvol15=round(relvol, 2))))
    return out


# ---------------------------------------------------------------- MODEL C: liquidity sweep reversal
def model_c(ctx, rejects):
    s1h, s15, s5, cfg = ctx.s1h, ctx.s15, ctx.s5, CFG["C"]
    _, sl1h = s1h.swings()
    out, used = [], set()
    for pi, L, kt in sl1h:                                       # sell-side liquidity resting below 1H swing lows
        i_start = s5.idx_open_at_or_after(s1h.t[pi])
        hit = s5.first_low_le(i_start, L - ctx.tick)            # first trade-through of the level
        if hit is None or s5.t[hit] < kt + cfg["liq_min_age_h"] * 3_600_000 - 3_600_000 * 2:
            continue                                              # swept before it was established liquidity
        if s5.ts[hit] < kt:
            continue
        j = s15.idx_closed_by(s5.t[hit] + 899_999)               # 15m candle containing the sweep
        if j < 0 or not (s15.ts[j] <= s5.ts[hit] < s15.t[j]) or s15.c[j] <= L:
            rejects["C_no_close_back"] += 1; continue           # wick below and 15m close back above required
        m0 = s5.idx_open_at_or_after(s15.t[j])
        sweep_low = min(s5.l[s5.idx_open_at_or_after(s15.ts[j]):m0])
        mss = None
        for m in range(m0, min(m0 + cfg["mss_window"], s5.n - 1)):
            if s5.l[m] < sweep_low:
                break                                             # sweep failed (new low) before MSS
            sh, _ = s5.swings_known(s5.t[m - 1])
            if sh and s5.c[m] > sh[-1][1]:
                mss = m; break
        if mss is None:
            rejects["C_no_mss"] += 1; continue
        m = mss
        body, rng = s5.c[m] - s5.o[m], s5.h[m] - s5.l[m]
        if body < cfg["disp_body_atr5"] * s5.atr[m - 1] or body < cfg["disp_body_frac"] * rng:
            rejects["C_no_displacement"] += 1; continue
        if m + 1 >= s5.n or s5.l[m + 1] <= s5.h[m - 1]:
            rejects["C_no_fvg"] += 1; continue
        if s5.l[m + 1] < sweep_low or (m + 1) in used:
            continue
        used.add(m + 1)
        fvg_top, fvg_bot = s5.l[m + 1], s5.h[m - 1]
        ob = next((x for x in range(m - 1, m - 1 - cfg["ob_lookback"], -1) if s5.c[x] < s5.o[x]), None)
        deep = min(fvg_bot, s5.h[ob]) if ob is not None else fvg_bot
        deep = deep if deep > sweep_low + ctx.tick else None
        out.append(_opp(ctx, "C", s15.t[j], m + 1, sweep_low, fvg_top, deep, ("5m_close_below", fvg_bot),
                        s5.t[m + 1] + CFG["entry"]["pending_min"] * 60_000,
                        dict(level=L, fvg=(fvg_bot, fvg_top), ob_high=s5.h[ob] if ob is not None else None)))
    return out


# ---------------------------------------------------------------- BASELINE: naive EMA-trend breakout, 2R ATR target
def baseline(ctx):
    s15, s5, cfg = ctx.s15, ctx.s5, CFG["BASE"]
    out, last = [], -10 ** 9
    for j in range(3, s15.n):
        if j - last < cfg["cooldown"]:
            continue
        k1 = ctx.s1h.idx_closed_by(s15.ts[j])
        if k1 < 50 or not (ctx.e20[k1] > ctx.e50[k1]):
            continue
        if not (s15.c[j] > s15.h[j - 1] and s15.c[j - 1] <= s15.h[j - 2]):
            continue
        i_conf = s5.idx_closed_by(s15.t[j])
        if i_conf < 0 or s5.t[i_conf] != s15.t[j]:
            continue
        last = j
        a15 = s15.atr[j - 1]
        stop = s15.c[j] - cfg["atr_stop"] * a15
        o = _opp(ctx, "BASE", s15.t[j], i_conf, stop + ctx.tick, None, None, None, s15.t[j] + 3_600_000, {})
        o["tp1"] = s15.c[j] + cfg["rr"] * (s15.c[j] - o["stop_struct"]); o["tp2"] = None
        out.append(o)
    return out
