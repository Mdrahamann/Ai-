"""Regression tests for defects demonstrated in the Dec 2026 audit (see reports/AUDIT.md). Run: python3 -m unittest discover tests"""
import json, os, tempfile, unittest
from unittest import mock
from pe2 import live, okx
from pe2.series import Series
from pe2.execution import simulate, Refiner, COST, half_spread
from pe2.live import Bot, trade_r

T0 = 1_800_000_000_000 - 1_800_000_000_000 % 900_000


def make_bot():
    cfg = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "config.example.json")))
    cfg["db_path"] = os.path.join(tempfile.mkdtemp(), "bot.sqlite")
    cfg["websocket"] = False
    b = Bot(cfg, dry=True)
    b.note.send = lambda *a, **k: None
    b.now_ms = lambda: T0 + 10 ** 9
    return b


def insert(b, **k):
    row = dict(id="X", created_ts=T0, model="B", method="A", inst="FOO-USDT-SWAP", side="LONG", status="PAPER FILLED",
               confirm_ts=T0, expiry_ts=T0 + 300_000, plan=100.0, worst=101.0, sl=98.0, tp1=104.0, tp2=None, rr=2.0,
               cancel_kind=None, cancel_level=None, tick=0.1, fill_px=100.0, fill_ts=T0 + 30_000, exit_px=None, exit_ts=None,
               r=None, checked_ts=T0 + 30_000, data="{}")
    row.update(k)
    b.db.execute(f"INSERT INTO signals({','.join(row)}) VALUES({','.join('?' * len(row))})", list(row.values())); b.db.commit()


class Universe(unittest.TestCase):
    def test_non_crypto_excluded_by_metadata(self):
        b = make_bot()
        ins = {"BTC-USDT-SWAP": dict(tick=0.1, category="crypto"), "SOXL-USDT-SWAP": dict(tick=0.01, category="stock-linked"),
               "CL-USDT-SWAP": dict(tick=0.01, category="commodity"), "ANTHROPIC-USDT-SWAP": dict(tick=0.01, category="stock-linked")}
        tk = {i: dict(last=1, open24=1, qv24=1e9) for i in ins}
        with mock.patch.object(okx, "instruments", return_value=ins), mock.patch.object(okx, "tickers", return_value=tk):
            b.refresh_universe()
        self.assertEqual(b.universe, ["BTC-USDT-SWAP"])


class Tracking(unittest.TestCase):
    def test_pre_entry_touch_in_entry_minute_is_ignored(self):
        b = make_bot(); insert(b)
        c1 = [(T0, 100, 104.5, 99.9, 100.2)]              # TP touched in the alert minute, but before the 30 s entry
        with mock.patch.object(b, "candles_since", return_value=c1), mock.patch.object(okx, "trades_between", return_value=[(T0 + 40_000, 100.3, 1, "buy")]):
            b.track()
        self.assertEqual(b.db.execute("SELECT status FROM signals").fetchone()[0], "PAPER FILLED")

    def test_same_minute_sl_tp_without_prints_is_unknown(self):
        b = make_bot(); insert(b)
        c1 = [(T0 + 60_000, 100, 104.5, 97.5, 100)]
        with mock.patch.object(b, "candles_since", return_value=c1), mock.patch.object(okx, "trades_between", return_value=[]):
            b.track()
        self.assertEqual(b.db.execute("SELECT status FROM signals").fetchone()[0], "UNKNOWN")

    def test_same_minute_resolved_by_trade_prints(self):
        b = make_bot(); insert(b)
        c1 = [(T0 + 60_000, 100, 104.5, 97.5, 100)]
        prints = [(T0 + 61_000, 99.0, 1, "sell"), (T0 + 62_000, 97.9, 1, "sell"), (T0 + 70_000, 104.2, 1, "buy")]
        with mock.patch.object(b, "candles_since", return_value=c1), mock.patch.object(okx, "trades_between", return_value=prints), \
                mock.patch.object(okx, "funding_between", return_value=0.0):
            b.track()
        st, r = b.db.execute("SELECT status, r FROM signals").fetchone()
        self.assertEqual(st, "SL HIT"); self.assertAlmostEqual(r, -1.0)

    def test_original_rows_start_from_fill_not_confirmation(self):
        b = make_bot(); insert(b, checked_ts=T0)          # row written by the original code
        seen = {}
        with mock.patch.object(b, "candles_since", side_effect=lambda inst, s: seen.setdefault("s", s) and []):
            b.track()
        self.assertEqual(seen["s"], T0 + 30_000)

    def test_gap_after_sleep_uses_history(self):
        b = make_bot()
        with mock.patch.object(okx, "history_candles", return_value=[(T0, 1, 1, 1, 1, 0, 0, 1)]) as h, \
                mock.patch.object(okx, "recent_candles") as r:
            b.candles_since("FOO-USDT-SWAP", b.now_ms() - 5 * 3_600_000)
        h.assert_called_once(); r.assert_not_called()

    def test_time_exit_after_24h(self):
        b = make_bot(); insert(b)
        c1 = [(T0 + 30_000 + 24 * 3_600_000, 100, 100.5, 99.5, 100.1)]
        with mock.patch.object(b, "candles_since", return_value=c1), mock.patch.object(okx, "funding_between", return_value=0.0):
            b.track()
        self.assertEqual(b.db.execute("SELECT status FROM signals").fetchone()[0], "TIME EXIT")

    def test_watch_never_becomes_a_trade(self):
        b = make_bot(); insert(b, id="WATCH|X", status="WATCH", method="-", fill_px=None, fill_ts=None, expiry_ts=T0)
        b.track()
        st, f = b.db.execute("SELECT status, fill_px FROM signals").fetchone()
        self.assertEqual((st, f), ("EXPIRED", None))


