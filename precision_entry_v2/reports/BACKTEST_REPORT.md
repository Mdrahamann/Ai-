# Precision Entry V2 — backtest report

Generated 12 Dec 2026 23:14 UK by `report.py` from `data/backtest.sqlite`. Every number below is computed from simulated paper trades on OKX USDT-perpetual history; nothing is hand-entered.

- Period: 11 Dec 2025 → 12 Dec 2026 (366 days). Chronological split: train 11 Dec 2025–12 Jun 2026, validation –11 Sep 2026, **untouched test** –12 Dec 2026.
- Universe: 30 OKX USDT perpetuals (top current 24h quote volume, listed before the period start, non-crypto excluded). **Survivorship bias remains:** delisted contracts are not available from OKX and are missing.
- R = net P&L ÷ planned net risk (entry→stop distance + entry and stop-exit costs). Costs: taker 0.05%, maker 0.02%, slippage 0.02% on market/stop fills, half-spread max(1 tick, 0.01%)/2 on market/stop fills, funding (actual OKX history for the last ~3 months, otherwise a conservative 0.01% per 8h charged).
- Limit fills require a trade-through of ≥1 tick. Same-candle conflicts re-sequenced on 1m; unresolved = UNKNOWN (excluded from P&L, counted).
- 'Signals' = alerts that passed the 2:1 net R:R gate at their planned entry. Missed/invalidated/expired/unknown are not wins or losses.

## 1. All configurations, full period (gated alerts)

