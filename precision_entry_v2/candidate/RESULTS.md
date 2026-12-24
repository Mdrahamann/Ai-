# Candidate results — 1H channel breakout (BTC+ETH, OKX, paper)

Settings were pre-registered (`PREREGISTRATION.md`, commit 3ceca0f) before any run. The development run was committed before the test run.
The test run was executed once, without changes. Full tables are in `REPORT_dev.md` and `REPORT_test.md`; all 16 variants are listed in `variants_log.md`.

| 60 s delay, normal costs | Dev (Dec 2025 – Sep 2026) | Untouched test (12 Sep – 23 Dec 2026) |
|---|---|---|
| **M: market entry** | 474 trades, 38% win, **−0.056 R**, PF 0.90, max DD 28 R, CI [−0.18, +0.09] | 171 trades, 37% win, **−0.061 R**, PF 0.89, max DD 21 R, CI [−0.26, +0.16] |
| **P: first pullback** (same signals) | fill rate 12%, 79 trades, 34% win, **−0.171 R**, CI [−0.42, +0.09] | fill rate 12%, 30 trades, 60% win, **+0.270 R**, CI [−0.11, +0.68] |
| Old bot, corrected, BTC+ETH only | 54 trades, −0.211 R | 10 trades, −0.500 R |
| Old bot, corrected, 30 contracts | 851 trades, −0.217 R, CI [−0.34, −0.09] | 398 trades, −0.125 R, CI [−0.32, +0.09] |

**Stress tests:**
- **Delay.** The market-entry result barely changes from 0 to 300 s.
- **Doubled costs.** They push M to about −0.13 to −0.16 R in both periods, with the dev CI below zero.
- **Funding.** About +0.01 R/trade.
- **Ambiguous sequences.** None (the 2-ATR stops are wide).

**Verdict (decision rule fixed in advance):** **no demonstrated edge.**
- The market entry is consistently slightly negative after costs. It loses less than the old bot, but losing less is not profitable.
- Method P's positive test number comes from 30 trades, has a CI spanning zero and reverses its development result, which is consistent with noise.
- Switching to P because of the test period would be tuning on the test set, so the alert method stays **M**.
- Both methods continue to be recorded in paper (P silently) to collect genuinely new data.
