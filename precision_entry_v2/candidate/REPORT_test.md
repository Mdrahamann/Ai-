# Candidate (1H channel breakout, BTC+ETH) — UNTOUCHED TEST period

Pre-registered settings: `candidate/PREREGISTRATION.md`. Paper simulation on OKX candles; one position or pending setup per contract.

## Primary comparison (60 s alert delay, normal costs)

| Variant | Opportunities | Filled (fill rate) | Closed trades | Win % | Net exp R/trade | PF | Max DD (R, % at 0.25% risk) | 95% CI (UK-day clusters) | Exp. bounds incl. ambiguous | Ambiguous |
|---|---|---|---|---|---|---|---|---|---|---|
| Candidate M: market entry after the 1H close | 172 | 172 (100%) | 171 | 37.4% | **-0.061** | 0.89 | 20.7 R (5.2%) | [-0.26, +0.16] | [-0.061, -0.061] | 0 |
| Candidate P: first-pullback entry on the same signals | 250 | 30 (12%) | 30 | 60.0% | **+0.270** | 1.84 | 3.3 R (0.8%) | [-0.11, +0.68] | [+0.270, +0.270] | 0 |
| Old bot (corrected, v2d60), BTC+ETH only | 370 | 10 | 10 | 10.0% | **-0.500** | 0.39 | 7.0 R | [-1.00, +0.50] | – | – |
| Old bot (corrected, v2d60), full 30-contract universe | 4995 | 398 | 398 | 22.6% | **-0.125** | 0.84 | 56.7 R | [-0.32, +0.09] | – | – |

## All pre-registered variants (stress tests; none used for selection)

| Variant | Opportunities | Filled (fill rate) | Closed trades | Win % | Net exp R/trade | PF | Max DD (R, % at 0.25% risk) | 95% CI (UK-day clusters) | Exp. bounds incl. ambiguous | Ambiguous |
|---|---|---|---|---|---|---|---|---|---|---|
| M · delay 0s · costs ×1 | 175 | 175 (100%) | 174 | 36.8% | **-0.070** | 0.87 | 23.4 R (5.8%) | [-0.28, +0.15] | [-0.070, -0.070] | 0 |
| M · delay 0s · costs ×2 | 175 | 175 (100%) | 174 | 35.1% | **-0.143** | 0.75 | 33.1 R (8.3%) | [-0.33, +0.06] | [-0.143, -0.143] | 0 |
| M · delay 60s · costs ×1 | 172 | 172 (100%) | 171 | 37.4% | **-0.061** | 0.89 | 20.7 R (5.2%) | [-0.26, +0.16] | [-0.061, -0.061] | 0 |
| M · delay 60s · costs ×2 | 172 | 172 (100%) | 171 | 35.7% | **-0.128** | 0.77 | 29.8 R (7.4%) | [-0.32, +0.08] | [-0.128, -0.128] | 0 |
| M · delay 120s · costs ×1 | 168 | 168 (100%) | 167 | 39.5% | **+0.010** | 1.02 | 16.8 R (4.2%) | [-0.20, +0.23] | [+0.010, +0.010] | 0 |
| M · delay 120s · costs ×2 | 168 | 168 (100%) | 167 | 35.9% | **-0.093** | 0.83 | 25.1 R (6.3%) | [-0.28, +0.11] | [-0.093, -0.093] | 0 |
| M · delay 300s · costs ×1 | 166 | 166 (100%) | 166 | 39.8% | **+0.016** | 1.03 | 15.1 R (3.8%) | [-0.21, +0.24] | [+0.016, +0.016] | 0 |
| M · delay 300s · costs ×2 | 166 | 166 (100%) | 166 | 39.2% | **-0.059** | 0.89 | 23.2 R (5.8%) | [-0.27, +0.15] | [-0.059, -0.059] | 0 |
| P · delay 0s · costs ×1 | 250 | 30 (12%) | 30 | 63.3% | **+0.272** | 1.86 | 3.0 R (0.8%) | [-0.11, +0.68] | [+0.272, +0.272] | 0 |
| P · delay 0s · costs ×2 | 250 | 30 (12%) | 30 | 56.7% | **+0.159** | 1.47 | 3.7 R (0.9%) | [-0.20, +0.54] | [+0.159, +0.159] | 0 |
| P · delay 60s · costs ×1 | 250 | 30 (12%) | 30 | 60.0% | **+0.270** | 1.84 | 3.3 R (0.8%) | [-0.11, +0.68] | [+0.270, +0.270] | 0 |
| P · delay 60s · costs ×2 | 250 | 30 (12%) | 30 | 60.0% | **+0.172** | 1.53 | 3.5 R (0.9%) | [-0.18, +0.56] | [+0.172, +0.172] | 0 |
| P · delay 120s · costs ×1 | 250 | 30 (12%) | 30 | 60.0% | **+0.264** | 1.82 | 3.2 R (0.8%) | [-0.11, +0.67] | [+0.264, +0.264] | 0 |
| P · delay 120s · costs ×2 | 250 | 30 (12%) | 30 | 60.0% | **+0.168** | 1.51 | 3.5 R (0.9%) | [-0.19, +0.55] | [+0.168, +0.168] | 0 |
| P · delay 300s · costs ×1 | 250 | 30 (12%) | 30 | 60.0% | **+0.256** | 1.76 | 3.7 R (0.9%) | [-0.13, +0.66] | [+0.256, +0.256] | 0 |
| P · delay 300s · costs ×2 | 250 | 30 (12%) | 30 | 56.7% | **+0.159** | 1.47 | 3.9 R (1.0%) | [-0.20, +0.54] | [+0.159, +0.159] | 0 |
| M · 60s · ×1 · LONG only | 71 | 71 (100%) | 70 | 37.1% | **-0.170** | 0.69 | 22.3 R (5.6%) | [-0.45, +0.13] | [-0.170, -0.170] | 0 |
| M · 60s · ×1 · SHORT only | 101 | 101 (100%) | 101 | 37.6% | **+0.015** | 1.03 | 10.1 R (2.5%) | [-0.28, +0.32] | [+0.015, +0.015] | 0 |
| M · 60s · ×1 · BTC-USDT-SWAP | 91 | 91 (100%) | 90 | 37.8% | **-0.076** | 0.86 | 13.0 R (3.3%) | [-0.30, +0.16] | [-0.076, -0.076] | 0 |
| M · 60s · ×1 · ETH-USDT-SWAP | 81 | 81 (100%) | 81 | 37.0% | **-0.043** | 0.92 | 9.5 R (2.4%) | [-0.29, +0.23] | [-0.043, -0.043] | 0 |

Method P outcome of opportunities (60 s): CANCELLED 139, EXPIRED 81, CLOSED 30

Average funding cost (M, 60 s): -0.0002 R/trade (real OKX rates where history exists, assumed 0.01%/8 h before).