| Config | Signals | Filled | Fill % | Missed (TP-before-entry) | Invalidated | Expired | Unknown | Win % | Avg win R | Avg loss R | PF | Max DD R | Exp/trade R [95% CI] | Exp/signal R | Max consec. losses |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A / A market after confirm / structural stop | 306 | 303 | 99.0% | 3 (0) | 0 | 0 | 0 | 23.4% | 2.56 | -0.99 | 0.79 | 68.7 | -0.158 [-0.34, 0.03] | -0.156 | 20 |
| A / A market after confirm / vol-adj stop | 231 | 224 | 97.0% | 7 (0) | 0 | 0 | 0 | 25.9% | 2.32 | -0.99 | 0.82 | 49.5 | -0.132 [-0.33, 0.07] | -0.128 | 22 |
| A / B shallow pullback / structural stop | 1031 | 646 | 62.7% | 58 (58) | 0 | 325 | 2 | 20.0% | 2.91 | -1.00 | 0.73 | 160.6 | -0.219 [-0.34, -0.09] | -0.137 | 23 |
| A / B shallow pullback / vol-adj stop | 718 | 444 | 61.8% | 23 (23) | 0 | 251 | 0 | 21.4% | 2.68 | -1.00 | 0.73 | 114.9 | -0.210 [-0.35, -0.06] | -0.130 | 31 |
| A / C deep structural retest / structural stop | 3174 | 701 | 22.1% | 1163 (1163) | 2 | 1307 | 1 | 7.6% | 4.72 | -1.00 | 0.39 | 405.7 | -0.568 [-0.68, -0.44] | -0.125 | 57 |
| A / C deep structural retest / vol-adj stop | 2824 | 584 | 20.7% | 970 (970) | 2 | 1267 | 1 | 12.7% | 3.46 | -1.00 | 0.50 | 258.7 | -0.435 [-0.56, -0.30] | -0.090 | 39 |
| B / A market after confirm / structural stop | 1535 | 1512 | 98.5% | 23 (0) | 0 | 0 | 0 | 20.2% | 2.84 | -1.00 | 0.72 | 357.3 | -0.224 [-0.30, -0.14] | -0.220 | 29 |
| B / A market after confirm / vol-adj stop | 1152 | 1120 | 97.2% | 32 (0) | 0 | 0 | 0 | 22.7% | 2.73 | -0.99 | 0.80 | 189.1 | -0.150 [-0.24, -0.05] | -0.146 | 19 |
| B / B shallow pullback / structural stop | 4667 | 3174 | 68.0% | 331 (331) | 180 | 981 | 1 | 17.6% | 3.23 | -1.00 | 0.69 | 844.1 | -0.256 [-0.31, -0.20] | -0.174 | 31 |
| B / B shallow pullback / vol-adj stop | 3261 | 2199 | 67.4% | 144 (144) | 131 | 787 | 0 | 20.3% | 3.08 | -1.00 | 0.78 | 415.8 | -0.173 [-0.25, -0.10] | -0.116 | 35 |
| B / C deep structural retest / structural stop | 6119 | 3271 | 53.5% | 1210 (1210) | 2 | 1635 | 1 | 15.0% | 3.53 | -1.00 | 0.62 | 1096.0 | -0.320 [-0.38, -0.26] | -0.171 | 40 |
| B / C deep structural retest / vol-adj stop | 4613 | 2446 | 53.0% | 718 (718) | 1 | 1448 | 0 | 18.8% | 3.32 | -1.00 | 0.77 | 508.3 | -0.190 [-0.27, -0.11] | -0.101 | 31 |
| C / A market after confirm / structural stop | 123 | 120 | 97.6% | 3 (0) | 0 | 0 | 0 | 27.5% | 2.42 | -1.00 | 0.92 | 19.0 | -0.061 [-0.35, 0.24] | -0.059 | 11 |
| C / A market after confirm / vol-adj stop | 79 | 77 | 97.5% | 2 (0) | 0 | 0 | 0 | 31.2% | 2.09 | -1.00 | 0.94 | 14.3 | -0.040 [-0.37, 0.33] | -0.039 | 11 |
| C / B shallow pullback / structural stop | 243 | 199 | 81.9% | 2 (2) | 0 | 42 | 0 | 25.1% | 2.47 | -1.00 | 0.83 | 40.1 | -0.128 [-0.34, 0.09] | -0.105 | 13 |
| C / B shallow pullback / vol-adj stop | 151 | 129 | 85.4% | 0 (0) | 0 | 22 | 0 | 30.2% | 2.28 | -1.00 | 0.99 | 22.1 | -0.006 [-0.27, 0.29] | -0.005 | 11 |
| C / C deep structural retest / structural stop | 918 | 295 | 32.1% | 129 (129) | 117 | 377 | 0 | 21.0% | 2.71 | -1.00 | 0.72 | 70.2 | -0.224 [-0.41, -0.03] | -0.072 | 20 |
| C / C deep structural retest / vol-adj stop | 657 | 201 | 30.6% | 68 (68) | 92 | 296 | 0 | 23.9% | 2.59 | -1.00 | 0.81 | 37.3 | -0.143 [-0.37, 0.09] | -0.044 | 13 |
| BASE / A market after confirm / structural stop | 24657 | 22527 | 91.4% | 2130 (0) | 0 | 0 | 0 | 28.9% | 2.13 | -1.00 | 0.87 | 2144.9 | -0.092 [-0.11, -0.07] | -0.084 | 69 |

## 2. Entry methods on identical opportunities (no R:R gate, structural stop, full period)

Same opportunity list for all three methods. Measures the execution problems directly.

