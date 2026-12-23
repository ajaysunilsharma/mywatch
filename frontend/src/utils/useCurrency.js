import { useState, useEffect } from 'react';
import { getCurrency, setCurrency as persistCurrency } from './nlFilterParser';

export function useCurrency() {
  const [currency, setCurrencyState] = useState(getCurrency);

  useEffect(() => {
    const onChange = (e) => setCurrencyState(e.detail || getCurrency());
    window.addEventListener('apexdial:currency-change', onChange);
    return () => window.removeEventListener('apexdial:currency-change', onChange);
  }, []);

  const setCurrency = (next) => {
    persistCurrency(next);
    setCurrencyState(next);
  };

  return [currency, setCurrency];
}
