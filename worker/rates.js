import { baseCurrency, estimateCurrencies, rateRefreshMs } from '../shared/currency.js';

const endpoint = `https://api.frankfurter.dev/v2/rates?base=${baseCurrency}&quotes=${estimateCurrencies.join(',')}`;
const day = 24 * 60 * 60 * 1000;

async function fetchRates() {
  try {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return {};
    const rows = await response.json();
    if (!Array.isArray(rows)) return {};

    const now = Date.now();
    const rates = {};
    for (const row of rows) {
      if (row?.base !== baseCurrency || !estimateCurrencies.includes(row.quote) || !Number.isFinite(row.rate) || row.rate <= 0) continue;
      const date = Date.parse(`${row.date}T00:00:00Z`);
      if (!(date >= now - 7 * day && date < now + day) || new Date(date).toISOString().slice(0, 10) !== row.date) continue;
      rates[row.quote] = { rate: row.rate, date: row.date };
    }
    return rates;
  } catch {
    return {};
  }
}

export async function exchangeRates(url, ctx) {
  const cache = globalThis.caches?.default;
  const key = new URL('/api/exchange-rates', url).href;
  const cached = cache && await cache.match(key).catch(() => undefined);
  if (cached) return cached;

  const rates = await fetchRates();
  if (!Object.keys(rates).length) {
    return Response.json({ error: 'Currency estimates are temporarily unavailable.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
  const response = Response.json({ base: baseCurrency, rates }, { headers: { 'Cache-Control': `public, max-age=${rateRefreshMs / 1000}` } });
  if (cache) ctx.waitUntil(cache.put(key, response.clone()).catch(error => console.warn('Could not cache exchange rates:', error.message)));
  return response;
}