| Model / method | Opportunities | Fill % | TP before entry % | Invalidated before entry % | Expired % | Unknown | Avg confirm delay (min) | Avg distance to entry % | Avg fill delay (min) | SL-hit % of fills | Avg MAE R | Avg MFE R | Exp/trade R | Exp/opportunity R |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A / A market after confirm (n/a for 0) | 3762 | 99.4% | 0.6% | 0.0% | 0.0% | 2 | 87 | 0.000 | 0 | 41.3% | 0.72 | 0.71 | -0.137 | -0.136 |
| A / B shallow pullback (n/a for 0) | 3762 | 48.6% | 33.5% | 0.1% | 17.7% | 4 | 87 | 0.528 | 14 | 68.3% | 1.08 | 1.39 | -0.193 | -0.094 |
| A / C deep structural retest (n/a for 335) | 3427 | 23.1% | 38.3% | 0.1% | 38.5% | 2 | 87 | 1.190 | 24 | 90.3% | 2.65 | 4.45 | -0.546 | -0.126 |
| B / A market after confirm (n/a for 0) | 12179 | 99.7% | 0.3% | 0.0% | 0.0% | 3 | 0 | 0.000 | 0 | 49.4% | 0.84 | 0.89 | -0.170 | -0.170 |
| B / B shallow pullback (n/a for 0) | 12179 | 58.5% | 27.0% | 3.5% | 10.9% | 12 | 0 | 0.345 | 11 | 71.5% | 1.12 | 1.59 | -0.202 | -0.118 |
| B / C deep structural retest (n/a for 71) | 12108 | 58.1% | 26.3% | 0.0% | 15.4% | 30 | 0 | 0.398 | 11 | 70.7% | 1.22 | 1.76 | -0.235 | -0.137 |
| C / A market after confirm (n/a for 0) | 2485 | 99.9% | 0.1% | 0.0% | 0.0% | 0 | 50 | 0.000 | 0 | 40.1% | 0.72 | 0.63 | -0.104 | -0.104 |
| C / B shallow pullback (n/a for 0) | 2485 | 74.6% | 16.6% | 0.0% | 8.8% | 0 | 50 | 0.240 | 7 | 50.0% | 0.84 | 0.81 | -0.104 | -0.078 |
| C / C deep structural retest (n/a for 0) | 2485 | 36.9% | 24.7% | 9.8% | 28.6% | 0 | 50 | 0.755 | 16 | 62.4% | 1.06 | 1.19 | -0.134 | -0.049 |

'n/a' = that method had no valid price for the opportunity (e.g. structural level not between stop and close).

## 3. Chronological train → validation → untouched test

For each model the configuration (entry method × stop) with the best net expectancy **per signal** on the training period (minimum 30 filled trades) is selected, then reported unchanged on validation and test.

| Config | Signals | Filled | Fill % | Missed (TP-before-entry) | Invalidated | Expired | Unknown | Win % | Avg win R | Avg loss R | PF | Max DD R | Exp/trade R [95% CI] | Exp/signal R | Max consec. losses |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A [C deep structural retest, va] — train | 1424 | 300 | 21.1% | 492 (492) | 2 | 630 | 0 | 13.7% | 3.53 | -1.00 | 0.56 | 115.7 | -0.382 [-0.55, -0.20] | -0.081 | 23 |
| A [C deep structural retest, va] — validation | 634 | 120 | 18.9% | 223 (223) | 0 | 291 | 0 | 10.0% | 3.04 | -1.00 | 0.34 | 73.0 | -0.599 [-0.81, -0.36] | -0.113 | 32 |
| A [C deep structural retest, va] — test | 766 | 164 | 21.4% | 255 (255) | 0 | 346 | 1 | 12.8% | 3.58 | -1.00 | 0.53 | 75.1 | -0.412 [-0.64, -0.16] | -0.088 | 39 |
| B [A market after confirm, va] — train | 582 | 565 | 97.1% | 17 (0) | 0 | 0 | 0 | 24.4% | 2.71 | -1.00 | 0.88 | 84.7 | -0.093 [-0.23, 0.05] | -0.091 | 18 |
| B [A market after confirm, va] — validation | 239 | 230 | 96.2% | 9 (0) | 0 | 0 | 0 | 16.5% | 2.45 | -0.99 | 0.49 | 102.5 | -0.423 [-0.60, -0.23] | -0.407 | 19 |
| B [A market after confirm, va] — test | 331 | 325 | 98.2% | 6 (0) | 0 | 0 | 0 | 24.0% | 2.90 | -0.99 | 0.93 | 48.0 | -0.056 [-0.24, 0.14] | -0.055 | 16 |
| C [A market after confirm, va] — train | 46 | 46 | 100.0% | 0 (0) | 0 | 0 | 0 | 34.8% | 2.07 | -1.00 | 1.10 | 13.7 | 0.065 [-0.37, 0.57] | 0.065 | 11 |
| C [A market after confirm, va] — validation | 16 | 14 | 87.5% | 2 (0) | 0 | 0 | 0 | 21.4% | 1.89 | -1.01 | 0.51 | 5.4 | -0.388 n<20 | -0.340 | 5 |
| C [A market after confirm, va] — test | 17 | 17 | 100.0% | 0 (0) | 0 | 0 | 0 | 29.4% | 2.27 | -1.00 | 0.95 | 8.0 | -0.038 n<20 | -0.038 | 8 |
| BASE [A market after confirm, struct] — train | 11694 | 10689 | 91.4% | 1005 (0) | 0 | 0 | 0 | 30.1% | 2.13 | -1.00 | 0.92 | 703.3 | -0.056 [-0.08, -0.03] | -0.051 | 55 |
| BASE [A market after confirm, struct] — validation | 5088 | 4611 | 90.6% | 477 (0) | 0 | 0 | 0 | 27.5% | 2.14 | -1.00 | 0.81 | 632.1 | -0.135 [-0.18, -0.09] | -0.123 | 62 |
| BASE [A market after confirm, struct] — test | 7875 | 7227 | 91.8% | 648 (0) | 0 | 0 | 0 | 28.0% | 2.13 | -0.99 | 0.84 | 901.6 | -0.117 [-0.15, -0.09] | -0.108 | 69 |

