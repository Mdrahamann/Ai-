# Precision Entry V2 — audit (23 Dec 2026)

Branch `claude/pe2-audit`. The original version is preserved unchanged at tag `pe2-v2-original` (commit 27e10d9), and its report is kept
unchanged in `reports/BACKTEST_REPORT.md`. Corrected results are in `reports/AUDIT_RESULTS.md`; every number there is computed by
`audit/report_v2.py`. Paper only throughout: no orders, no keys. Prices are OKX USDT perpetuals only.

## Verdict

- **There is no edge.** No strategy, entry method, regime or instrument group shows positive net expectancy with a confidence interval
  above zero, before or after the fixes, and none does on the untouched forward window.
- **On the untouched forward data** (12–23 Dec 2026, never seen before the audit), the live configuration lost
  **−0.42 R per trade**: 52 trades, 15% wins, UK-day 95% CI [−0.77, +0.03].
- **The poor live results were not caused by bugs.** The demonstrated defects are real, but fixing them moves expectancy by only about 0.00–0.04 R per trade.
  The losses come from the strategies themselves:
  - on the full corrected backtest, Model B lost **−0.19 R/trade** (n = 990, CI excludes 0);
  - over the full period, the live configuration's corrected drawdown reached **193 R** (about 48% at 0.25% risk per trade).
- **Trustworthy:**
  - the backtest's direction and size (v1 reproduces exactly; v2 corrections are small);
  - the seven reconstructed losses (real OKX trade prints, exits decided long after entry).
- **Not trustworthy:**
  - live-journal statistics until the export below is run;
  - any non-crypto result mixed into the live totals;
  - any per-regime "positive" cell (every CI spans zero).

## 1. Journal export and reconciliation (needs your Mac)

The live journal (`data/bot.sqlite`) is only on your Mac. This session's `bot.sqlite` contains only my own dry runs, so I have not computed any live
statistic, and none is inferred from Telegram. Run this on the Mac (read-only; it copies the database first):

```
cd ~/precision-entry-v2/precision_entry_v2 && git fetch origin claude/pe2-audit && git checkout claude/pe2-audit
python3 audit/export_journal.py
```

It writes `audit_out/`:
- `signals_all.csv`: every signal (WATCH, CONFIRMED, MISSED, INVALIDATED, EXPIRED, open, closed).
- `events.csv`: every status change.
- `trades_reconciled.csv`: each fill joined to its entry alert by the unique ID `model|inst|side|confirm_ts`. Each exit is re-decided from OKX 1m candles plus real trade prints, starting at the fill time; UNKNOWN where the order cannot be established.
- `flags.csv`: WATCH_BECAME_TRADE, EXIT_IN_ENTRY_MINUTE, ENTRY_AFTER_SESSION_STOP, OVERLAP_*, R_DENOMINATOR, NON_CRYPTO, STALE_ALERT.
- `journal_audit.md`: results by model, side, regime and category, original against corrected.

None of these files contains the Telegram token.

## 2. Reconstructed losses: ARB, XRP, RESOLV, FLOKI

I replayed the original live logic (`audit/replay.py`) from 15 Dec 2026, scan by scan, on 300-candle windows exactly as `_scan_inst` uses them. Entry is
bounded by **real OKX trade prints** in the alert window (confirm + 8 s to + 60 s). No historical quote is invented, because OKX keeps no historical bid/ask.

Result: 65 confirmations on these four contracts. 56 failed the 2:1 net R:R gate, 2 had no target, and **7 filled. All 7 were Model B (momentum breakout),
and all 7 hit the stop.**