class Risk(unittest.TestCase):
    def test_pending_entry_cancelled_after_session_stop(self):
        b = make_bot(); insert(b, status="WAITING FOR ENTRY", method="C", fill_px=None, fill_ts=None)
        b.session_halted = lambda: (True, "halted")
        b.track()
        self.assertEqual(b.db.execute("SELECT status FROM signals").fetchone()[0], "EXPIRED")

    def test_drawdown_is_peak_to_trough(self):
        b = make_bot(); t = T0 + 3_600_000
        for r in (2.0, 2.0, -3.0, -1.5):                   # +1.0% then -1.125% from the peak; P&L never below -1%
            b.book_result(r, r <= 0, t)
        self.assertEqual(b.db.execute("SELECT halted FROM session").fetchone()[0], 1)

    def test_one_position_per_contract(self):
        b = make_bot(); insert(b)
        self.assertTrue(b.open_position("FOO-USDT-SWAP"))


class Accounting(unittest.TestCase):
    def test_stop_at_planned_price_is_minus_one_r_whatever_the_fill(self):
        for fill in (99.5, 100.0, 100.4):
            r, _, _ = trade_r("LONG", "A", fill, 98.0, 98.0, "SL HIT", 0.1, funding_rate=0.0)
            self.assertAlmostEqual(r, -1.0)
            r, _, _ = trade_r("SHORT", "A", fill, 102.0, 102.0, "SL HIT", 0.1, funding_rate=0.0)
            self.assertAlmostEqual(r, -1.0)

    def test_market_entry_spread_not_counted_twice(self):
        _, cost, _ = trade_r("LONG", "A", 100.0, 98.0, 104.0, "TP HIT", 0.1, funding_rate=0.0)
        self.assertAlmostEqual(cost, (COST["taker"] + COST["slip"]) * 100 + COST["maker"] * 104)

    def test_funding_sign(self):
        _, _, f_long = trade_r("LONG", "A", 100.0, 98.0, 104.0, "TP HIT", 0.1, funding_rate=0.0001)
        _, _, f_short = trade_r("SHORT", "A", 100.0, 102.0, 96.0, "TP HIT", 0.1, funding_rate=0.0001)
        self.assertGreater(f_long, 0); self.assertLess(f_short, 0)


class Backtest(unittest.TestCase):
    class Ctx:
        def __init__(self, rows):
            self.s5 = Series([(T0 + i * 300_000, o, h, l, c, 1, 1) for i, (o, h, l, c) in enumerate(rows)], "5m")
            self.s15 = Series([], "15m"); self.tick = 0.1

    def opp(self):
        return dict(inst="X", side="LONG", i_conf=0, close=100.0, stop_struct=98.0, stop_va=97.5, tp1=104.0, tp2=None,
                    shallow=99.2, deep=98.6, cancel=None, expiry=T0 + 10 ** 9, confirm_ts=T0 + 300_000)

    def test_delayed_entry_uses_alert_minute_and_ignores_earlier_minute(self):
        ctx = self.Ctx([(100, 100.2, 99.9, 100), (100, 104.5, 99.9, 101), (101, 101.2, 100.5, 101)])
        m1 = [(T0 + 300_000, 100, 104.5, 99.9, 103.0)] + [(T0 + 300_000 + k * 60_000, 103.0, 103.2, 102.8, 103.0) for k in range(1, 5)]
        r = simulate(self.opp(), "A", "struct", ctx, Refiner(lambda t: None), lambda *a: 0.0, gate=False,
                     delay_ms=60_000, fetch_1m=lambda t: m1)
        self.assertAlmostEqual(r["fill_px"], 103.0 + half_spread(103.0, 0.1) + COST["slip"] * 103.0)
        self.assertEqual(r["status"], "TIME EXIT")       # TP was touched only in the minute BEFORE the delayed entry

    def test_funding_only_after_entry(self):
        calls = []
        ctx = self.Ctx([(100, 100.2, 99.9, 100)] + [(100, 100.1, 99.9, 100)] * 200)
        simulate(self.opp(), "A", "struct", ctx, Refiner(lambda t: None), lambda inst, t, t_in=None: calls.append(t_in) or 0.0, gate=False)
        self.assertTrue(calls and all(c is not None for c in calls))


if __name__ == "__main__":
    unittest.main()