## 4. Walk-forward (3-month rolling selection → next month out-of-sample)

| Model | OOS months | OOS signals | OOS filled | Fill % | Win % | PF | Exp/trade R [95% CI] | Exp/signal R | Max DD R | Configs chosen |
|---|---|---|---|---|---|---|---|---|---|---|
| A trend continuation | 10 | 10 | 8 | 80.0% | 25.0% | 0.45 | -0.411 n<20 | -0.329 | 3.6 | {'A/va': 1} |
| B momentum breakout | 10 | 0 | 0 | – | – | – | – n<20 | – | 0.0 | none positive in-sample |
| C liquidity reversal | 10 | 70 | 60 | 85.7% | 26.7% | 0.81 | -0.142 [-0.49, 0.24] | -0.122 | 13.0 | {'A/va': 1, 'A/struct': 2, 'B/va': 4} |
| Baseline | 10 | 0 | 0 | – | – | – | – n<20 | – | 0.0 | none positive in-sample |

Months where no configuration was positive in the prior 3 months are sat out (no forced trades).

## 5. Performance by market regime (train-selected configuration, full period)

| Model | BULL_TREND | BEAR_TREND | RANGING | HIGH_VOLATILITY | LOW_LIQUIDITY |
|---|---|---|---|---|---|
| A trend continuation | n=93, exp -0.67R, win 9% | n=109, exp -0.34R, win 15% | n=161, exp -0.43R, win 12% | n=123, exp -0.23R, win 16% | n=98, exp -0.58R, win 10% |
| B momentum breakout | n=149, exp -0.26R, win 21% | n=271, exp -0.22R, win 21% | n=317, exp -0.21R, win 21% | n=194, exp 0.03R, win 27% | n=189, exp -0.06R, win 24% |
| C liquidity reversal | n=9, exp -0.22R, win 22% | n=10, exp 0.30R, win 50% | n=27, exp -0.27R, win 22% | n=16, exp 0.37R, win 44% | n=15, exp -0.19R, win 27% |
| Baseline | n=2277, exp -0.16R, win 27% | n=2087, exp -0.14R, win 28% | n=4040, exp -0.16R, win 27% | n=11786, exp -0.05R, win 30% | n=2337, exp -0.10R, win 28% |