| # | Contract (OKX) | Strategy | Side | Regime | Confirmed (UK) | Simulated entry: time, price [real print range] | Initial stop | Target (TP1) | Alert net R:R | Exit (orig. → corrected) | Fees+slip+spread | Funding | Net R orig. → corrected |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | ARB-USDT-SWAP | B, market | LONG | BULL_TREND | 18 Dec 22:00 | 22:00:32, 0.11037 [0.11022–0.11056] | 0.108377 | 0.11814 | 3.51 | SL 23:01 → same | 0.144% | 0 | −1.00 → −1.00 |
| 2 | ARB-USDT-SWAP | B, market | LONG | HIGH_VOL | 23 Dec 09:15 | 09:15:54, 0.10585 [0.10585–0.10596] | 0.104553 | 0.1115 | 3.15 | SL 13:21 → same | 0.144% | 0 | **−0.87** → −1.00 |
| 3 | XRP-USDT-SWAP | B, market | LONG | HIGH_VOL | 23 Dec 07:30 | 07:30:30, 0.7702 [0.7702–0.7705] | 0.765672 | 0.8012 | 5.33 | SL 11:27 → same | 0.146% | +0.010% | −1.02 → −1.01 |
| 4 | RESOLV-USDT-SWAP | B, market | SHORT | LOW_LIQ | 17 Dec 07:45 | 07:45:55, 0.009542 [single print] | 0.00962473 | 0.009285 | 2.45 | SL 08:17 → same | 0.146% | −0.005% | −0.98 → −1.00 |
| 5 | RESOLV-USDT-SWAP | B, market | LONG | BEAR_TREND | 23 Dec 08:30 | 08:30:31, 0.008197 [0.008185–0.008228] | 0.00803956 | 0.009166 | 5.79 | SL 09:40 → same | 0.145% | 0 | −1.02 → −1.00 |
| 6 | FLOKI-USDT-SWAP | B, market | LONG | HIGH_VOL | 19 Dec 07:30 | 07:30:35, 1.614e-5 [1.614–1.616e-5] | 1.60003e-5 | 1.957e-5 | 19.6 | SL 20:16 → same | 0.170% | −0.096% (received) | −1.00 → −0.91 |
| 7 | FLOKI-USDT-SWAP | B, market | SHORT | LOW_LIQ | 19 Dec 17:30 | 17:30:36, 1.622e-5 [1.621–1.624e-5] | 1.63764e-5 | 1.586e-5 | 2.10 | SL 20 Dec 01:34 → same | 0.172% | −0.010% | **−1.12** → −0.99 |

- **Stops on the tick grid.** The stops printed with many decimals (0.765671824…) were not on the tick grid: defect 6, now rounded away from entry.
- **The six pasted losses** were not visible to me in this conversation. Paste their alert text (never the token), or run the export: the reconciliation file contains every loss with these columns.
- **Matching your alerts.** The replay shows what the original code would have done on this universe. Your live alerts may differ if the session stop, another open position or universe membership intervened. The export settles that.
- **Unverifiable from public data:** the live bid/ask at alert time, the exact second each alert left your Mac, and any manual entries you made yourself.

### 2b. Reconciliation with your Telegram screenshots (23 Dec 2026)

Each Telegram result was matched to the replayed trade by contract, side, exit time and exit price.

| Telegram message | Replay (original logic) | Match | Corrected R |
|---|---|---|---|
| SL HIT ARB LONG 0.10455284985679028, 13:21 UK, −0.92R | confirmed 23 Dec 09:15, stop 0.104553, SL 13:21, −0.87R | exit time and stop exact | −1.00 |
| SL HIT XRP LONG 0.7656718246189292, 11:27, −1.04R | confirmed 23 Dec 07:30, SL 11:27, −1.02R | exact | −1.01 |
| SL HIT RESOLV LONG 0.008039561425010349, 09:40, −1.02R | confirmed 23 Dec 08:30, SL 09:40, −1.02R | exact | −1.00 |
| SL HIT FLOKI LONG 1.600029039201869e-05, 20:16, −1.00R | confirmed 19 Dec 07:30, SL 20:16, −1.00R | exact | −0.91 (funding received) |
| TP HIT **CL**-USDT-SWAP SHORT 82.52, 08:56, +2.87R | Model B, confirmed 23 Dec 06:45, entry ≈83.63, stop 83.88, TP 82.52, +2.80R | exact | +2.78 |
| TP HIT NEAR SHORT 2.335, 17:27, +2.87R | Model B, confirmed 19 Dec 10:30, entry ≈2.413, stop 2.437, TP 2.335, +2.78R | exact | +2.72 |

