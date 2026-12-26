import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/revenuecat', async (orig) => ({
  ...(await orig<typeof import('@/lib/revenuecat')>()),
  fetchSubscriber: vi.fn(),
}));
vi.mock('@/lib/license', () => ({
  generateLicenseKey: vi.fn(() => 'SK-NEW0-NEW0-NEW0'),
  storeLicenseKey: vi.fn(),
  getLicenseByStoreTransaction: vi.fn(),
}));

vi.mock('@/lib/email', () => ({ sendSaleAlert: vi.fn() }));
vi.mock('next/server', async (orig) => ({
  ...(await orig<typeof import('next/server')>()),
  after: (task: () => unknown) => task(),
}));

import { POST } from '../route';
import { fetchSubscriber } from '@/lib/revenuecat';
import { storeLicenseKey, getLicenseByStoreTransaction } from '@/lib/license';
import { sendSaleAlert } from '@/lib/email';

const activeSub = {
  subscriber: {
    entitlements: { pro: { expires_date: null } },
    non_subscriptions: {
      skrabble_keeper_pro_lifetime: [
        { store_transaction_id: 'TX1', purchase_date: '2026-01-01T00:00:00Z', store: 'app_store' },
      ],
    },
  },
};

const req = (body: unknown) =>
  new Request('http://x/api/app-license', { method: 'POST', body: JSON.stringify(body) }) as never;

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  process.env.REVENUECAT_SECRET_API_KEY = 'sk_test';
  vi.mocked(fetchSubscriber).mockResolvedValue(activeSub);
  vi.mocked(getLicenseByStoreTransaction).mockResolvedValue(null);
});

describe('POST /api/app-license', () => {
  it('400 without appUserId', async () => {
    const res = await POST(req({}));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'appUserId is required' });
  });
  it('403 without an active purchase', async () => {
    vi.mocked(fetchSubscriber).mockResolvedValue({ subscriber: { entitlements: {}, non_subscriptions: {} } });
    const res = await POST(req({ appUserId: 'u1' }));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: 'No active Pro purchase' });
  });
  it('403 when RevenueCat has no subscriber (fetchSubscriber returns null)', async () => {
    vi.mocked(fetchSubscriber).mockResolvedValue(null);
    const res = await POST(req({ appUserId: 'u1' }));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: 'No active Pro purchase' });
  });
  it('returns the existing key without storing', async () => {
    vi.mocked(getLicenseByStoreTransaction).mockResolvedValue('SK-OLD0-OLD0-OLD0');
    const res = await POST(req({ appUserId: 'u1' }));
    expect(await res.json()).toEqual({ licenseKey: 'SK-OLD0-OLD0-OLD0' });
    expect(getLicenseByStoreTransaction).toHaveBeenCalledWith('TX1');
    expect(storeLicenseKey).not.toHaveBeenCalled();
    expect(sendSaleAlert).not.toHaveBeenCalled();
  });
  it('stores a new license for a new transaction', async () => {
    const res = await POST(req({ appUserId: 'u1' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ licenseKey: 'SK-NEW0-NEW0-NEW0' });
    expect(storeLicenseKey).toHaveBeenCalledTimes(1);
    expect(vi.mocked(storeLicenseKey).mock.calls[0][0]).toBe('SK-NEW0-NEW0-NEW0');
    expect(vi.mocked(storeLicenseKey).mock.calls[0][1]).toMatchObject({
      source: 'app_store',
      email: null,
      storeTransactionId: 'TX1',
    });
    expect(sendSaleAlert).toHaveBeenCalledTimes(1);
    expect(sendSaleAlert).toHaveBeenCalledWith({
      source: 'App Store',
      email: null,
      reference: 'TX1',
      test: false,
    });
  });
  it('on a unique violation re-reads and returns the winner key', async () => {
    vi.mocked(getLicenseByStoreTransaction)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce('SK-WIN0-WIN0-WIN0');
    vi.mocked(storeLicenseKey).mockRejectedValue(Object.assign(new Error('dup'), { code: '23505' }));
    const res = await POST(req({ appUserId: 'u1' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ licenseKey: 'SK-WIN0-WIN0-WIN0' });
    expect(sendSaleAlert).not.toHaveBeenCalled();
  });
  it('500 on other store errors', async () => {
    vi.mocked(storeLicenseKey).mockRejectedValue(new Error('boom'));
    const res = await POST(req({ appUserId: 'u1' }));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Failed to issue license' });
  });
  it('500 when fetchSubscriber throws', async () => {
    vi.mocked(fetchSubscriber).mockRejectedValue(new Error('rc down'));
    const res = await POST(req({ appUserId: 'u1' }));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Failed to issue license' });
  });
});
