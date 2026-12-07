import Purchases, { type PurchasesPackage } from 'react-native-purchases';
import { getTranslations } from '@shared/i18n';
import { appLicense } from '@/lib/api';
import {
  buyPro,
  configurePurchases,
  getProPackage,
  hasProEntitlement,
  onProEntitlement,
  restorePro,
  syncLicense,
} from '@/lib/purchases';

jest.mock('@/lib/api', () => ({ appLicense: jest.fn() }));

const en = getTranslations('en');
const mocked = Purchases as jest.Mocked<typeof Purchases>;
const mockedAppLicense = appLicense as jest.MockedFunction<typeof appLicense>;
const pkg = { identifier: '$rc_lifetime', product: { priceString: '$9.99' } } as unknown as PurchasesPackage;
const proInfo = { originalAppUserId: '$RCAnonymousID:abc', entitlements: { active: { pro: { isActive: true } } } };

beforeEach(() => {
  jest.clearAllMocks();
});

describe('configurePurchases', () => {
  it('configures the SDK once with the platform key', () => {
    configurePurchases();
    configurePurchases();
    expect(mocked.configure).toHaveBeenCalledTimes(1);
    expect(mocked.configure).toHaveBeenCalledWith({ apiKey: 'appl_test' });
  });
});

describe('getProPackage', () => {
  it('returns the lifetime package of the default offering with its store price', async () => {
    const result = await getProPackage();
    expect(result?.priceString).toBe('$9.99');
    expect(result?.pkg.identifier).toBe('$rc_lifetime');
  });

  it('returns null when offerings fail to load', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mocked.getOfferings.mockRejectedValueOnce(new Error('offline'));
    expect(await getProPackage()).toBeNull();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('buyPro', () => {
  it('maps a user cancel to cancelled', async () => {
    mocked.purchasePackage.mockRejectedValueOnce({ userCancelled: true, code: '1', message: 'cancelled' });
    expect(await buyPro(pkg)).toEqual({ kind: 'cancelled' });
  });

  it('maps the pending error code to pending', async () => {
    mocked.purchasePackage.mockRejectedValueOnce({
      userCancelled: false,
      code: Purchases.PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR,
      message: 'pending',
    });
    expect(await buyPro(pkg)).toEqual({ kind: 'pending' });
  });

  it('returns success with the app user ID when the pro entitlement is active', async () => {
    mocked.purchasePackage.mockResolvedValueOnce({ customerInfo: proInfo } as never);
    expect(await buyPro(pkg)).toEqual({ kind: 'success', appUserId: '$RCAnonymousID:abc' });
  });

  it('runs the restore path when the store says the product is already purchased', async () => {
    mocked.purchasePackage.mockRejectedValueOnce({ userCancelled: false, code: '6', message: 'already owned' });
    mocked.restorePurchases.mockResolvedValueOnce(proInfo as never);
    expect(await buyPro(pkg)).toEqual({ kind: 'success', appUserId: '$RCAnonymousID:abc' });
    expect(mocked.restorePurchases).toHaveBeenCalledTimes(1);
  });

  it('returns an error for other failures', async () => {
    mocked.purchasePackage.mockRejectedValueOnce({ userCancelled: false, code: '2', message: 'store problem' });
    expect(await buyPro(pkg)).toEqual({ kind: 'error', message: 'store problem' });
  });
});

describe('restorePro', () => {
  it('returns success when the restored customer has pro', async () => {
    mocked.restorePurchases.mockResolvedValueOnce(proInfo as never);
    expect(await restorePro()).toEqual({ kind: 'success', appUserId: '$RCAnonymousID:abc' });
  });

  it('returns none when nothing is restored', async () => {
    expect(await restorePro()).toEqual({ kind: 'none' });
  });
});

describe('hasProEntitlement', () => {
  it('reports the entitlement and app user ID', async () => {
    mocked.getCustomerInfo.mockResolvedValueOnce(proInfo as never);
    expect(await hasProEntitlement()).toEqual({ active: true, appUserId: '$RCAnonymousID:abc' });
  });

  it('is inactive when the SDK throws', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mocked.getCustomerInfo.mockRejectedValueOnce(new Error('boom'));
    expect((await hasProEntitlement()).active).toBe(false);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('onProEntitlement', () => {
  it('calls back only for an active pro entitlement and unsubscribes', () => {
    const cb = jest.fn();
    const off = onProEntitlement(cb);
    const listener = mocked.addCustomerInfoUpdateListener.mock.calls[0][0];
    listener({ originalAppUserId: 'x', entitlements: { active: {} } } as never);
    listener(proInfo as never);
    expect(cb).toHaveBeenCalledTimes(1);
    expect(cb).toHaveBeenCalledWith('$RCAnonymousID:abc');
    off();
    expect(mocked.removeCustomerInfoUpdateListener).toHaveBeenCalledWith(listener);
  });
});

describe('syncLicense', () => {
  it('returns the license key from the server', async () => {
    mockedAppLicense.mockResolvedValueOnce({ licenseKey: 'SK-AAAA-BBBB-CCCC', status: 200 });
    expect(await syncLicense('id1')).toEqual({ licenseKey: 'SK-AAAA-BBBB-CCCC' });
    expect(mockedAppLicense).toHaveBeenCalledWith('id1');
  });

  it('maps 403 to the no-purchase message', async () => {
    mockedAppLicense.mockResolvedValueOnce({ error: 'No active Pro purchase', status: 403 });
    expect(await syncLicense('id1')).toEqual({ error: en.app.noPurchaseToRestore });
  });

  it('maps a network failure to the offline message', async () => {
    mockedAppLicense.mockResolvedValueOnce({ error: 'Network error', status: 0 });
    expect(await syncLicense('id1')).toEqual({ error: en.app.offline });
  });
});
