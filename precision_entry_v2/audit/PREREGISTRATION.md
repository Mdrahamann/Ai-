# Pre-registration — baseline vs ONE alternative (written before any evaluation of the alternative under corrected code)

Committed to git before `audit/compare.py` is run; the commit timestamp is the proof.

## Baseline (the live configuration, corrected accounting)
Models A, B, C exactly as in `config.example.json`: market entry (method A) after the alert, volatility-adjusted stop, nearest untouched
structural target (TP1), minimum net R:R 2.0 at the planned price and again at the actual fill, 24 h time exit,
one open position per contract (the live rule after the audit), corrected costs and funding, R measured from the actual fill.
**Alert-to-entry delay: 60 s** (fill at the open of the 2nd minute after the confirming 5m close; prices in the 1st minute are ignored).
Sensitivity (reported, never used to choose): 120 s.

## The one alternative
Baseline **plus a BTC 1H trend filter**: longs only when BTC-USDT-SWAP 1H EMA20 > EMA50 at confirmation, shorts only when EMA20 < EMA50;
skip when undefined. Chosen a priori (trade with the market leader's trend); no parameters are tuned.

## Periods
- Development: backtest start → 2026-09-12 (first ~9 months). Used to describe, not to tune.
- Previously-exposed holdout: 2026-09-12 → 2026-12-12. **Not untouched**: the v1 report printed results for this quarter,
  including a BTC-alignment split (section 7). Reported, labelled as exposed, given no weight in the verdict beyond consistency.
- **Untouched forward test: 2026-12-12 00:00 UTC → last closed candle at run time.** Never downloaded or viewed before this file.
  Same 30 contracts as the v1 universe (fixed in advance; no re-selection by recent volume).

## Decision rule (fixed now)
The alternative is preferred only if, on the untouched forward test, its net expectancy per trade is higher AND the UK-day cluster
bootstrap 95% CI of (alternative − baseline) on matched opportunities excludes zero. Otherwise: no demonstrated improvement.
A strategy is called "positive expectancy on untouched data" only if the lower bound of its UK-day cluster 95% CI is above 0.

## Variants log
Every variant run is appended to `reports/variants_log.md` by the scripts, including ones that look bad.