- **Why the R values differ slightly.** The journal used the live quote at the alert; the replay uses real trade prints from the alert window. The original R used the planned price as its denominator (defect), which is why a full stop-out reads −0.92 or −1.04 instead of −1.00.
- **CL is crude oil** (OKX instCategory 4, commodity). This confirms the live bot traded non-crypto contracts that the backtest never tested.
- **The 23 Dec session stop (09:40, "3 losses, −0.10%") was not followed by any new entry.** XRP (entered 07:30) and ARB (entered 09:15) closed after the stop but had opened before it. The replay's next signal, NEAR LONG at 10:15, would have been suppressed by the halt, as intended.
- **Correlated cluster on 23 Dec.** Three Model B longs (XRP 07:30, RESOLV 08:30, ARB 09:15) were open together in a falling market, and all three hit the stop. Statistics that treat them as independent overstate the evidence, which is why the audit uses day-cluster confidence intervals and one position per contract.
- **Telegram search counts are not results.** The "sl" search (33 hits) also matches the "Stop loss" line of every WATCH and entry message.

### 2c. Live journal export (15–24 Dec 2026, run on the user's Mac with `audit/export_journal.py`)

There were 481 signals: 434 expired, 6 watches, 2 missed and 39 fills (36 closed in the journal, 3 still open). Each fill was reconciled to its entry
alert by its unique ID and re-checked from the fill time with OKX 1m candles and trade prints.

| Group | Trades | Win % | Net exp R/trade | Total R | PF | 95% CI (UK-day clusters) |
|---|---|---|---|---|---|---|
| Journal, original accounting | 36 | 8.3% | −0.692 | — | 0.25 | [−0.90, −0.51] |
| **Corrected (38 closed incl. 24 h time exits)** | 38 | 10.5% | **−0.631** | −24.0 | 0.28 | [−1.02, −0.40] |
| Model A / B / C | 7 / 27 / 4 | 0 / 15 / 0% | −0.95 / −0.49 / −1.00 | | | |
| Long / short | 19 / 19 | **0%** / 21% | −0.97 / −0.30 | | | |
| Crypto / non-crypto | 26 / 12 | 8 / 17% | −0.77 / −0.34 | | | |

Flags and what they show:
- **Never occurred:** WATCH_BECAME_TRADE, EXIT_IN_ENTRY_MINUTE, ENTRY_AFTER_SESSION_STOP and STALE_ALERT.
  - The pre-entry-candle and session-stop defects existed in the code but did not change any live result.
- **NON_CRYPTO, 119 signals.** 12 of the 38 closed trades were stock-linked (MU, SOXS, KORU, UVXY, SNDK, SNXX, MINIMAX) or commodity (CL).
- **R_DENOMINATOR, 28 trades.** Stop-outs were printed between −0.81 R and −1.36 R instead of −1.00 R.
- **Funding was missing.** Corrected losses beyond −1 R (BTW −1.27, NOT −1.18, BTW −1.18, MEME −1.10) are real funding the journal omitted.
- **No time exit.** KAT and NEAR stayed open for more than 24 h. UVXY's later stop becomes a −0.44 R time exit under the backtest's 24 h rule.
- **OVERLAP_SAME_SIDE, 3.** Repeat positions were opened on the same contract.

**Conclusion.** Corrected, the live result is about −0.63 R per trade with a CI entirely below zero, consistent with the backtest and the untouched forward test.
All 19 longs lost. 12 trading days is too short to call the long/short or crypto/non-crypto splits real.

## 3. Bug checklist

