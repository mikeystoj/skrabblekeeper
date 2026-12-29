/**
 * What Keeper Pro costs on the website: one fixed price per currency, picked from the
 * visitor's country. Chosen by hand; they don't move with the exchange rate.
 * The phone apps don't use these: Apple and Google show their own local prices.
 */
export const PRICES = {
  usd: { amount: 1000, label: '$10' }, // amounts are in cents/pence, as Stripe expects
  aud: { amount: 1500, label: 'A$15' },
  cad: { amount: 1500, label: 'C$15' },
  eur: { amount: 1000, label: '€10' },
  gbp: { amount: 1000, label: '£10' },
} as const;

export type Currency = keyof typeof PRICES;

const COUNTRIES: Record<Exclude<Currency, 'usd'>, string> = {
  aud: 'AU CC CX NF',
  cad: 'CA',
  // Eurozone, French territories that use the euro, and other countries that adopted it
  eur: 'AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK AX BL GF GP MF MQ PM RE YT AD MC ME SM VA XK',
  gbp: 'GB GG IM JE',
};

const CURRENCY_BY_COUNTRY = new Map(
  Object.entries(COUNTRIES).flatMap(([currency, codes]) =>
    codes.split(' ').map((code) => [code, currency as Currency] as const)
  )
);

export interface ProPrice {
  currency: Currency;
  amount: number;
  label: string;
}

/** `country` is a two-letter code. Unknown and unlisted countries pay in US dollars. */
export function priceForCountry(country: string | null | undefined): ProPrice {
  const code = country?.toUpperCase();
  const currency = (code && CURRENCY_BY_COUNTRY.get(code)) || 'usd';
  const { amount, label } = PRICES[currency];
  // A bare "$" could be read as local dollars in, say, New Zealand
  const abroad = currency === 'usd' && code && code !== 'US';
  return { currency, amount, label: abroad ? `US${label}` : label };
}

/** Vercel adds the visitor's country to every request; it's absent when running locally. */
export function priceForRequest(request: Request): ProPrice {
  return priceForCountry(request.headers.get('x-vercel-ip-country'));
}
