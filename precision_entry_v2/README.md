# Precision Entry V2 — alerts-only paper-trading signal bot (OKX USDT perpetuals)

> **Audit (23 Dec 2026, branch `claude/pe2-audit`):** no strategy showed positive expectancy, including on untouched forward data.
> Read `reports/AUDIT.md` before relying on any alert. The original version is preserved at tag `pe2-v2-original`.


**Paper trading only.** This bot never places, modifies or cancels orders, needs no exchange keys, makes no AI or API calls, and uses no paid services.
It is fully independent of any other bot: its own folder, config (`config.json`), databases (`data/*.sqlite`), logs (`logs/`) and Telegram variables (`PE2_TELEGRAM_*`).

Backtest evidence: **[reports/BACKTEST_REPORT.md](reports/BACKTEST_REPORT.md)**. A plain-English summary is in [reports/FINDINGS.md](reports/FINDINGS.md).

---

## Install (Intel MacBook Pro, macOS, Python 3.10+)

Get the code (branch `claude/confident-newton-maz7dd` of your `Ai-` repository):

```bash
git clone -b claude/confident-newton-maz7dd https://github.com/Mdrahamann/Ai-.git pe2-bot
```

```bash
cd pe2-bot
```

```bash
cd precision_entry_v2
```

```bash
python3 -m venv .venv
```

```bash
source .venv/bin/activate
```

```bash
pip install -r requirements.txt
```

The only dependency is `websockets`, which is optional. Without it, the bot falls back to REST quotes and records no live trade-side volume.

```bash
cp config.example.json config.json
```

Telegram is optional. Without these variables, alerts print to the terminal. Use a new bot token from @BotFather, not your old bot's:

```bash
export PE2_TELEGRAM_TOKEN="123456:ABC..."
```

```bash
export PE2_TELEGRAM_CHAT_ID="123456789"
```

## Run

One scan with alerts printed and nothing sent:

```bash
python3 bot.py --once --dry-run
```

Run continuously. It scans 8 s after every 5-minute close and tracks open signals every ~15 s. Stop with Ctrl+C.

```bash
python3 bot.py
```

To keep it running with the lid open and the screen off:

```bash
caffeinate -i python3 bot.py
```

Memory use is about 60–120 MB, because only the most recent 300 candles per timeframe are held.

## Reproduce the backtest

The download takes about an hour, rate-limited to OKX's public limits.

```bash
python3 download.py --months 13 --symbols 30
```

```bash
python3 backtest.py --workers 3
```

```bash
python3 report.py
```

---

## Data

- **Source:** official OKX public REST (`www.okx.com/api/v5`) and WebSocket (`wss://ws.okx.com:8443/ws/v5/public`). USDT-margined linear perpetuals only (`*-USDT-SWAP`). Prices are never mixed across exchanges. No Yahoo or CoinGecko data is used.
- **Live universe:** the top 50 by 24h quote volume (`volCcy24h × last`), plus the 5 biggest 24h gainers and 5 biggest losers among the top 150 by volume. Tokenised commodities and stocks (XAU, XAG, TSLA, …) are excluded. The universe refreshes hourly.
- **Candles:** only closed candles are used (`confirm = 1`, and close time ≤ OKX server time). 1H and 15m candles come straight from OKX for the live bot. In the backtest they are built exactly from UTC-aligned 5m candles, and incomplete groups are dropped. 1m candles are used to sequence events.
- **Precision:** the tick size (`tickSz`) comes from OKX instrument data. Every stop sits 1 tick beyond structure, and every limit is rounded to the tick on the conservative side.

## Strategy models (independent; each tracked separately; no agreement required)

All three models are written once for longs. Shorts run the same code on mirrored prices, so the two sides are treated identically.
A swing high is a candle whose high is above the two candles on each side. It becomes known only when the second candle to its right closes. A swing low is the mirror.

### Model A — Trend continuation (first pullback)

1. **1H trend:** the last two confirmed 1H swing highs are rising, and so are the last two confirmed 1H swing lows.
2. **15m breakout:** a 15m candle closes above the most recent swing high confirmed before that candle opened. It must be the first close above that level; a wick does not count.
3. **First pullback:** the first 5m candle after the breakout candle closes whose low touches the level.
4. **Confirmation:** the first confirmed 5m swing high with its pivot at or after the retest, followed by a later 5m close above it.
5. **Cancel:** a 15m close back below the level before entry. **Expiry:** 4 h after the breakout. One attempt per breakout.

### Model B — Momentum breakout

- **Consolidation:** the previous 16 × 15m candles (4 h) span ≤ 1.5 × ATR14(1H).
- **Expansion:** a completed 15m candle closes above the box high. Its range is ≥ 1.2 × ATR14(15m), its body is ≥ 50% of its range, and its relative volume (quote volume ÷ 20-candle mean) is ≥ 1.5.
- **Exhaustion rejects** (each one counted):
  - the close is more than 1.0 × ATR(1H) above the box;
  - the candle range is above 4 × ATR(15m), a climax;
  - the close is more than 3 × ATR(1H) above the 1H EMA20.
- **Cancel:** a 15m close back inside the box before entry. **Pending limit life:** 60 min. **Cooldown:** 16 × 15m candles.

### Model C — Liquidity reversal

- **Liquidity:** confirmed 1H swing lows (sell-side) and swing highs (buy-side). A level must be established before it is swept.
- **Sweep:** price trades ≥ 1 tick through the level, and that 15m candle closes back above it.
- **Structure shift:** within 24 × 5m candles, a 5m close above the latest confirmed 5m swing high, with no new low beyond the sweep in between.
- **Displacement:** the shift candle's body is ≥ 1.0 × ATR14(5m) and ≥ 60% of its range.
- **FVG:** the next candle's low is above the high of the candle before the shift, leaving a 3-candle gap. **Order block:** the last bearish 5m candle in the 6 before the shift.
- **Entry:** the retest of the FVG or OB. **Cancel:** a 5m close below the bottom of the FVG. **Pending life:** 60 min.

