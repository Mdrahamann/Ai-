"""Objective market-regime classification on completed 1H candles (real prices, not mirrored).
Priority: LOW_LIQUIDITY > HIGH_VOLATILITY > BULL_TREND / BEAR_TREND > RANGING."""
from bisect import insort, bisect_left
from .series import ema, adx

RCFG = dict(adx_min=22.0, hv_pct=80.0, window_h=720, min_hist_h=240, liq_abs_usdt=5e6, liq_rel=0.35)


class Regime:
    def __init__(self, s1h):
        self.s = s1h
        c, h, l, n = s1h.c, s1h.h, s1h.l, s1h.n
        e20, e50, ax = ema(c, 20), ema(c, 50), adx(h, l, c, 14)
        win, q = [], []
        self.label = []
        for i in range(n):
            ap = s1h.atr[i] / c[i]
            hv = False
            if len(win) >= RCFG["min_hist_h"]:
                hv = bisect_left(win, ap) / len(win) * 100 >= RCFG["hv_pct"]
            insort(win, ap)
            if len(win) > RCFG["window_h"]:
                old = s1h.atr[i - RCFG["window_h"]] / c[i - RCFG["window_h"]]
                win.pop(bisect_left(win, old))
            q24 = sum(s1h.vq[max(0, i - 23):i + 1])
            hist = [sum(s1h.vq[max(0, k - 23):k + 1]) for k in range(i - 24, max(i - RCFG["window_h"], 23), -24)]
            med = sorted(hist)[len(hist) // 2] if len(hist) >= 10 else None
            if q24 < RCFG["liq_abs_usdt"] or (med and q24 < RCFG["liq_rel"] * med):
                lab = "LOW_LIQUIDITY"
            elif hv:
                lab = "HIGH_VOLATILITY"
            elif ax[i] >= RCFG["adx_min"] and e20[i] > e50[i] and c[i] > e50[i]:
                lab = "BULL_TREND"
            elif ax[i] >= RCFG["adx_min"] and e20[i] < e50[i] and c[i] < e50[i]:
                lab = "BEAR_TREND"
            else:
                lab = "RANGING"
            self.label.append(lab)
        self.e20, self.e50 = e20, e50

    def __call__(self, T):
        i = self.s.idx_closed_by(T)
        return self.label[i] if i >= 0 else "UNKNOWN"

    def btc_up(self, T):
        i = self.s.idx_closed_by(T)
        return None if i < 50 else self.e20[i] > self.e50[i]
