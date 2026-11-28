import { createContext, useContext, useEffect, useState } from 'react';
import { baseCurrency, estimateCurrencies, rateRefreshMs } from '../shared/currency.js';
import { api } from './catalog.jsx';

const Currency = createContext(null);
const codes = [baseCurrency, ...estimateCurrencies];
const storageKey = 'meem-currency';
const formatters = Object.fromEntries(codes.map(code => [code, new Intl.NumberFormat(undefined, {
  style: 'currency', currency: code, currencyDisplay: 'code',
  minimumFractionDigits: code === baseCurrency ? 0 : 2, maximumFractionDigits: code === baseCurrency ? 0 : 2
})]));
const rateDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

function savedCurrency() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (codes.includes(saved)) return saved;
  } catch { /* The selector still works when browser storage is blocked. */ }
  return baseCurrency;
}

export function CurrencyProvider({ children }) {
  const [currency, setCurrency] = useState(savedCurrency);
  const [rates, setRates] = useState(null);
  const showEstimates = currency !== baseCurrency;
  useEffect(() => {
    if (!showEstimates) return;
    let active = true;
    let timer;
    async function refresh() {
      const snapshot = await api('exchange-rates').catch(() => null);
      if (!active) return;
      setRates(snapshot?.rates ?? {});
      timer = setTimeout(refresh, snapshot ? rateRefreshMs : 5 * 60 * 1000);
    }
    refresh();
    return () => { active = false; clearTimeout(timer); };
  }, [showEstimates]);

  function chooseCurrency(code) {
    if (!codes.includes(code)) return;
    setCurrency(code);
    if (code === baseCurrency) setRates(null);
    try { localStorage.setItem(storageKey, code); }
    catch { /* Keep the choice for this visit. */ }
  }
  return <Currency.Provider value={{ currency, chooseCurrency, rates }}>{children}</Currency.Provider>;
}

export function CurrencySelect({ className }) {
  const { currency, chooseCurrency } = useContext(Currency);
  return <label className={className}>Currency <select value={currency} onChange={e => chooseCurrency(e.target.value)}>
    {codes.map(code => <option key={code}>{code}</option>)}
  </select></label>;
}

export function Money({ value }) {
  const { currency, rates } = useContext(Currency);
  const amount = Number(String(value).replaceAll(',', ''));
  const official = formatters[baseCurrency].format(amount);
  if (currency === baseCurrency) return official;

  const quote = rates?.[currency];
  if (!quote) return <>{official}<span className="fee-note">{rates ? 'Official fee · estimate unavailable' : 'Official fee · loading estimate…'}</span></>;
  return <>{formatters[currency].format(amount * quote.rate)}
    <span className="fee-note">Estimate from {official} · rate <time dateTime={quote.date}>{rateDate.format(new Date(quote.date))}</time></span>
  </>;
}
