# Candidate (1H channel breakout, BTC+ETH) — development period

Pre-registered settings: `candidate/PREREGISTRATION.md`. Paper simulation on OKX candles; one position or pending setup per contract.

## Primary comparison (60 s alert delay, normal costs)

| Variant | Opportunities | Filled (fill rate) | Closed trades | Win % | Net exp R/trade | PF | Max DD (R, % at 0.25% risk) | 95% CI (UK-day clusters) | Exp. bounds incl. ambiguous | Ambiguous |
|---|---|---|---|---|---|---|---|---|---|---|
| Candidate M: market entry after the 1H close | 474 | 474 (100%) | 474 | 38.4% | **-0.056** | 0.90 | 28.2 R (7.1%) | [-0.18, +0.09] | [-0.056, -0.056] | 0 |
| Candidate P: first-pullback entry on the same signals | 673 | 79 (12%) | 79 | 34.2% | **-0.171** | 0.73 | 14.9 R (3.7%) | [-0.42, +0.09] | [-0.171, -0.171] | 0 |
| Old bot (corrected, v2d60), BTC+ETH only | 1036 | 54 | 54 | 24.1% | **-0.211** | 0.72 | 16.2 R | [-0.56, +0.16] | – | – |
| Old bot (corrected, v2d60), full 30-contract universe | 13828 | 851 | 851 | 21.5% | **-0.217** | 0.72 | 192.8 R | [-0.34, -0.09] | – | – |

## All pre-registered variants (stress tests; none used for selection)

| Variant | Opportunities | Filled (fill rate) | Closed trades | Win % | Net exp R/trade | PF | Max DD (R, % at 0.25% risk) | 95% CI (UK-day clusters) | Exp. bounds incl. ambiguous | Ambiguous |
|---|---|---|---|---|---|---|---|---|---|---|
| M · delay 0s · costs ×1 | 476 | 476 (100%) | 476 | 38.4% | **-0.063** | 0.88 | 34.0 R (8.5%) | [-0.20, +0.08] | [-0.063, -0.063] | 0 |
| M · delay 0s · costs ×2 | 477 | 477 (100%) | 477 | 36.3% | **-0.144** | 0.74 | 69.9 R (17.5%) | [-0.27, -0.01] | [-0.144, -0.144] | 0 |
| M · delay 60s · costs ×1 | 474 | 474 (100%) | 474 | 38.4% | **-0.056** | 0.90 | 28.2 R (7.1%) | [-0.18, +0.09] | [-0.056, -0.056] | 0 |
| M · delay 60s · costs ×2 | 476 | 476 (100%) | 476 | 37.0% | **-0.148** | 0.73 | 71.7 R (17.9%) | [-0.27, -0.02] | [-0.148, -0.148] | 0 |
| M · delay 120s · costs ×1 | 477 | 477 (100%) | 477 | 38.4% | **-0.077** | 0.86 | 38.3 R (9.6%) | [-0.21, +0.06] | [-0.077, -0.077] | 0 |
| M · delay 120s · costs ×2 | 475 | 475 (100%) | 475 | 37.3% | **-0.162** | 0.71 | 78.2 R (19.5%) | [-0.28, -0.03] | [-0.162, -0.162] | 0 |
| M · delay 300s · costs ×1 | 472 | 472 (100%) | 472 | 38.8% | **-0.055** | 0.90 | 29.6 R (7.4%) | [-0.19, +0.08] | [-0.055, -0.055] | 0 |
| M · delay 300s · costs ×2 | 476 | 476 (100%) | 476 | 36.8% | **-0.146** | 0.74 | 70.9 R (17.7%) | [-0.26, -0.02] | [-0.146, -0.146] | 0 |
| P · delay 0s · costs ×1 | 674 | 79 (12%) | 79 | 34.2% | **-0.142** | 0.77 | 13.6 R (3.4%) | [-0.40, +0.13] | [-0.142, -0.142] | 0 |
| P · delay 0s · costs ×2 | 674 | 79 (12%) | 79 | 31.6% | **-0.221** | 0.65 | 18.4 R (4.6%) | [-0.46, +0.02] | [-0.221, -0.221] | 0 |
| P · delay 60s · costs ×1 | 673 | 79 (12%) | 79 | 34.2% | **-0.171** | 0.73 | 14.9 R (3.7%) | [-0.42, +0.09] | [-0.171, -0.171] | 0 |
| P · delay 60s · costs ×2 | 673 | 79 (12%) | 79 | 31.6% | **-0.244** | 0.61 | 19.4 R (4.8%) | [-0.47, -0.01] | [-0.244, -0.244] | 0 |
| P · delay 120s · costs ×1 | 675 | 79 (12%) | 79 | 32.9% | **-0.155** | 0.75 | 14.1 R (3.5%) | [-0.41, +0.11] | [-0.155, -0.155] | 0 |
| P · delay 120s · costs ×2 | 676 | 79 (12%) | 79 | 31.6% | **-0.233** | 0.63 | 18.7 R (4.7%) | [-0.46, +0.01] | [-0.233, -0.233] | 0 |
| P · delay 300s · costs ×1 | 675 | 80 (12%) | 80 | 32.5% | **-0.188** | 0.70 | 15.0 R (3.8%) | [-0.44, +0.07] | [-0.188, -0.188] | 0 |
| P · delay 300s · costs ×2 | 676 | 80 (12%) | 80 | 28.8% | **-0.289** | 0.56 | 23.1 R (5.8%) | [-0.52, -0.05] | [-0.289, -0.289] | 0 |
| M · 60s · ×1 · LONG only | 239 | 239 (100%) | 239 | 38.1% | **-0.042** | 0.92 | 19.1 R (4.8%) | [-0.24, +0.16] | [-0.042, -0.042] | 0 |
| M · 60s · ×1 · SHORT only | 235 | 235 (100%) | 235 | 38.7% | **-0.070** | 0.87 | 27.9 R (7.0%) | [-0.26, +0.12] | [-0.070, -0.070] | 0 |
| M · 60s · ×1 · BTC-USDT-SWAP | 250 | 250 (100%) | 250 | 36.0% | **-0.114** | 0.80 | 28.9 R (7.2%) | [-0.26, +0.03] | [-0.114, -0.114] | 0 |
| M · 60s · ×1 · ETH-USDT-SWAP | 224 | 224 (100%) | 224 | 41.1% | **+0.009** | 1.02 | 11.5 R (2.9%) | [-0.15, +0.18] | [+0.009, +0.009] | 0 |

Method P outcome of opportunities (60 s): CANCELLED 359, EXPIRED 234, CLOSED 79, EXPIRED_BEFORE_FILL 1

Average funding cost (M, 60 s): +0.0128 R/trade (real OKX rates where history exists, assumed 0.01%/8 h before).
