import { describe, it, expect } from 'vitest';
import { findLifetimePurchase } from '../revenuecat';

const now = new Date('2026-12-07T00:00:00Z');
const purchase = (id: string, date: string, store = 'app_store') => ({
  id,
  store_transaction_id: id,
  purchase_date: date,
  store,
});
const sub = (opts: { expires?: string | null; entitlement?: boolean; purchases?: unknown[] }) => ({
  subscriber: {
    entitlements: opts.entitlement === false ? {} : { pro: { expires_date: opts.expires ?? null } },
    non_subscriptions: { skrabble_keeper_pro_lifetime: opts.purchases ?? [] },
  },
});

describe('findLifetimePurchase', () => {
  it('returns the transaction for an active entitlement', () => {
    const r = findLifetimePurchase(sub({ purchases: [purchase('T1', '2026-01-01T00:00:00Z')] }), now);
    expect(r).toEqual({ storeTransactionId: 'T1', store: 'app_store', sandbox: false });
  });
  it('flags a sandbox purchase', () => {
    const p = { ...purchase('T1', '2026-01-01T00:00:00Z'), is_sandbox: true };
    expect(findLifetimePurchase(sub({ purchases: [p] }), now)?.sandbox).toBe(true);
  });
  it('returns the earliest of two purchases', () => {
    const r = findLifetimePurchase(
      sub({ purchases: [purchase('T2', '2026-03-01T00:00:00Z', 'play_store'), purchase('T1', '2026-01-01T00:00:00Z')] }),
      now,
    );
    expect(r?.storeTransactionId).toBe('T1');
  });
  it('returns null without entitlement', () => {
    expect(findLifetimePurchase(sub({ entitlement: false, purchases: [purchase('T1', '2026-01-01T00:00:00Z')] }), now)).toBeNull();
  });
  it('returns null when expired', () => {
    expect(findLifetimePurchase(sub({ expires: '2026-06-01T00:00:00Z', purchases: [purchase('T1', '2026-01-01T00:00:00Z')] }), now)).toBeNull();
  });
  it('accepts a future expiry', () => {
    expect(findLifetimePurchase(sub({ expires: '2027-06-01T00:00:00Z', purchases: [purchase('T1', '2026-01-01T00:00:00Z')] }), now)).not.toBeNull();
  });
  it('returns null for an unknown store', () => {
    expect(findLifetimePurchase(sub({ purchases: [purchase('T1', '2026-01-01T00:00:00Z', 'stripe')] }), now)).toBeNull();
  });
  it('returns null with no purchases', () => {
    expect(findLifetimePurchase(sub({ purchases: [] }), now)).toBeNull();
  });
  it('never throws on garbage', () => {
    for (const g of [null, undefined, {}, 5, 'x', [], { subscriber: null }, { subscriber: { entitlements: { pro: null }, non_subscriptions: 3 } }, { subscriber: { entitlements: { pro: {} }, non_subscriptions: { skrabble_keeper_pro_lifetime: [null, 4, {}] } } }]) {
      expect(findLifetimePurchase(g, now)).toBeNull();
    }
  });
});
