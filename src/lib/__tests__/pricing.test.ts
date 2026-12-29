import { describe, expect, it } from 'vitest';
import { priceForCountry } from '../pricing';

describe('priceForCountry', () => {
  it.each([
    ['US', 'usd', 1000, '$10'],
    ['AU', 'aud', 1500, 'A$15'],
    ['CA', 'cad', 1500, 'C$15'],
    ['GB', 'gbp', 1000, '£10'],
    ['DE', 'eur', 1000, '€10'],
    ['IE', 'eur', 1000, '€10'],
    ['fr', 'eur', 1000, '€10'],
  ])('charges %s in %s', (country, currency, amount, label) => {
    expect(priceForCountry(country)).toEqual({ currency, amount, label });
  });

  it('uses US dollars elsewhere, and says so', () => {
    expect(priceForCountry('NZ')).toEqual({ currency: 'usd', amount: 1000, label: 'US$10' });
    // In the EU but not on the euro
    expect(priceForCountry('SE').currency).toBe('usd');
  });

  it('uses US dollars when the country is unknown', () => {
    expect(priceForCountry(null)).toEqual({ currency: 'usd', amount: 1000, label: '$10' });
  });
});
