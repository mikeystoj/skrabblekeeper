import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const create = vi.fn();
vi.mock('@/lib/stripe', () => ({ getStripe: () => ({ checkout: { sessions: { create } } }) }));

import { POST } from '../route';
import { GET } from '../../price/route';

const headers = (country?: string): Record<string, string> => (country ? { 'x-vercel-ip-country': country } : {});

async function checkout(country?: string, extra = {}) {
  await POST(
    new NextRequest('http://localhost/api/checkout', {
      method: 'POST',
      headers: headers(country),
      body: JSON.stringify({ email: 'buyer@example.com', ...extra }),
    })
  );
  const { currency, unit_amount } = create.mock.calls[0][0].line_items[0].price_data;
  return [currency, unit_amount];
}

describe('checkout currency', () => {
  beforeEach(() => {
    create.mockReset().mockResolvedValue({ url: 'https://checkout.stripe.com/x' });
  });

  it.each([
    ['AU', 'aud', 1500, 'A$15'],
    ['CA', 'cad', 1500, 'C$15'],
    ['FR', 'eur', 1000, '€10'],
    ['GB', 'gbp', 1000, '£10'],
    ['US', 'usd', 1000, '$10'],
    [undefined, 'usd', 1000, '$10'],
  ])('shows and charges the same price in %s', async (country, currency, amount, label) => {
    expect(await checkout(country)).toEqual([currency, amount]);
    const shown = await GET(new NextRequest('http://localhost/api/price', { headers: headers(country) }));
    expect(await shown.json()).toEqual({ label });
  });

  it('ignores a price or currency sent by the browser', async () => {
    expect(await checkout('AU', { currency: 'usd', amount: 1 })).toEqual(['aud', 1500]);
  });
});
