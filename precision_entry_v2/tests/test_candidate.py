import unittest
from candidate.engine import SET, H1, M5, M1, signals, Position, levels, net_risk, pullback_state, fmt, exit_cost, mirror
from pe2.execution import COST

T0 = 1_800_000_000_000 - 1_800_000_000_000 % H1


def h1(highs, closes):
    return [(T0 + i * H1, c, h, min(c, h) - 1, c) for i, (h, c) in enumerate(zip(highs, closes))]


class Channel(unittest.TestCase):
    def test_breakout_candle_excluded_from_channel(self):
        hs = [100.0] * 20 + [110.0]
        rows = h1(hs, [99.0] * 20 + [100.5])                 # closes above prior highs (100) but below its own high
        s = signals(rows)
        self.assertEqual(len(s), 1); self.assertEqual(s[0]["level"], 100.0); self.assertEqual(s[0]["T"], rows[-1][0] + H1)

    def test_no_signal_at_or_below_channel(self):
        self.assertEqual(signals(h1([100.0] * 21, [99.0] * 20 + [100.0])), [])

    def test_gap_in_hours_never_forms_channel(self):
        rows = h1([100.0] * 20 + [110.0], [99.0] * 20 + [101.0])
        rows[5] = (rows[5][0] - H1,) + rows[5][1:]
        rows = rows[:5] + rows[6:]
        self.assertEqual(signals(rows), [])

    def test_short_mirror(self):
        rows = [(T0 + i * H1, 100, 101, 99 if i < 20 else 95, 100 if i < 20 else 96) for i in range(21)]
        s = signals(mirror(rows))
        self.assertEqual(len(s), 1); self.assertEqual(-s[0]["level"], 99)


class Exits(unittest.TestCase):
    def pos(self):
        sl, t1, t2 = levels(100.0, 1.0, 0.01)                 # stop 98, TP1 104, TP2 106
        return Position(100.0, T0, sl, t1, t2, 0.01)

    def test_levels_from_actual_fill(self):
        self.assertEqual(levels(100.0, 1.0, 0.01), (98.0, 104.0, 106.0))

    def test_full_stop_is_minus_one_r(self):
        p = self.pos(); p.bar(T0, M5, 100, 100.5, 97.9, 98, None)
        self.assertTrue(p.done); self.assertAlmostEqual(p.r(), -1.0)

    def test_weighted_targets(self):
        p = self.pos(); p.bar(T0, M5, 100, 104.2, 99.5, 104, None); p.bar(T0 + M5, M5, 104, 106.5, 103, 106, None)
        e = 0.5 * (4 - exit_cost("TP1", 104, .01)) + 0.5 * (6 - exit_cost("TP2", 106, .01)) - COST["taker"] * 100
        self.assertAlmostEqual(p.r(), e / net_risk(100, 98, .01))

    def test_tp1_then_stop_on_remainder(self):
        p = self.pos(); p.bar(T0, M5, 100, 104.2, 99.5, 104, None); p.bar(T0 + M5, M5, 103, 103.5, 97.5, 98, None)
        self.assertEqual([e[2] for e in p.exits], ["TP1", "SL"])
        self.assertLess(p.r(), 1.0); self.assertGreater(p.r(), 0.0)

    def test_same_candle_unresolved_is_ambiguous(self):
        p = self.pos(); p.bar(T0, M1, 100, 104.5, 97.5, 100, refine=lambda ts, d: None)
        self.assertIsNotNone(p.amb); self.assertLess(p.r(p.amb[0]), p.r(p.amb[1]))

    def test_same_candle_resolved_by_finer_data(self):
        p = self.pos()
        fine = [(T0, 100, 100.2, 97.9, 98, M1), (T0 + M1, 98, 104.5, 98, 104, M1)]
        p.bar(T0, M5, 100, 104.5, 97.9, 104, refine=lambda ts, d: fine if d == M5 else None)
        self.assertIsNone(p.amb); self.assertEqual({e[2] for e in p.exits}, {"SL"}); self.assertAlmostEqual(p.r(), -1.0)

    def test_time_exit_closes_remainder(self):
        p = self.pos(); p.bar(T0, M5, 100, 104.1, 99, 104, None); p.time_exit(103.0, T0 + 24 * H1)
        self.assertTrue(p.done); self.assertEqual([e[2] for e in p.exits], ["TP1", "TIME"])

    def test_gap_through_stop_fills_at_open(self):
        p = self.pos(); p.bar(T0, M5, 97.0, 97.5, 96.5, 97, None)
        self.assertEqual(p.exits[0][1], 97.0); self.assertLess(p.r(), -1.0)

    def test_state_round_trip(self):
        p = self.pos(); p.bar(T0, M5, 100, 104.2, 99.5, 104, None)
        q = Position(100.0, T0, p.sl, p.tp1, p.tp2, 0.01, state=p.state())
        self.assertAlmostEqual(q.remaining(), 0.5)


class Pullback(unittest.TestCase):
    def bars(self, rows):
        return [(T0 + i * M5,) + r for i, r in enumerate(rows)]

    def test_retest_swing_confirm(self):
        sig = dict(T=T0 + 2 * M5, level=100.0)
        c5 = self.bars([(99, 99, 98, 99), (99, 99.5, 98, 99), (101, 101.5, 99.9, 101), (101, 102.0, 100.5, 101.5),
                        (101.5, 101.8, 100.6, 101), (101, 101.2, 100.4, 100.8), (100.8, 101.0, 100.3, 100.9), (101, 102.5, 100.9, 102.3)])
        st = pullback_state(sig, c5)
        self.assertEqual(st["state"], "CONFIRMED"); self.assertEqual(st["trigger"], 102.0)

    def test_15m_close_below_level_cancels(self):
        sig = dict(T=T0, level=100.0)
        c5 = self.bars([(101, 101, 99.9, 100.5), (100.5, 100.6, 99.5, 99.8), (99.8, 99.9, 99.0, 99.5)])
        self.assertEqual(pullback_state(sig, c5)["state"], "CANCELLED")


