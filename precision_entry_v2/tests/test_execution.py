"""Lifecycle rules on hand-built candles. Run: python3 -m unittest discover tests"""
import unittest
from pe2.series import Series
from pe2.execution import simulate, Refiner

T0 = 1_700_000_000_000 - 1_700_000_000_000 % 900_000


class Ctx:
    def __init__(self, rows):
        self.s5 = Series([(T0 + i * 300_000, o, h, l, c, 1, 1) for i, (o, h, l, c) in enumerate(rows)], "5m")
        self.s15 = Series([], "15m")
        self.tick = 0.1


def opp(**k):
    o = dict(inst="X", side="LONG", i_conf=0, close=100.0, stop_struct=98.0, stop_va=97.5, tp1=104.0, tp2=None,
             shallow=99.2, deep=98.6, cancel=None, expiry=T0 + 10 ** 9, confirm_ts=T0 + 300_000)
    o.update(k)
    return o


def run(rows, method, refine_rows=None, **k):
    ctx = Ctx(rows)
    ref = Refiner(lambda ts: refine_rows)
    return simulate(opp(**k), method, "struct", ctx, ref, lambda i, t: 0.0, gate=False)


FLAT = (100, 100.2, 99.9, 100)


class T(unittest.TestCase):
    def test_tp_before_limit_fill_is_missed(self):
        r = run([FLAT, (100, 104.5, 99.9, 104), (104, 104, 99.0, 99.1)], "B")
        self.assertEqual(r["status"], "MISSED")

    def test_touch_without_trade_through_is_not_a_fill(self):
        r = run([FLAT, (100, 100.1, 99.2, 99.9), FLAT], "B")         # low == limit exactly
        self.assertEqual(r["status"], "EXPIRED")
        self.assertTrue(r["touch_no_fill"])

    def test_trade_through_fills_then_tp(self):
        r = run([FLAT, (100, 100.1, 99.0, 99.5), (99.5, 104.2, 99.4, 104)], "B")
        self.assertEqual(r["status"], "TP HIT"); self.assertAlmostEqual(r["fill_px"], 99.2)
        self.assertGreater(r["r"], 0)

    def test_limit_fill_then_stop_same_candle_is_loss(self):
        r = run([FLAT, (100, 100.1, 97.0, 97.5)], "B")
        self.assertEqual(r["status"], "SL HIT"); self.assertAlmostEqual(r["r"], -1.0)

    def test_tp_and_fill_same_candle_uses_1m_then_unknown(self):
        rows = [FLAT, (100, 104.5, 99.0, 100)]
        self.assertEqual(run(rows, "B", refine_rows=[(104.5, 100), (100.2, 99.0)] + [(100, 100)] * 3)["status"], "MISSED")
        self.assertEqual(run(rows, "B", refine_rows=[(104.5, 99.0)] + [(100, 100)] * 4)["status"], "UNKNOWN")
        self.assertEqual(run(rows, "B", refine_rows=None)["status"], "UNKNOWN")

    def test_sl_tp_same_candle_after_market_fill(self):
        rows = [FLAT, (100, 104.5, 97.5, 100)]
        self.assertEqual(run(rows, "A", refine_rows=[(100, 97.5)] + [(104.5, 100)] * 4)["status"], "SL HIT")
        self.assertEqual(run(rows, "A", refine_rows=[(104.5, 97.5)] * 5)["status"], "UNKNOWN")

    def test_invalidation_before_entry(self):
        r = run([FLAT, (100, 100.1, 99.6, 99.7), FLAT], "B", cancel=("5m_close_below", 99.8))
        self.assertEqual(r["status"], "INVALIDATED")

    def test_gap_through_limit_fills_at_open(self):
        r = run([FLAT, (98.9, 99.0, 98.5, 98.8), (98.8, 104.5, 98.7, 104)], "B")
        self.assertEqual(r["status"], "TP HIT"); self.assertAlmostEqual(r["fill_px"], 98.9)

    def test_market_entry_uses_next_open_plus_costs(self):
        r = run([FLAT, (100.5, 104.5, 100.4, 104)], "A")
        self.assertGreater(r["fill_px"], 100.5); self.assertEqual(r["status"], "TP HIT")


if __name__ == "__main__":
    unittest.main()