Cells show filled trades, net expectancy per trade and win rate. Small n = not meaningful.

## 6. Structural vs volatility-adjusted structural stop (gated, full period)

| Model / method | Struct: filled, SL-hit %, exp/trade R | Vol-adj: filled, SL-hit %, exp/trade R |
|---|---|---|
| A / A market after confirm | 303, 75.2%, -0.158 | 224, 72.8%, -0.132 |
| A / B shallow pullback | 646, 79.7%, -0.219 | 444, 77.9%, -0.210 |
| A / C deep structural retest | 701, 92.4%, -0.568 | 584, 87.3%, -0.435 |
| B / A market after confirm | 1512, 79.4%, -0.224 | 1120, 76.4%, -0.150 |
| B / B shallow pullback | 3174, 82.3%, -0.256 | 2199, 79.4%, -0.173 |
| B / C deep structural retest | 3271, 85.0%, -0.320 | 2446, 81.2%, -0.190 |
| C / A market after confirm | 120, 71.7%, -0.061 | 77, 68.8%, -0.040 |
| C / B shallow pullback | 199, 74.4%, -0.128 | 129, 69.0%, -0.006 |
| C / C deep structural retest | 295, 79.0%, -0.224 | 201, 76.1%, -0.143 |

### 6b. Is the stop inside normal noise? Stop distance in ATR14(15m) units (market entry, structural stop, no R:R gate)

| Model | < 0.5 ATR | 0.5–1 ATR | 1–2 ATR | ≥ 2 ATR |
|---|---|---|---|---|
| A trend continuation | n=1, SL-hit 100%, exp -0.98R | n=284, SL-hit 58%, exp -0.28R | n=1858, SL-hit 45%, exp -0.17R | n=1596, SL-hit 33%, exp -0.07R |
| B momentum breakout | n=0, SL-hit –, exp –R | n=996, SL-hit 65%, exp -0.31R | n=9052, SL-hit 50%, exp -0.17R | n=2094, SL-hit 40%, exp -0.12R |
| C liquidity reversal | n=0, SL-hit –, exp –R | n=30, SL-hit 73%, exp -0.28R | n=681, SL-hit 53%, exp -0.14R | n=1771, SL-hit 35%, exp -0.09R |

Minimum stop distance chosen on **train** (best exp/trade, ≥30 trades), then applied unchanged to **test** (gated alerts, market entry, structural stop):

| Model | Chosen min stop (ATR) | Train: trades, exp R | Test without rule: trades, exp R [CI] | Test with rule: trades, exp R [CI] |
|---|---|---|---|---|
| A trend continuation | 0 | 149, -0.316 | 103, 0.066 [-0.28, 0.45] | 103, 0.066 [-0.28, 0.45] |
| B momentum breakout | 1.0 | 637, -0.153 | 423, -0.142 [-0.31, 0.03] | 358, -0.092 [-0.28, 0.11] |
| C liquidity reversal | 1.5 | 33, 0.135 | 34, 0.024 [-0.49, 0.58] | 17, 0.043 n<20 |

## 7. Do the extra features help? (train-selected configuration; train vs test)

A feature is only worth using as a filter if the split holds on the untouched test period too.