| Check | Result | Evidence / fix | Test |
|---|---|---|---|
| WATCH or unfilled setups becoming trades | **Not found** | WATCH rows only ever expire. A pending limit becomes a fill only on a trade-through. The export flags any violation. | `test_watch_never_becomes_a_trade` |
| Pre-entry high/low triggering a post-entry SL/TP/fill | **Demonstrated (code path)** | Live tracking started at `checked_ts = confirm_ts`, so the 1m candle containing 8–35 s *before* the alert and fill could stop out, take profit or fill a trade. Now it starts at the alert time, and the partial minute is decided by trade prints. It changed none of the 7 replayed losses (every stop was hit 31 min to 13 h later). | `test_pre_entry_touch_in_entry_minute_is_ignored`, `test_original_rows_start_from_fill_not_confirmation` |
| Inventing SL/TP order inside one candle | **Not found** | Backtest: 1m refinement, else UNKNOWN. Live: same 1m → UNKNOWN; now resolved by real prints where available. | `test_same_minute_sl_tp_without_prints_is_unknown`, `test_same_minute_resolved_by_trade_prints` |
| Repainting swings / unfinished candles | **Not found** | `confirm == 1` candles only, closed by server time. A swing is known only after its 2nd right-hand candle closes. Incomplete aggregates are dropped. | existing `tests/test_execution.py` |
| Duplicate entries / restarts / stale signals | **Demonstrated: restart gap** | Dedupe key and "confirmed on the last closed candle" are correct. But `track()` read only the last 100 1m candles, so after a Mac sleep over ~100 min, SL/TP touches in the gap were skipped. Live trades also had no 24 h time exit, unlike the backtest. Both fixed. | `test_gap_after_sleep_uses_history`, `test_time_exit_after_24h` |
| Overlapping / correlated trades | **Demonstrated** | Several models could hold the same contract at once, and stats treated trades as independent. Now one position per contract, and all CIs are UK-day cluster bootstraps. | `test_one_position_per_contract` |
| Bid/ask side | **Not found** | Long = ask, short = bid. | — |
| Contract units | **N/A** | Results are in R (price space), so `ctVal` does not enter. | — |
| Tick size | **Demonstrated (minor)** | The volatility-adjusted stop was off-grid. It is now floored away from entry. | via replay output |
| Funding | **Demonstrated** | Live P&L ignored funding. The backtest window `(t−8h, t]` could charge a settlement made *before* entry. Both fixed (real OKX rates; assumed 0.01%/8 h only when unavailable). | `test_funding_sign`, `test_funding_only_after_entry` |
| Fees / spread / slippage counted twice | **Not found now** | The market-entry spread double-count had been fixed before launch. Live entries now pay taker fee plus slippage on the quote, and the spread is never added again. | `test_market_entry_spread_not_counted_twice` |
| Inconsistent R denominators | **Demonstrated** | Live and backtest R used the *planned* price (confirm close) rather than the fill, so full stop-outs printed as −0.87 R or −1.12 R (rows 2 and 7). The alert's R:R was also not re-checked at the actual quote. Now R comes from the actual fill everywhere, and the gate is re-checked at the quote. | `test_stop_at_planned_price_is_minus_one_r_whatever_the_fill` |
| New entries after the daily session stop | **Demonstrated (rules)** | The −1% rule used net daily P&L rather than peak-to-trough. A pending limit created before a halt could still fill after it. Losses were booked on the day the check ran, not the exit's UK day. Fixed. Whether this happened live is flagged by the export (`ENTRY_AFTER_SESSION_STOP`). | `test_drawdown_is_peak_to_trough`, `test_pending_entry_cancelled_after_session_stop` |
| Another exchange's prices | **Not found** | All prices come from OKX REST/WS. | — |
| **Instrument metadata** | **Demonstrated (largest)** | The live universe filtered by a static name list, so it included **18 stock-linked contracts and 1 commodity contract** (SOXL, SOXS, KORU, TQQQ, ANTHROPIC, SPCX, MU, SKHYNIX, CL, …). The backtest universe was 30/30 crypto, so live results were not comparable with it. Now OKX `instCategory` is used, with crypto only by default (`allowed_categories`). | `test_non_crypto_excluded_by_metadata` |

## 4. Results (summary; full tables in `AUDIT_RESULTS.md`)

The live configuration is models A+B+C, market entry, volatility-adjusted stop, corrected accounting, 60 s alert delay and one position per contract.

