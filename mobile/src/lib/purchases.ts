// RevenueCat wrapper for the one-time Pro purchase. Every function resolves (never throws)
// so a store or network problem can't break the game.
import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';
import { getTranslations, type Translations } from '@shared/i18n';
import { appLicense } from '@/lib/api';
import type { LicenseSource } from '@/lib/storage';

const ENTITLEMENT = 'pro';
const OFFERING = 'default';

export type PurchaseOutcome =
  | { kind: 'success'; appUserId: string }
  | { kind: 'cancelled' }
  | { kind: 'pending' }
  | { kind: 'error'; message: string };

let configured = false;
let attempted = false;

/** The license source for a key bought in this platform's store. */
export function platformLicenseSource(): LicenseSource {
  return Platform.OS === 'ios' ? 'app_store' : 'play_store';
}

/** Configure the SDK once, with RevenueCat's anonymous app user ID. Safe without a key. */
export function configurePurchases(): void {
  if (configured || attempted) return;
  attempted = true;
  // Dotted access so Expo inlines the public values at build time.
  const apiKey =
    Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_RC_IOS_KEY : process.env.EXPO_PUBLIC_RC_ANDROID_KEY;
  if (!apiKey) {
    console.warn('RevenueCat API key missing: in-app purchases are disabled.');
    return;
  }
  try {
    Purchases.configure({ apiKey });
    configured = true;
  } catch (error) {
    console.warn('Failed to configure RevenueCat:', error);
  }
}

// Every SDK call goes through this, so call order (provider vs. modal effects) never matters.
function ready(): boolean {
  configurePurchases();
  return configured;
}

function proUserId(info: CustomerInfo | null | undefined): string | null {
  if (!info?.entitlements?.active?.[ENTITLEMENT]) return null;
  return info.originalAppUserId;
}

/** The lifetime package from the `default` offering, with its localized store price. */
export async function getProPackage(): Promise<{ priceString: string; pkg: PurchasesPackage } | null> {
  if (!ready()) return null;
  try {
    const offerings = await Purchases.getOfferings();
    const offering = offerings.all?.[OFFERING] ?? offerings.current;
    const pkg =
      offering?.lifetime ?? offering?.availablePackages?.find((p) => p.packageType === 'LIFETIME') ?? null;
    if (!pkg) return null;
    return { priceString: pkg.product.priceString, pkg };
  } catch (error) {
    console.warn('Failed to load offerings:', error);
    return null;
  }
}

function errorOutcome(error: unknown): PurchaseOutcome {
  const e = (error ?? {}) as { userCancelled?: boolean | null; code?: string; message?: string };
  if (e.userCancelled || e.code === Purchases.PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) {
    return { kind: 'cancelled' };
  }
  if (e.code === Purchases.PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR) return { kind: 'pending' };
  return { kind: 'error', message: typeof e.message === 'string' ? e.message : 'Purchase failed' };
}

export async function buyPro(pkg: PurchasesPackage): Promise<PurchaseOutcome> {
  if (!ready()) return { kind: 'error', message: 'Purchases not configured' };
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    const appUserId = proUserId(customerInfo);
    return appUserId ? { kind: 'success', appUserId } : { kind: 'error', message: 'Entitlement not active' };
  } catch (error) {
    // The store already owns it (e.g. Android retry after a failed key sync): restore instead.
    if ((error as { code?: string } | null)?.code === Purchases.PURCHASES_ERROR_CODE.PRODUCT_ALREADY_PURCHASED_ERROR) {
      const restored = await restorePro();
      return restored.kind === 'none' ? { kind: 'error', message: 'Already purchased, nothing to restore' } : restored;
    }
    return errorOutcome(error);
  }
}

export async function restorePro(): Promise<PurchaseOutcome | { kind: 'none' }> {
  if (!ready()) return { kind: 'error', message: 'Purchases not configured' };
  try {
    const info = await Purchases.restorePurchases();
    const appUserId = proUserId(info);
    return appUserId ? { kind: 'success', appUserId } : { kind: 'none' };
  } catch (error) {
    return errorOutcome(error);
  }
}

export async function hasProEntitlement(): Promise<{ active: boolean; appUserId: string }> {
  if (!ready()) return { active: false, appUserId: '' };
  try {
    const info = await Purchases.getCustomerInfo();
    const appUserId = proUserId(info);
    return { active: !!appUserId, appUserId: appUserId ?? info.originalAppUserId ?? '' };
  } catch (error) {
    console.warn('Failed to read customer info:', error);
    return { active: false, appUserId: '' };
  }
}

/**
 * Calls `cb(appUserId)` whenever RevenueCat reports the pro entitlement active while the app
 * runs (e.g. an Ask to Buy purchase approved later). Returns an unsubscribe function.
 */
export function onProEntitlement(cb: (appUserId: string) => void): () => void {
  if (!ready()) return () => {};
  const listener = (info: CustomerInfo) => {
    const appUserId = proUserId(info);
    if (appUserId) cb(appUserId);
  };
  try {
    Purchases.addCustomerInfoUpdateListener(listener);
  } catch (error) {
    console.warn('Failed to add customer info listener:', error);
    return () => {};
  }
  return () => {
    try {
      Purchases.removeCustomerInfoUpdateListener(listener);
    } catch {
      // ignore
    }
  };
}

/** Exchange a verified store purchase for an `SK-` license key from our server. */
export async function syncLicense(
  appUserId: string,
  app: Translations['app'] = getTranslations('en').app,
): Promise<{ licenseKey: string } | { error: string }> {
  const res = await appLicense(appUserId);
  if (res.licenseKey) return { licenseKey: res.licenseKey };
  if (res.status === 403) return { error: app.noPurchaseToRestore };
  if (res.status === 0) return { error: app.offline };
  return { error: app.purchaseFailed };
}
