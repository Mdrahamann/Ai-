# Candidate pre-registration — 1H volatility-adjusted channel breakout (recorded before any test)

These are starting research settings, not optimised parameters. Paper only.

## Universe and data
BTC-USDT-SWAP and ETH-USDT-SWAP on OKX (the working exchange). The data are official OKX candles with `confirm = 1` only, plus tick size
from instrument metadata, funding from OKX history (assumed 0.01%/8 h as a cost where history is missing) and 1m candles for entry and ambiguity resolution.

## Signal
At each completed 1H candle *i*:
- channel high = max(high[i−20 … i−1]); channel low = min(low[i−20 … i−1]) (the breakout candle is excluded).
- **LONG** if close[i] > channel high. **SHORT** if close[i] < channel low.
- ATR = Wilder ATR(14) on 1H, as of candle *i*.
- One position (or pending setup) per contract per method; a signal is skipped while one is open.

## Entry methods compared on identical signals
- **M (market):** paper fill at the first executable price after the confirming 1H close plus the alert delay, priced as the 1m open at that moment + half spread + 0.02% slippage.
- **P (existing first-pullback rule):**
  1. The first 5m candle opening at or after the 1H close whose low touches the breakout level (channel high for longs).
  2. Then the first confirmed 5m swing high (2 candles each side) with its pivot at or after the retest; its price is frozen.
  3. A later 5m close above it confirms, and the paper fill is the market price after the alert delay.
  4. The setup is cancelled if a 15m candle closes back below the level before entry, and expires 4 h after the 1H close.

## Exits (both methods)
- **Stop:** 2 × ATR from the **actual fill**, rounded to tick away from entry; never moved.
- **Targets:** TP1 = fill + 2R (50% of size), TP2 = fill + 3R (50%), where R = fill − stop. Rounded to tick toward entry.
- **Remainder:** the original stop stays in place for the remainder after TP1.
- **Time exit:** whatever is open 24 h after the fill exits at market.
- **Order of events:** only prices after the fill count. If a stop and a target touch inside the same 5m candle, 1m candles decide;
  if the same 1m candle holds both, the trade is **AMBIGUOUS** and reported with bounds (stop-first … targets-first).

## Costs
- **Entry:** taker 0.05%; the spread (max(1 tick, 0.01%)/2) and 0.02% slippage are inside the fill price.
- **TP exits:** maker 0.02%.
- **Stop and time exits:** taker 0.05% + slippage 0.02% + half spread.
- **Funding:** on the open fraction.
- **Net R:** weighted P&L of both halves ÷ (|fill − stop| + entry fee + stop-exit costs).

## Delays and stress tests (all reported, none used for selection)
- Primary alert-to-entry delay: **60 s**.
- Delay stress: 0 s, 120 s, 300 s.
- Cost stress: fees, slippage and spread ×2.

## Periods
- **Development:** 11 Dec 2025 → 12 Sep 2026.
- **Untouched test:** 12 Sep 2026 → last closed candle in the data (23 Dec 2026). This strategy has never been evaluated on it.
- **Running order:** the development run happens first; the test run happens **once**, with no changes in between.

## Comparison
The corrected old bot (audit v2d60: models A+B+C, market entry, vol-adjusted stop, one position per contract) is compared over the same periods,
both on BTC+ETH only and on its full 30-contract universe.

## Decision rule (fixed now)
- **Positive expectancy on untouched data:** only if the UK-day cluster bootstrap 95% CI lower bound of net R per trade on the test period
  is above 0 at the primary delay and normal costs.
- **Otherwise:** "insufficient evidence / negative" is stated, and the candidate stays in paper testing either way.

## Variants
Exactly: {M, P} × {0, 60, 120, 300 s} × {normal, 2× costs}. Every run is appended to `candidate/variants_log.md`.
