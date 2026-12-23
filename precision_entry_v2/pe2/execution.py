"""Paper-execution simulator for one opportunity and one entry method.

Entry methods (identical opportunity, compared independently):
  A  market: first executable price after the confirming close = open of the next candle,
     worsened by half the spread and slippage. No historical quotes exist, so this is a proxy.
  B  shallow pullback limit: confirm close - 38.2% of (close - structural low).
  C  deep structural retest limit: the model's structural level (breakout level / box top / FVG-OB).
A limit fills only if price TRADES THROUGH it by at least one tick (touch alone = not filled).
Same-candle conflicts are re-sequenced on 1m candles; if still unresolved the result is UNKNOWN.
All prices here are in 'long space' (shorts are mirrored), costs use absolute prices."""

COST = dict(taker=0.0005, maker=0.0002, slip=0.0002, spread_min_pct=0.0001, funding_assumed=0.0001, max_hold_h=24)
FUND_MS = 8 * 3_600_000


def half_spread(px, tick):
    return max(tick, COST["spread_min_pct"] * abs(px)) / 2


def entry_cost(method, px, tick):
    if method == "A":
        return COST["taker"] * abs(px) + COST["slip"] * abs(px) + half_spread(px, tick)
    return COST["maker"] * abs(px)


def stop_cost(px, tick):
    return COST["taker"] * abs(px) + COST["slip"] * abs(px) + half_spread(px, tick)


def net_rr(method, e, sl, tp, tick, funding=None):
    f = abs(e) * (COST["funding_assumed"] if funding is None else max(funding, 0.0))   # one expected interval
    reward = (tp - e) - entry_cost(method, e, tick) - COST["maker"] * abs(tp) - f
    risk = (e - sl) + entry_cost(method, e, tick) + stop_cost(sl, tick) + f
    return reward / risk if risk > 0 else -1.0


def worst_fill(method, sl, tp, tick, min_rr=2.0):
    """Highest (long-space) entry still giving net R:R >= min_rr, on the tick grid. None if impossible."""
    lo, hi = sl + tick, tp - tick
    if lo >= hi or net_rr(method, lo, sl, tp, tick) < min_rr:
        return None
    for _ in range(60):
        mid = (lo + hi) / 2
        if net_rr(method, mid, sl, tp, tick) >= min_rr:
            lo = mid
        else:
            hi = mid
    return floor_tick(lo, tick)


def floor_tick(px, tick):
    """Round down to the tick grid (in long space = the conservative side for a buy limit)."""
    import math
    d = max(0, -int(math.floor(math.log10(tick))) + 2)
    return round(math.floor(px / tick + 1e-9) * tick, d)


class Refiner:
    """Resolves the order of events inside one 5m candle using 1m candles (callable returns rows in long space)."""
    def __init__(self, fetch_1m):
        self.fetch = fetch_1m
        self.calls = 0

    def order(self, ts5, checks):
        """checks: list of (name, fn(h,l)->bool). Returns the first name to occur, or 'UNKNOWN'."""
        rows = self.fetch(ts5)
        self.calls += 1
        if not rows or len(rows) < 5:
            return "UNKNOWN"
        for h, l in rows:
            hit = [n for n, f in checks if f(h, l)]
            if len(hit) == 1:
                return hit[0]
            if len(hit) > 1:
                return "UNKNOWN"
        return "UNKNOWN"


