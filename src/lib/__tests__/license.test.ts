import { describe, it, expect, vi, beforeEach } from 'vitest';

const insert = vi.fn();
vi.mock('../supabase', () => ({
  getSupabaseAdmin: () => ({ from: () => ({ insert }) }),
}));

import { storeLicenseKey } from '../license';

beforeEach(() => {
  insert.mockReset();
  insert.mockResolvedValue({ error: null });
});

describe('storeLicenseKey', () => {
  it('omits source and store_transaction_id for Stripe rows (pre-migration safe)', async () => {
    await storeLicenseKey('SK-A', { email: 'a@b.c', createdAt: 't', stripePaymentId: 'pi_1' });
    const payload = insert.mock.calls[0][0];
    expect(payload).not.toHaveProperty('source');
    expect(payload).not.toHaveProperty('store_transaction_id');
    expect(payload.stripe_payment_id).toBe('pi_1');
  });

  it('includes source and store_transaction_id for app store rows', async () => {
    await storeLicenseKey('SK-B', { email: null, createdAt: 't', source: 'app_store', storeTransactionId: 'TX1' });
    expect(insert.mock.calls[0][0]).toMatchObject({ source: 'app_store', store_transaction_id: 'TX1' });
  });
});
