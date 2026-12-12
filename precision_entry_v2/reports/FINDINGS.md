# Findings: does Precision Entry V2 fix the entry-fill and stop-loss problems?

**Test setup.** 30 OKX USDT perpetuals, 11 Dec 2025 → 12 Dec 2026, on 5m candles with 1m sequencing. Results are after fees, spread, slippage and funding.

**Split.** Train is the first 6 months, validation the next 3, and the untouched test the last 3.

**Source.** Full tables are in [BACKTEST_REPORT.md](BACKTEST_REPORT.md). Every number here is copied from it.

## Short answer

- **Entry-fill problems:** fixed by entering at the first executable price after the candle-close confirmation, instead of waiting for a pullback limit.
- **Stop-loss problem:** largely explained. Most structural stops sit inside normal 15m noise.
- **Profitability:** none of the three models made money after costs out of sample. The fixes reduce losses; they do not create an edge.

## 1. "Price reaches TP without filling my entry" and "confirmation too late"

These figures use the same opportunities for every method. They are from report §2.

| Model | Market after confirmation | Shallow pullback limit | Deep structural retest limit |
|---|---|---|---|
| A trend continuation | **99.4%** filled, 0.6% TP-before-entry | 48.6% filled, **33.5%** TP-before-entry, 17.7% expired | 23.1% filled, **38.3%** TP-before-entry, 38.5% expired |
| B momentum breakout | **99.7%** filled, 0.3% | 58.5%, 27.0% | 58.1%, 26.3% |
| C liquidity reversal | **99.9%** filled, 0.1% | 74.6%, 16.6% | 36.9%, 24.7% (+9.8% invalidated) |

- Waiting for a deeper price is the cause of the "TP before entry" problem. Between a quarter and two-fifths of pullback or retest orders miss the move entirely.
- The deeper orders that do fill are worse trades. They fill mostly when the move is failing: **SL hit on 68–90% of deep fills** for Model A, against 41% for market entries.
- Confirmation delay is built into the structure. Model A averages **87 min** from breakout to 5m confirmation, Model C 50 min, Model B 0 min.
  - A "late" Model A entry is late by design. It isn't caused by slow data.

## 2. "Price reaches invalidation before entry"

- With a market entry this is under 1%.
- It only becomes material for deep limit orders, e.g. Model C at 9.8% (a 5m close below the FVG before the fill).

## 3. "Stop loss hits before the expected move"

From report §6b, on all market-entry opportunities:

| Stop distance in ATR(15m) units | Under 1 ATR | 1–2 ATR | 2 ATR or more |
|---|---|---|---|
| Model A, SL hit rate | 58% | 45% | 33% |
| Model B, SL hit rate | 65% | 50% | 40% |
| Model C, SL hit rate | 73% | 53% | 35% |

- Expectancy also improves steadily as stops widen.
- A volatility-adjusted structural stop beats the plain structural stop in **all 9 model × entry combinations** (§6). It is still not enough to turn any combination positive.
- Requiring a minimum stop of 1.0 ATR, chosen on training data, improved Model B on the test period from −0.142 R to −0.092 R per trade.
  - The confidence intervals overlap, so this is **not proven**.
  - It is available as `min_stop_atr15` in the config and is off by default.

## 4. Profitability (net, in R per trade)

| Out-of-sample check | A trend | B momentum | C reversal | Baseline |
|---|---|---|---|---|
| Untouched test, train-selected configuration | −0.41 R (n=164, 95% CI −0.64 to −0.16) | −0.06 R (n=325, CI −0.24 to +0.14) | −0.04 R (n=17, too small) | −0.12 R (n=7,227) |
| Walk-forward, 10 out-of-sample months | 8 trades | never positive in-sample, so no trades | −0.14 R (n=60, CI −0.49 to +0.24) | never positive in-sample, so no trades |

- **Nothing is reliably profitable after costs.** Models B and C are roughly break-even within the uncertainty, and Model A is clearly negative. All three beat the naive baseline only in some views.
- Win rates are 20–31% with average wins of about 2.1–3.5 R. Breaking even needs about 29–33%.
- Model C produces few signals: 2,485 opportunities in 12 months, but only 46 training trades passed the 2:1 gate with the chosen configuration. Its results are statistically weak in either direction.
- **The session stop rule** (3 losses or −1% per UK day) reduced test-period damage a lot: Model B went from −18.2 R to +7.2 R, and the baseline from −847 R to −11 R.
  - It cuts losing clusters. That is risk control, not a source of edge.

## 5. Regime and features

- No regime is consistently profitable. Model B and Model C are least bad in **HIGH_VOLATILITY**, at +0.03 R (n=194) and +0.37 R (n=16 — too small).
- Relative volume, the VWAP side, BTC direction, EMA trend and ATR% each **flip sign between train and test**. None should become a compulsory filter.
- **Not testable over 12 months:** OKX serves only recent history for taker buy/sell volume (CVD), open interest and funding (about 3 months).
  - The live bot now records genuine taker-side volume per minute, so CVD can be tested after a few months of forward paper data.

## Live bot defaults chosen from this evidence

- Market entry at the first executable quote. A limit order waiting for a deeper price is not used.
- Volatility-adjusted structural stops.
- A strict 2:1 net R:R gate on real ask/bid quotes no older than 15 s, with no chasing.
- The session stop rule is on.
- Every alert carries the warning that the backtest was net negative.

## Limitations

- **Survivorship bias:** delisted contracts aren't available from OKX, so the universe is today's survivors.
- **No historical bid/ask:** market entries are modelled as the next candle open plus half the spread plus slippage. Limit fills need a 1-tick trade-through; queue position is unknown.
- **Funding:** an assumed 0.01% per 8 h is charged before the last ~3 months.
- **Unresolved sequences:** these are marked UNKNOWN and excluded from P&L. There were at most 30 per configuration.
- **Thresholds:** they were set once from the written rules and not tuned to the data. The only selections made from data were entry method, stop type and minimum stop distance, all chosen on training data only.