class Format(unittest.TestCase):
    def test_exchange_decimals(self):
        self.assertEqual(fmt(97512.34, 0.1), "97512.3"); self.assertEqual(fmt(1.60003e-5, 1e-8), "0.00001600")


if __name__ == "__main__":
    unittest.main()


# ------------------------------------------------------------------ live candidate (mocked OKX)
import json as _json, os as _os, tempfile as _tf
from unittest import mock as _mock
from pe2 import okx as _okx
from candidate.live import Candidate


def _bot(alert="M"):
    cfg = dict(insts=["BTC-USDT-SWAP"], alert_method=alert, wait_alerts=True, paper_risk_usdt=25,
               db_path=_os.path.join(_tf.mkdtemp(), "c.sqlite"))
    b = Candidate(cfg, dry=True)
    b.sent = []
    b.note.send = lambda t: b.sent.append(t)
    b.instr = {"BTC-USDT-SWAP": dict(tick=0.1, lot=0.01, ctVal=0.01)}
    return b


class Live(unittest.TestCase):
    def sig(self):
        return dict(T=T0, level=97000.0, atr=400.0, close=97100.0)

    def test_entry_card_has_exactly_six_lines_and_valid_decimals(self):
        b = _bot(); b.now = lambda: T0 + 12_000
        with _mock.patch.object(_okx, "ticker", return_value=dict(bid=97100.0, ask=97100.1, last=97100.0, ts=T0 + 10_000)):
            b.enter("M", "BTC-USDT-SWAP", "LONG", self.sig(), T0, 0.1, T0 + 12_000)
        self.assertEqual(len(b.sent), 1)
        lines = b.sent[0].split("\n")
        self.assertEqual(len(lines), 6)
        self.assertTrue(lines[0].startswith("BTC | OKX | LONG | PAPER ENTRY NOW |"))
        self.assertIn("SL 96319.5 | TP1 98719.5 | TP2 99519.5", lines[2])   # fill 97119.52 (ask + 0.02% slip) - 2 ATR, floored to tick

    def test_stale_quote_suppresses_card(self):
        b = _bot(); b.now = lambda: T0 + 60_000
        with _mock.patch.object(_okx, "ticker", return_value=dict(bid=1, ask=1.1, last=1, ts=T0)):
            b.enter("M", "BTC-USDT-SWAP", "LONG", self.sig(), T0, 0.1, T0 + 60_000)
        self.assertEqual(b.sent, [])
        self.assertEqual(b.db.execute("SELECT status FROM positions").fetchone()[0], "QUOTE_UNVERIFIED")

    def test_silent_method_never_alerts(self):
        b = _bot("M"); b.now = lambda: T0 + 12_000
        with _mock.patch.object(_okx, "ticker", return_value=dict(bid=97100.0, ask=97100.1, last=97100.0, ts=T0 + 10_000)):
            b.enter("P", "BTC-USDT-SWAP", "LONG", self.sig(), T0, 0.1, T0 + 12_000)
        self.assertEqual(b.sent, [])

    def test_tracking_ignores_prices_before_the_fill(self):
        b = _bot(); b.now = lambda: T0 + 12_000
        with _mock.patch.object(_okx, "ticker", return_value=dict(bid=97100.0, ask=97100.1, last=97100.0, ts=T0 + 10_000)):
            b.enter("M", "BTC-USDT-SWAP", "LONG", self.sig(), T0, 0.1, T0 + 12_000)
        b.now = lambda: T0 + 5 * M1
        c1 = [(T0, 97100.0, 97150.0, 96000.0, 97120.0)]             # minute containing the fill dipped below the stop BEFORE the fill
        prints = [(T0 + 20_000, 97130.0, 1, "buy")]
        with _mock.patch.object(b, "candles_since", return_value=c1), _mock.patch.object(_okx, "trades_between", return_value=prints):
            b.track()
        self.assertEqual(b.db.execute("SELECT status FROM positions").fetchone()[0], "OPEN")

    def test_targets_then_time_exit_closes_with_weighted_r(self):
        b = _bot(); b.now = lambda: T0 + 12_000
        with _mock.patch.object(_okx, "ticker", return_value=dict(bid=97100.0, ask=97100.1, last=97100.0, ts=T0 + 10_000)):
            b.enter("M", "BTC-USDT-SWAP", "LONG", self.sig(), T0, 0.1, T0 + 12_000)
        sl, tp1 = b.db.execute("SELECT sl, tp1 FROM positions").fetchone()
        c1 = [(T0 + M1, 97120.0, tp1 + 5, 97100.0, tp1)] + [(T0 + k * M1, tp1, tp1 + 1, tp1 - 1, tp1) for k in range(2, 24 * 60 + 2)]
        b.now = lambda: T0 + 25 * H1
        with _mock.patch.object(b, "candles_since", return_value=c1), _mock.patch.object(_okx, "funding_history", return_value=[]):
            b.track()
        st, r = b.db.execute("SELECT status, r FROM positions").fetchone()
        self.assertEqual(st, "CLOSED"); self.assertTrue(1.5 < r < 2.0)
