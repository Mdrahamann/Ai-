# Binance USDT-perp first-pullback paper analyst

When the user types **"scan now"**, run the scanner and relay its report. Nothing else is needed.

```bash
python3 trend_pullback/scan.py --exchange okx --chart trend_pullback/charts/latest.svg
```

The default data source is OKX USDT-margined perpetuals (`www.okx.com` public API), because Binance returns HTTP 451 here. Label every price with its exchange. Show the chart of the strongest idea, rendered to PNG.

- Reuse `trend_pullback/scan.py` as is. Do not rewrite it per scan. Change it only to fix a proven bug, and only if the user agrees.
- Do not read, import or modify any other trading project, skill, journal, watchlist or saved scan. Fresh public candles only.
- No Telegram, background monitoring, scheduled scans, order placement, account keys or paid services. Paper trades only.
- Reply under 150 words. No coding updates, commit reminders or forced signals. Relay the script's output faithfully: UK time, candle source, coverage ("N/50 checked"), at most two ideas (strongest first), or its one-sentence "nothing qualifies" line with actual counts.
- If the script prints `DATA UNAVAILABLE`, report it with the reason and stop. Never report missing data as "no setup".
- Use `--verbose` only to debug, never in the routine reply.

## Market data
- Universe: active (`TRADING`) Binance USDT-M `PERPETUAL` contracts with USDT quote, ranked by 24h quote volume; top 50, checked for both longs and shorts.
- Source: official public Binance Futures REST API (`fapi.binance.com`): `exchangeInfo` (tick size), `ticker/24hr` (ranking), `klines` 1h/15m/5m (completed candles only, close time ≤ Binance server time), `ticker/bookTicker` (timestamped bid/ask).
- The source is checked once (ping, server time, exchangeInfo, 24h tickers) before fetching charts.
- Another provider (e.g. TradingView) is acceptable only if it verifiably serves the exact Binance perpetual contract, timeframe and candle timestamps through a permitted access method. Never use spot prices, another exchange's contract, or a rankings-page percentage to confirm an entry.
- No news feed is used: every report carries **NEWS UNVERIFIED**.

## Strategy: trend continuation on the first pullback (LONG; SHORT mirrors)
- Swing high: a candle whose high is above the highs of the two candles on each side. It becomes known when the second candle to its right closes. Swing low is the reverse.
1. **1H trend:** the latest two confirmed 1H swing highs are rising, and the latest two confirmed 1H swing lows are rising.
2. **15m breakout:** a completed 15m candle closes above the most recent swing high already confirmed before that candle opened. A wick alone does not count. That swing price is the breakout level. Only the latest breakout is used.
3. **First pullback:** the first 5m candle opening at or after the breakout candle's close whose low touches the level. The breakout candle never counts. A 15m close back below the level before entry cancels the setup.
4. **Confirmation:** the first confirmed 5m swing high (lower high) whose pivot is at or after the retest. Its price is frozen once known. A later 5m candle must close above it. Until then the report says "5m trigger not formed yet" or "Wait for a 5m close above [price]".
5. **Stop:** one exchange tick below the lowest low from the retest through the confirming candle. **Target:** the nearest confirmed, untouched (never traded through since it formed) 15m or 1H swing high above entry. No target means skip. The target is never extended.
- **SHORT:** lower 1H highs and lows; a 15m close below a confirmed swing low; the first bounce up to it; a 15m close back above it cancels; freeze the first confirmed 5m higher low; enter on a later 5m close below it; stop one tick above the bounce high; target the nearest untouched swing low below.
- **Expiry:** 4 hours from the breakout candle's close. One first-pullback attempt per breakout. The whole sequence is rebuilt from raw candles on every scan, so a second retest or an old confirmation can never appear as a fresh entry.
- The setup is also void if the stop or target trades after confirmation. No liquidity sweep, order block or FVG is required.

## Entry check and labels
- **PAPER ENTRY NOW:** within 5 minutes of the confirming 5m close; setup valid; target untouched; bid/ask timestamp no older than 15 s; the ask (long) or bid (short) is at or better than the worst fill and gives net R:R ≥ 2.0.
- **MISSED:** the live quote is beyond the worst acceptable fill.
- **CONFIRMED — QUOTE UNVERIFIED:** confirmed within 5 min, but no fresh timestamped quote. R:R uses the confirming close.
- **WATCH:** breakout live, confirmation not yet. Unknown prices are shown as "pending". WATCH ideas where 2:1 is already impossible at the trigger price are dropped.
- Confirmations older than 5 minutes are not re-offered.

## Cost assumptions (paper)
- Fees: 0.05% taker on entry and on exit, for both stop and target exits (Binance standard non-VIP taker; conservative).
- Slippage: 0.02% of price on the market entry and 0.02% on the stop exit. None on the target exit.
- Spread: counted once, by pricing entry at the live ask for a long or bid for a short. It is not added again.
- Net reward = |TP − E| − fee·(E + TP) − slip·E. Net risk = |E − SL| + fee·(E + SL) + slip·(E + SL).
- Worst fill is the highest long or lowest short entry that still gives net R:R = 2.0, rounded to tick in the safe direction.

## Report format
```
SYMBOL | EXCHANGE | LONG/SHORT | STATUS
1H trend:
15m breakout price:
5m confirmation: "Wait for a 5m candle to close above/below [price]" or "5m closed at [price] at [UK time]."
Entry range:
Stop loss:
Take profit:
Net reward-to-risk:
Cancel if:
```
A WATCH also gets a one-sentence next condition. Unknown prices read "pending". OKX 24h quote volume = volCcy24h × last price.

## Environment note
From Anthropic's cloud containers, Binance currently returns HTTP 451 (restricted location). Binance's terms forbid getting around that. Run scans from a session on the user's own computer, where Binance is reachable, or from a permitted exact-contract provider.