| Model | Feature | Train: with / without (n, exp R) | Test: with / without (n, exp R) |
|---|---|---|---|
| A | relvol ≥ 1.5 on confirm candle | 143, -0.49 / 157, -0.29 | 77, -0.47 / 87, -0.36 |
| A | price on trade side of daily VWAP | 286, -0.37 / 14, -0.63 | 153, -0.42 / 11, -0.31 |
| A | BTC 1H EMA20/50 aligned | 195, -0.33 / 105, -0.48 | 103, -0.27 / 61, -0.66 |
| A | own 1H EMA20/50 aligned | 208, -0.34 / 92, -0.48 | 113, -0.42 / 51, -0.40 |
| A | 1H ATR% above 1.0 | 216, -0.35 / 84, -0.48 | 130, -0.35 / 34, -0.66 |
| B | relvol ≥ 1.5 on confirm candle | 359, -0.14 / 206, -0.01 | 227, -0.20 / 98, 0.28 |
| B | price on trade side of daily VWAP | 487, -0.15 / 78, 0.26 | 282, 0.01 / 43, -0.47 |
| B | BTC 1H EMA20/50 aligned | 242, -0.17 / 323, -0.04 | 172, 0.10 / 153, -0.23 |
| B | own 1H EMA20/50 aligned | 227, -0.17 / 338, -0.04 | 176, -0.13 / 149, 0.03 |
| B | 1H ATR% above 1.0 | 385, 0.01 / 180, -0.31 | 271, -0.13 / 54, 0.31 |
| C | relvol ≥ 1.5 on confirm candle | 12, 0.31 / 34, -0.02 | 1, -1.00 / 16, 0.02 |
| C | price on trade side of daily VWAP | 4, 1.34 / 42, -0.06 | 1, -1.01 / 16, 0.02 |
| C | BTC 1H EMA20/50 aligned | 19, 0.50 / 27, -0.24 | 8, -0.42 / 9, 0.30 |
| C | own 1H EMA20/50 aligned | 17, 0.46 / 29, -0.17 | 9, -0.12 / 8, 0.06 |
| C | 1H ATR% above 1.0 | 39, 0.21 / 7, -0.76 | 13, 0.26 / 4, -1.00 |
| BASE | relvol ≥ 1.5 on confirm candle | 1929, -0.08 / 8760, -0.05 | 1250, -0.15 / 5977, -0.11 |
| BASE | price on trade side of daily VWAP | 7156, -0.05 / 3533, -0.06 | 4822, -0.13 / 2405, -0.10 |
| BASE | BTC 1H EMA20/50 aligned | 8034, -0.03 / 2655, -0.14 | 5314, -0.12 / 1913, -0.12 |
| BASE | own 1H EMA20/50 aligned | 10659, -0.06 / 30, 0.15 | 7206, -0.12 / 21, -0.25 |
| BASE | 1H ATR% above 1.0 | 10689, -0.06 / 0, – | 7227, -0.12 / 0, – |
| A | trade side pays funding (crowded) — only last ~3 months have data | – | 65, -0.61 / 108, -0.28 |
| B | trade side pays funding (crowded) — only last ~3 months have data | – | 157, -0.07 / 175, -0.06 |
| C | trade side pays funding (crowded) — only last ~3 months have data | – | 9, -0.22 / 8, 0.17 |
| BASE | trade side pays funding (crowded) — only last ~3 months have data | – | 4037, -0.16 / 3439, -0.07 |

Funding history exists only for the last ~3 months (OKX limit), so the funding split above is not a train/test comparison and is not conclusive. CVD / aggressive buyer-seller volume / OI: OKX serves only recent history for these, so they **cannot be backtested over 12 months**; the live bot records genuine trade-side (taker) volume from the trades stream so they can be evaluated later.

## 8. Session risk rule on the test period (0.25% risk per trade; stop the UK day after 3 losses or −1%)

| Model | Trades without rule | Total R | Trades with rule | Total R with rule | Days stopped |
|---|---|---|---|---|---|
| A trend continuation | 164 | -67.6 | 150 | -64.7 | 17 |
| B momentum breakout | 325 | -18.2 | 228 | 7.2 | 37 |
| C liquidity reversal | 17 | -0.6 | 17 | -0.6 | 0 |
| Baseline | 7227 | -847.4 | 395 | -9.1 | 91 |

## 9. Setup rejections (counts over the full history)

B_climax: 444, B_ema_extended: 162, B_extended: 747, C_no_close_back: 28031, C_no_displacement: 7198, C_no_fvg: 628, C_no_mss: 17427
