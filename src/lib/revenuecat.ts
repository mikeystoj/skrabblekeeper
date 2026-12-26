export const LIFETIME_PRODUCT_ID = 'skrabble_keeper_pro_lifetime';
export const PRO_ENTITLEMENT = 'pro';

export interface LifetimePurchase {
  storeTransactionId: string;
  store: 'app_store' | 'play_store';
  sandbox: boolean;
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

// Never throws: any unexpected shape yields null.
export function findLifetimePurchase(subscriberResponse: unknown, now: Date): LifetimePurchase | null {
  try {
    if (!isObj(subscriberResponse) || !isObj(subscriberResponse.subscriber)) return null;
    const subscriber = subscriberResponse.subscriber;

    const entitlements = subscriber.entitlements;
    if (!isObj(entitlements) || !isObj(entitlements[PRO_ENTITLEMENT])) return null;
    const expires = entitlements[PRO_ENTITLEMENT].expires_date;
    if (expires !== null && expires !== undefined) {
      const t = typeof expires === 'string' ? Date.parse(expires) : NaN;
      if (Number.isNaN(t) || t <= now.getTime()) return null;
    }

    const nonSubs = subscriber.non_subscriptions;
    if (!isObj(nonSubs)) return null;
    const entries = nonSubs[LIFETIME_PRODUCT_ID];
    if (!Array.isArray(entries)) return null;

    let best: { time: number; purchase: LifetimePurchase } | null = null;
    for (const e of entries) {
      if (!isObj(e)) continue;
      const id = e.store_transaction_id;
      if (typeof id !== 'string' || !id) continue;
      if (e.store !== 'app_store' && e.store !== 'play_store') continue;
      const parsed = typeof e.purchase_date === 'string' ? Date.parse(e.purchase_date) : NaN;
      const time = Number.isNaN(parsed) ? Infinity : parsed;
      if (!best || time < best.time) {
        best = { time, purchase: { storeTransactionId: id, store: e.store, sandbox: e.is_sandbox === true } };
      }
    }
    return best?.purchase ?? null;
  } catch {
    return null;
  }
}

export async function fetchSubscriber(appUserId: string, secretKey: string): Promise<unknown> {
  const res = await fetch(
    `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(appUserId)}`,
    { headers: { Authorization: `Bearer ${secretKey}`, 'Content-Type': 'application/json' }, cache: 'no-store' },
  );
  // An unknown app user has no purchases: treat as "nothing found", not a failure
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`RevenueCat responded ${res.status}`);
  return res.json();
}