def simulate(opp, method, stop_kind, ctx, refiner, funding_lookup, gate=True, min_rr=2.0, delay_ms=0, fetch_1m=None, fixed=True):
    """fixed=False reproduces the ORIGINAL (pre-audit) accounting for comparison."""
    s5, tick = ctx.s5, ctx.tick
    sl = opp["stop_struct"] if stop_kind == "struct" else opp["stop_va"] if fixed else opp.get("stop_va_raw", opp["stop_va"])
    tp = opp["tp1"]
    res = dict(method=method, stop_kind=stop_kind)
    if tp is None:
        return dict(res, status="NO_TARGET")
    if method == "A":
        plan = opp["close"]
    elif method == "B":
        plan = opp["shallow"]
    else:
        plan = opp["deep"]
    if plan is None or plan <= sl + tick or plan >= tp:
        return dict(res, status="NA")
    if method != "A":
        plan = floor_tick(plan, tick)
    rr_plan = net_rr(method, plan, sl, tp, tick)
    res.update(plan=plan, sl=sl, tp=tp, rr_plan=rr_plan, risk_px=plan - sl)
    if gate and rr_plan < min_rr:
        return dict(res, status="RR_REJECT")
    worst = worst_fill(method, sl, tp, tick, min_rr) if gate else None
    i0 = opp["i_conf"] + 1
    if i0 >= s5.n:
        return dict(res, status="UNKNOWN", why="no data after confirmation")
    res["dist_pct"] = abs(plan - opp["close"]) / abs(opp["close"]) * 100
    res["dist_r"] = (opp["close"] - plan) / (plan - sl)

    # ---------------- pending phase
    first_min = None                                               # 1m rows of candle i0 still to check after a delayed entry
    if method == "A" and delay_ms and fetch_1m:
        rows = fetch_1m(s5.ts[i0])                                 # (ts, o, h, l, c) long space, 5 rows
        k = delay_ms // 60_000
        if not rows or len(rows) < 5:
            return dict(res, status="UNKNOWN", why="no 1m data for delayed entry")
        raw = rows[k][1]
        fill_i, fill_px = i0, raw + half_spread(raw, tick) + COST["slip"] * abs(raw)
        first_min = rows[k:]
        if fill_px <= sl:
            return dict(res, status="INVALIDATED", why="price through stop at alert time")
        if gate and (worst is None or raw > worst):
            return dict(res, status="MISSED", why="price beyond worst acceptable fill at alert time (no chase)")
        if fill_px >= tp:
            return dict(res, status="MISSED", why="TP before entry")
    elif method == "A":
        fill_i = i0
        fill_px = s5.o[i0] + half_spread(s5.o[i0], tick) + COST["slip"] * abs(s5.o[i0])
        if fill_px <= sl:
            return dict(res, status="INVALIDATED", why="opened through stop")
        if gate and (worst is None or s5.o[i0] > worst):         # worst already includes spread+slippage costs
            return dict(res, status="MISSED", why="price beyond worst acceptable fill (no chase)", fill_try=fill_px)
        if fill_px >= tp:
            return dict(res, status="MISSED", why="TP before entry")
    else:
        exp_i = s5.idx_closed_by(min(opp["expiry"], opp["confirm_ts"] + 60 * 60_000)) + 1
        f = s5.first_low_le(i0, plan - tick, exp_i)                # trade-through fill
        touch = s5.first_low_le(i0, plan, exp_i)
        g = s5.first_high_ge(i0, tp, exp_i)                        # TP before entry?
        c_t = cancel_time(opp, ctx, i0, exp_i)
        res["touch_no_fill"] = touch is not None and f is None
        cand = [x for x in (f, g) if x is not None]
        first = min(cand) if cand else None
        if c_t is not None and (first is None or s5.t[first] > c_t):
            return dict(res, status="INVALIDATED", why=f"{opp['cancel'][0]} before entry")
        if f is None and g is None:
            return dict(res, status="EXPIRED")
        if f is None or (g is not None and g < f):
            return dict(res, status="MISSED", why="TP before entry")
        if g == f:
            who = refiner.order(s5.ts[f], [("TP", lambda h, l: h >= tp), ("FILL", lambda h, l: l <= plan - tick)])
            if who == "TP":
                return dict(res, status="MISSED", why="TP before entry (1m)")
            if who == "UNKNOWN":
                return dict(res, status="UNKNOWN", why="TP and fill in same 1m candle")
        fill_i, fill_px = f, plan
        if s5.o[f] < plan - tick:                                  # gapped through the limit: filled at the open
            fill_px = s5.o[f]
    res["delay_min"] = (s5.ts[fill_i] - opp["confirm_ts"]) / 60_000
    res["fill_px"] = fill_px

    # ---------------- position phase
    end_i = min(s5.n, fill_i + COST["max_hold_h"] * 12)
    outcome, exit_i, early = None, None, None
    if first_min is not None:                                     # remaining minutes of the entry candle, in order
        for ts, o_, h_, l_, c_ in first_min:
            x, y = l_ <= sl, h_ >= tp
            if x and y:
                early = "UNKNOWN"; break
            if x or y:
                early = "SL" if x else "TP"; break
        scan_from = fill_i + 1
    else:
        scan_from = fill_i
    a = s5.first_low_le(scan_from, sl, end_i)
    b = s5.first_high_ge(scan_from, tp, end_i)
    if early:
        outcome, exit_i = early, fill_i
    elif a is None and b is None:
        outcome, exit_i = "TIME", end_i - 1
    elif b is None or (a is not None and a < b):
        outcome, exit_i = "SL", a
    elif a is None or b < a:
        outcome, exit_i = "TP", b
    else:                                                          # SL and TP in the same 5m candle
        who = refiner.order(s5.ts[a], [("SL", lambda h, l: l <= sl), ("TP", lambda h, l: h >= tp)])
        outcome, exit_i = (who, a) if who != "UNKNOWN" else ("UNKNOWN", a)
    if first_min is not None:
        lo = min([r[3] for r in first_min] + list(s5.l[fill_i + 1:exit_i + 1]))
        hi = max([r[2] for r in first_min] + list(s5.h[fill_i + 1:exit_i + 1]))
    else:
        lo = min(s5.l[fill_i:exit_i + 1]); hi = max(s5.h[fill_i:exit_i + 1])
    R = res["risk_px"]
    res["mae_r"] = (fill_px - lo) / R
    res["mfe_r"] = (hi - fill_px) / R
    if outcome == "UNKNOWN":
        return dict(res, status="UNKNOWN", why="SL and TP in same 1m candle", filled=True)
    exit_px = {"SL": sl, "TP": tp, "TIME": s5.c[exit_i]}[outcome]
    if outcome == "SL" and exit_i != fill_i and s5.o[exit_i] < sl:
        exit_px = s5.o[exit_i]                                     # gap through stop: worse fill
    costs = entry_cost(method, fill_px, tick) - (half_spread(fill_px, tick) + COST["slip"] * abs(fill_px) if method == "A" else 0)
    costs += COST["maker"] * abs(exit_px) if outcome == "TP" else stop_cost(exit_px, tick)
    t_in, t_out = s5.ts[fill_i], s5.t[exit_i]
    if first_min is not None and exit_i == fill_i:
        t_out = s5.t[fill_i]
    costs += funding_cost(opp, ctx, fill_px, t_in, t_out, funding_lookup, fixed)
    pnl = (exit_px - fill_px) - costs
    if fixed:   # AUDIT FIX: one R denominator everywhere = actual fill to stop + entry and stop-exit costs
        ec = entry_cost(method, fill_px, tick) - (half_spread(fill_px, tick) + COST["slip"] * abs(fill_px) if method == "A" else 0)
        risk_net = (fill_px - sl) + ec + stop_cost(sl, tick)
    else:
        risk_net = (plan - sl) + entry_cost(method, plan, tick) + stop_cost(sl, tick)
    res.update(status={"TP": "TP HIT", "SL": "SL HIT", "TIME": "TIME EXIT"}[outcome], filled=True,
               r=pnl / risk_net, hold_min=(t_out - t_in) / 60_000, exit_ts=t_out)
    return res