### Baseline (benchmark only)

- **Signal:** 1H EMA20 is above EMA50, and a 15m close is above the previous 15m high. **Exit:** market entry, a 1 × ATR(15m) stop and a 2.5 R target.
- No alerts are sent from the baseline.

## Entry methods (the same opportunity compared three ways)

| Method | Entry price | Fill rule |
|---|---|---|
| A — first executable quote | Live: the ask (long) or bid (short) right after the confirming close. Backtest: the open of the next candle, plus half the spread and slippage. | Must be at or better than the worst acceptable fill, or the signal is MISSED. Price is never chased. |
| B — shallow pullback | Confirm close − 38.2% × (confirm close − structural low) | A limit order. It fills only if price **trades through it by ≥ 1 tick**; a touch is not a fill. |
| C — deeper structural retest | Model A: the breakout level. Model B: the box high. Model C: the FVG bottom or OB high. | Same as B. N/A if the level is not between the stop and the close. |

## Stops and targets

- **Structural stop:** 1 tick beyond the pullback or bounce extreme (A), the breakout candle (B) or the sweep extreme (C).
- **Volatility-adjusted structural stop:** the structural stop moved a further 0.3 × ATR14(15m) beyond structure.
- **Targets:** TP1 and TP2 are the nearest two confirmed 15m/1H swing levels beyond the confirming close that have **never been traded through since they formed**, checked at 5m precision.
  - There is no target extension. If no level exists, the setup is skipped.
- **Alert gate:** net R:R ≥ 2.0 to TP1 at the planned entry, after costs.

## Costs (backtest and live R:R)

- **Fees:** OKX VIP0 taker 0.05%, maker 0.02%. Market entries and stop exits pay taker; limit entries and TP exits pay maker.
- **Slippage:** 0.02% on market entries and stop exits.
- **Spread:** half of max(1 tick, 0.01%) on market entries and stop exits. Live entries use the actual ask or bid, so the spread is not counted twice.
- **Funding:** actual OKX funding history where it exists (OKX serves about the last 3 months). Before that, a conservative 0.01% per 8 h is charged.
  - The R:R gate also includes one expected funding interval.

## Market regime (1H, objective, in priority order)

1. **LOW_LIQUIDITY:** 24h quote volume < 5 M USDT, or < 35% of the 30-day median.
2. **HIGH_VOLATILITY:** ATR14 / close is at or above the 80th percentile of the previous 30 days (needs ≥ 240 h of history).
3. **BULL_TREND:** ADX14 ≥ 22, EMA20 > EMA50 and close > EMA50.
4. **BEAR_TREND:** the mirror of BULL_TREND.
5. **RANGING:** anything else.

## Signal lifecycle

`WATCH → CONFIRMED → WAITING FOR ENTRY → PAPER FILLED → TP HIT / SL HIT`, or `MISSED / INVALIDATED / EXPIRED / UNKNOWN`.

- TP reached before entry = **MISSED**. Invalidation before entry = **INVALIDATED**. Neither counts as a win or a loss.
- Only simulated fills count towards P&L. Unfilled opportunities are stored separately (`signals` and `events` tables in `data/bot.sqlite`).
- Live tracking replays closed 1m candles in order.
  - A fill and the TP inside the same 1m candle = **UNKNOWN**. So is the SL and the TP inside the same 1m candle.
- It never assumes you entered a real position.

## Risk rules

- Paper trading only. There is no martingale, no averaging down, no re-entry after a miss and no extra risk after losses.
- Each trade risks 0.25% (paper).
- **The paper session stops for the UK day after 3 losses or −1%, whichever comes first.** There is no daily trade quota.
- News: no feed is used, so every alert says **NEWS UNVERIFIED**.
  - Blackout windows go in `config.json` → `news_blackouts_uk` as UK local times. No entry alerts are sent inside them.

## Order flow — what is and isn't genuine

| Feature | Live bot | 12-month backtest |
|---|---|---|
| Aggressive buyer/seller volume, CVD | ✅ from the OKX `trades` stream (taker side), saved per minute to the `flow` table | ❌ OKX serves only recent taker data, so it is **not tested** |
| Open interest changes | Not used | ❌ recent history only, so it is **not tested** |
| Funding rate | ✅ in the cost model | ⚠️ about 3 months only, too few trades to test |
| Relative volume, VWAP, ATR, BTC direction, spread | ✅ | ✅ tested (report §7) |

Ordinary candle volume is never treated as buy/sell pressure.

## Files

| Path | Purpose |
|---|---|
| `bot.py` | The live alerts-only bot |
| `download.py` | Historical data downloader |
| `backtest.py` | Backtest simulation |
| `report.py` | Builds the report |
| `pe2/okx.py` | Public REST client (stdlib only) |
| `pe2/series.py` | Candles, swings, ATR/EMA/ADX, first-touch queries |
| `pe2/models.py` | Models A, B, C and the baseline (thresholds in `CFG`) |
| `pe2/execution.py` | Fill and exit simulation, costs |
| `pe2/regime.py` | Regime classifier |
| `pe2/live.py` | Scanner, WebSocket feed, tracker, Telegram, formats |
| `data/market.sqlite` | Market-data cache |
| `data/backtest.sqlite` | Backtest rows |
| `data/bot.sqlite` | Live signals, events and session state |