| Period | Trades | Win % | Net exp R/trade | PF | 95% CI (UK-day clusters) |
|---|---|---|---|---|---|
| Development (11 Dec 2025 – 12 Sep 2026) | 851 | 21.5% | −0.217 | 0.72 | [−0.34, −0.09] |
| Exposed holdout (12 Sep – 12 Dec 2026; seen in v1 report) | 346 | 23.7% | −0.081 | 0.89 | [−0.29, +0.15] |
| **Untouched forward (12 – 23 Dec 2026)** | 52 | 15.4% | **−0.418** | 0.49 | [−0.77, +0.03] |

**Instrument groups.** The figures cover all periods for crypto; the non-crypto contracts only have data since their 2025–26 listings.

| Group | Trades | Net exp R/trade | 95% CI |
|---|---|---|---|
| Crypto | 1,249 | −0.19 | [−0.29, −0.07] |
| Stock-linked | 242 | −0.38 | [−0.58, −0.16] |
| Commodity | 75 | −0.48 | [−0.73, −0.18] |
| Leveraged-ETF-linked | 61 | −0.30 | [−0.72, +0.21] |

Non-crypto contracts did worse. Their presence in the live universe made live results worse than the crypto backtest.

**Original against corrected** (section 1 of `AUDIT_RESULTS.md`):
- v1 reproduces the original report exactly.
- The accounting corrections change expectancy by ≤0.02 R per configuration.
- The 60 s delay costs Model B about 0.02 R/trade and removes about 11% of its alerts as MISSED (price beyond the worst acceptable fill).

**Entry methods on identical opportunities:**
- Waiting for a pullback (methods B and C) did not beat market entry per opportunity for any model.
- Deep retests miss the move often: TP is reached before entry in about 34% of Model A opportunities.

## 5. One pre-registered alternative

The alternative was the **BTC 1H trend filter**, fixed in `audit/PREREGISTRATION.md` and committed before it was evaluated. It was the only variant tried; it is logged in `variants_log.md`.

| Period | Baseline exp | Filter exp | Δ per baseline opportunity (95% CI, day clusters) |
|---|---|---|---|
| Development | −0.217 (n 851) | −0.180 (n 416) | [+0.04, +0.22] |
| Exposed | −0.081 (n 346) | +0.065 (n 185) | [−0.01, +0.24] |
| **Untouched forward** | −0.418 (n 52) | −0.395 (n 36) | [+0.03, +0.34] |

- **Rule met, still negative.** The pre-registered rule is formally met on the forward window: higher expectancy, and the Δ CI excludes zero. But the filter only *loses less, by trading less*: its own forward expectancy is still **−0.40 R/trade**, with a CI spanning zero.
- **Not an edge.** It is not evidence of an edge and is not a reason to trade. The forward window is 12 days, and its trades are correlated.
- **Not applied.** The filter was not tuned or switched on.

## 6. What remains unverified

- **Live journal.** Actual live alerts, fills, missed entries and session halts, until `audit/export_journal.py` is run on the Mac.
- **The six pasted losses.** They are not in this conversation.
- **Quotes.** Historical bid/ask is not served by OKX, so entries are bounded by trade prints and spreads are modelled.
- **Limit methods.** Alert delay is not modelled for limit-order methods B/C; they are not used live.
- **Funding older than about 3 months.** OKX serves no earlier funding history, so the assumed 0.01%/8 h is used there.
- **Order flow and OI.** They cannot be backtested over 12 months, so no claim is made about them.
- **Sample size.** Forward-window size is small (52 trades, 12 days).

## Changed files

- **Fixes:** `pe2/live.py`, `pe2/execution.py`, `pe2/okx.py`, `pe2/models.py`, `pe2/store.py`, `backtest.py`, `config.example.json` (adds `allowed_categories`).
- **Audit tools:** `audit/` (export, replay, history cache, v1/v2 backtest, report, pre-registration).
- **Tests:** 25 pass (`python3 -m unittest discover tests`), including 16 new regression tests.