def cancel_time(opp, ctx, i0, exp_i):
    """Close time of the first candle that invalidates the setup before entry, else None."""
    if not opp.get("cancel"):
        return None
    kind, lvl = opp["cancel"]
    s5 = ctx.s5
    if exp_i <= i0:
        return None
    if kind == "5m_close_below":
        for x in range(i0, exp_i):
            if s5.c[x] < lvl:
                return s5.t[x]
        return None
    s15 = ctx.s15
    j = s15.idx_closed_by(s5.t[i0])
    end_t = s5.t[exp_i - 1]
    for x in range(max(j + 1, 0), s15.n):
        if s15.t[x] > end_t:
            break
        if s15.c[x] < lvl and s15.t[x] > s5.t[i0 - 1]:
            return s15.t[x]
    return None


def funding_cost(opp, ctx, px, t_in, t_out, lookup, fixed=True):
    """Funding paid (positive) or received (negative) in price units for 1 unit, long space."""
    cost, t = 0.0, (t_in // FUND_MS + 1) * FUND_MS
    while t <= t_out:
        rate = lookup(opp["inst"], t, t_in if fixed else None)   # AUDIT FIX: only settlements after entry
        if rate is None:
            cost += COST["funding_assumed"] * abs(px)              # unknown history: conservative charge
        else:
            cost += rate * abs(px) * (1 if opp["side"] == "LONG" else -1)
        t += FUND_MS
    return cost
