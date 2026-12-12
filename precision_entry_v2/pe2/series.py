"""Candle series with indicators, swings and O(log n) first-touch queries.
A Series can be 'mirrored' (prices negated) so every model is written once, long-only,
and shorts are evaluated by running the same code on mirrored prices."""
from array import array
from bisect import bisect_right

MS = {"5m": 300_000, "15m": 900_000, "1h": 3_600_000}


def aggregate(c5, bar):
    """Exact UTC-aligned aggregation of 5m rows (ts,o,h,l,c,vb,vq); incomplete groups are dropped."""
    n = MS[bar] // MS["5m"]
    out, grp = [], []
    for r in c5:
        start = r[0] - r[0] % MS[bar]
        if grp and grp[0][0] - grp[0][0] % MS[bar] != start:
            if len(grp) == n:
                out.append(_merge(grp))
            grp = []
        grp.append(r)
    if len(grp) == n:
        out.append(_merge(grp))
    return out


def _merge(g):
    return (g[0][0] - g[0][0] % (g[-1][0] - g[0][0] + 300_000), g[0][1], max(x[2] for x in g), min(x[3] for x in g),
            g[-1][4], sum(x[5] for x in g), sum(x[6] for x in g))


class Series:
    def __init__(self, rows, bar, mirror=False):
        self.bar, self.ms, self.mirror = bar, MS[bar], mirror
        s = -1.0 if mirror else 1.0
        self.ts = array("q", (r[0] for r in rows))
        self.t = array("q", (r[0] + MS[bar] for r in rows))            # close time = when the candle is known
        self.o = array("d", (s * r[1] for r in rows))
        self.c = array("d", (s * r[4] for r in rows))
        if mirror:
            self.h = array("d", (-r[3] for r in rows)); self.l = array("d", (-r[2] for r in rows))
        else:
            self.h = array("d", (r[2] for r in rows)); self.l = array("d", (r[3] for r in rows))
        self.vq = array("d", (r[6] for r in rows))
        self.n = len(rows)
        self.atr = atr(self.h, self.l, self.c, 14)
        self._tables = None

    # ---- time helpers -------------------------------------------------------------------
    def idx_closed_by(self, T):
        """Index of the last candle whose close time <= T (-1 if none)."""
        return bisect_right(self.t, T) - 1

    def idx_open_at_or_after(self, T):
        return bisect_right(self.ts, T - 1)

    # ---- swings -----------------------------------------------------------------------------
    def swings(self):
        """Swing highs/lows (2 candles each side). Returns lists of (pivot_idx, price, known_at_ms)."""
        if hasattr(self, "_sw"):
            return self._sw
        h, l, t = self.h, self.l, self.t
        sh, sl = [], []
        for i in range(2, self.n - 2):
            if h[i] > h[i - 1] and h[i] > h[i - 2] and h[i] > h[i + 1] and h[i] > h[i + 2]:
                sh.append((i, h[i], t[i + 2]))
            if l[i] < l[i - 1] and l[i] < l[i - 2] and l[i] < l[i + 1] and l[i] < l[i + 2]:
                sl.append((i, l[i], t[i + 2]))
        self._sw = (sh, sl)
        self._sh_known = array("q", (x[2] for x in sh))
        self._sl_known = array("q", (x[2] for x in sl))
        return self._sw

    def swings_known(self, T):
        """(highs, lows) prefixes confirmed by time T."""
        sh, sl = self.swings()
        return sh[:bisect_right(self._sh_known, T)], sl[:bisect_right(self._sl_known, T)]

    # ---- first-touch queries (sparse tables) ---------------------------------------------
    def _build(self):
        mx, mn = [array("d", self.h)], [array("d", self.l)]
        k = 1
        while (1 << k) <= self.n:
            pm, pn, half = mx[-1], mn[-1], 1 << (k - 1)
            m = self.n - (1 << k) + 1
            mx.append(array("d", (max(pm[i], pm[i + half]) for i in range(m))))
            mn.append(array("d", (min(pn[i], pn[i + half]) for i in range(m))))
            k += 1
        self._tables = (mx, mn)

    def first_high_ge(self, s, p, e=None):
        """First index i in [s, e) with high[i] >= p, else None."""
        if self._tables is None:
            self._build()
        mx = self._tables[0]
        e = self.n if e is None else min(e, self.n)
        i = s
        for k in range(len(mx) - 1, -1, -1):
            if i + (1 << k) <= e and mx[k][i] < p:
                i += 1 << k
        return i if i < e else None

    def first_low_le(self, s, p, e=None):
        if self._tables is None:
            self._build()
        mn = self._tables[1]
        e = self.n if e is None else min(e, self.n)
        i = s
        for k in range(len(mn) - 1, -1, -1):
            if i + (1 << k) <= e and mn[k][i] > p:
                i += 1 << k
        return i if i < e else None


def atr(h, l, c, n):
    out = array("d", [0.0] * len(h))
    a = None
    for i in range(len(h)):
        tr = h[i] - l[i] if i == 0 else max(h[i] - l[i], abs(h[i] - c[i - 1]), abs(l[i] - c[i - 1]))
        a = tr if a is None else (a * (n - 1) + tr) / n if i >= n else (a * i + tr) / (i + 1)
        out[i] = a
    return out


def ema(x, n):
    out, k, e = array("d", [0.0] * len(x)), 2 / (n + 1), None
    for i, v in enumerate(x):
        e = v if e is None else e + k * (v - e)
        out[i] = e
    return out


def adx(h, l, c, n=14):
    """Wilder ADX (direction-agnostic: identical on mirrored data)."""
    L = len(h)
    out = array("d", [0.0] * L)
    tr_s = pdm_s = ndm_s = adx_v = 0.0
    dxs = []
    for i in range(1, L):
        up, dn = h[i] - h[i - 1], l[i - 1] - l[i]
        pdm = up if up > dn and up > 0 else 0.0
        ndm = dn if dn > up and dn > 0 else 0.0
        tr = max(h[i] - l[i], abs(h[i] - c[i - 1]), abs(l[i] - c[i - 1]))
        if i <= n:
            tr_s += tr; pdm_s += pdm; ndm_s += ndm
        else:
            tr_s += tr - tr_s / n; pdm_s += pdm - pdm_s / n; ndm_s += ndm - ndm_s / n
        if i >= n and tr_s > 0:
            pdi, ndi = 100 * pdm_s / tr_s, 100 * ndm_s / tr_s
            dx = 100 * abs(pdi - ndi) / (pdi + ndi) if pdi + ndi > 0 else 0.0
            dxs.append(dx)
            if len(dxs) == n:
                adx_v = sum(dxs) / n
            elif len(dxs) > n:
                adx_v = (adx_v * (n - 1) + dx) / n
            out[i] = adx_v
    return out
