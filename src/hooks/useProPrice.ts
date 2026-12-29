import { useEffect, useState } from 'react';
import { PRICES } from '@/lib/pricing';

let request: Promise<string> | null = null;

function loadPrice(): Promise<string> {
  request ??= fetch('/api/price')
    .then((response) => response.json())
    .then((data) => (typeof data.label === 'string' ? data.label : PRICES.usd.label))
    .catch(() => {
      request = null; // try again next time
      return PRICES.usd.label;
    });
  return request;
}

/** The Pro price in the visitor's currency, or null until it's known. */
export function useProPrice(): string | null {
  const [price, setPrice] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void loadPrice().then((label) => active && setPrice(label));
    return () => {
      active = false;
    };
  }, []);
  return price;
}
