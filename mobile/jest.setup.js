jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Simple in-memory SecureStore for tests.
jest.mock('expo-secure-store', () => {
  const store = new Map();
  return {
    getItemAsync: jest.fn(async (k) => (store.has(k) ? store.get(k) : null)),
    setItemAsync: jest.fn(async (k, v) => {
      store.set(k, v);
    }),
    deleteItemAsync: jest.fn(async (k) => {
      store.delete(k);
    }),
  };
});

// Public RevenueCat SDK keys so configurePurchases() runs quietly in tests.
process.env.EXPO_PUBLIC_RC_IOS_KEY = 'appl_test';
process.env.EXPO_PUBLIC_RC_ANDROID_KEY = 'goog_test';

// RevenueCat: no native module in Jest. Default: no entitlement, a lifetime package in `default`.
jest.mock('react-native-purchases', () => {
  const PURCHASES_ERROR_CODE = {
    PURCHASE_CANCELLED_ERROR: '1',
    PRODUCT_ALREADY_PURCHASED_ERROR: '6',
    PAYMENT_PENDING_ERROR: '20',
  };
  const noEntitlement = { originalAppUserId: '$RCAnonymousID:test', entitlements: { active: {} } };
  const pkg = { identifier: '$rc_lifetime', packageType: 'LIFETIME', product: { priceString: '$9.99' } };
  const Purchases = {
    configure: jest.fn(),
    getOfferings: jest.fn(async () => ({
      current: null,
      all: { default: { identifier: 'default', lifetime: pkg, availablePackages: [pkg] } },
    })),
    purchasePackage: jest.fn(async () => ({ customerInfo: noEntitlement })),
    restorePurchases: jest.fn(async () => noEntitlement),
    getCustomerInfo: jest.fn(async () => noEntitlement),
    addCustomerInfoUpdateListener: jest.fn(),
    removeCustomerInfoUpdateListener: jest.fn(() => true),
    PURCHASES_ERROR_CODE,
  };
  return { __esModule: true, default: Purchases, PURCHASES_ERROR_CODE };
});

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
