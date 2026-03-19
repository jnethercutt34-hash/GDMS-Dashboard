// Yahoo Finance — defense sector equities (local use only)
import { safeFetch } from '../utils/fetch.mjs';

const SYMBOLS = ['GD', 'LMT', 'NOC', 'RTX', 'BA', 'RKLB', 'KTOS', 'BWXT', 'LDOS', 'BAH', 'ITA', 'XAR'];
const BASE = 'https://query1.finance.yahoo.com/v8/finance/chart';

export async function fetchStocks() {
  const results = await Promise.allSettled(
    SYMBOLS.map(sym =>
      safeFetch(`${BASE}/${sym}?interval=1d&range=5d`).then(data => ({ sym, data }))
    )
  );

  const stocks = [];
  for (const r of results) {
    if (r.status !== 'fulfilled' || r.value?.data?.error) continue;
    const { sym, data } = r.value;
    try {
      const meta = data?.chart?.result?.[0]?.meta;
      const closes = data?.chart?.result?.[0]?.indicators?.quote?.[0]?.close || [];
      if (!meta) continue;
      const price = meta.regularMarketPrice || closes[closes.length - 1] || 0;
      const prev = meta.chartPreviousClose || closes[closes.length - 2] || price;
      const change = price - prev;
      const changePct = prev ? (change / prev) * 100 : 0;
      stocks.push({
        ticker: sym,
        price: Math.round(price * 100) / 100,
        change: Math.round(change * 100) / 100,
        changePct: Math.round(changePct * 100) / 100,
        sparkline: closes.filter(Boolean).map(v => Math.round(v * 100) / 100),
      });
    } catch { /* skip bad entry */ }
  }

  return { stocks, source: 'finance.yahoo.com' };
}
