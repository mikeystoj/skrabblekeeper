import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Platform } from 'react-native';
import Purchases from 'react-native-purchases';
import { getTranslations } from '@shared/i18n';
import { ProPage } from '@/components/ProPage';
import { appLicense, validateLicense } from '@/lib/api';
import * as storage from '@/lib/storage';
import { ctx, Wrapper } from '@/testUtils';

jest.mock('@/lib/api', () => ({
  appLicense: jest.fn(),
  validateLicense: jest.fn(),
  resendLicense: jest.fn(async () => ({ success: true })),
  checkWord: jest.fn(async () => null),
  statsGameStarted: jest.fn(async () => {}),
  statsGameCompleted: jest.fn(async () => {}),
}));
jest.mock('@/lib/proData', () => ({
  fetchSettings: async () => null,
  storeSettings: async () => true,
  fetchGames: async () => null,
  storeGame: async () => true,
}));

const t = getTranslations('en');
const mocked = Purchases as jest.Mocked<typeof Purchases>;
const mockedAppLicense = appLicense as jest.MockedFunction<typeof appLicense>;
const mockedValidate = validateLicense as jest.MockedFunction<typeof validateLicense>;
const proInfo = { originalAppUserId: '$RCAnonymousID:abc', entitlements: { active: { pro: { isActive: true } } } };
const platformSource = Platform.OS === 'ios' ? 'app_store' : 'play_store';

async function setup() {
  const onClose = jest.fn();
  await render(
    <Wrapper>
      <ProPage onClose={onClose} />
    </Wrapper>,
  );
  // Wait for the store price to load into the Unlock button
  await screen.findByText(`${t.app.unlockPro} · $9.99`);
  return { onClose };
}

function allText(): string[] {
  const out: string[] = [];
  const walk = (node: unknown) => {
    if (node == null) return;
    if (typeof node === 'string') out.push(node);
    else if (Array.isArray(node)) node.forEach(walk);
    else if (typeof node === 'object' && 'children' in node) walk((node as { children: unknown }).children);
  };
  walk(screen.toJSON());
  return out;
}

beforeEach(async () => {
  await AsyncStorage.clear();
  await storage.clearLicense();
  jest.clearAllMocks();
});

describe('ProModal', () => {
  it('purchase success fetches the license key and activates Pro with the platform source', async () => {
    const save = jest.spyOn(storage, 'saveLicense');
    mocked.purchasePackage.mockResolvedValueOnce({ customerInfo: proInfo } as never);
    mockedAppLicense.mockResolvedValueOnce({ licenseKey: 'SK-AAAA-BBBB-CCCC', status: 200 });
    await setup();

    await fireEvent.press(screen.getByText(`${t.app.unlockPro} · $9.99`));

    await waitFor(() => expect(ctx.pro.isPro).toBe(true));
    expect(mockedAppLicense).toHaveBeenCalledWith('$RCAnonymousID:abc');
    expect(save).toHaveBeenCalledWith({ key: 'SK-AAAA-BBBB-CCCC', email: '', source: platformSource, origin: 'store' });
    expect(await screen.findByText('SK-AAAA-BBBB-CCCC')).toBeTruthy();
    expect(screen.getByText(platformSource === 'app_store' ? t.app.purchasedAppStore : t.app.purchasedPlayStore)).toBeTruthy();
    // Store-bought keys: no deactivate, Restore still visible
    expect(screen.queryByText('Deactivate on this device')).toBeNull();
    expect(screen.getByText(t.app.restorePurchases)).toBeTruthy();
  });

  it('cancelled purchase shows no error and does not unlock Pro', async () => {
    mocked.purchasePackage.mockRejectedValueOnce({ userCancelled: true, code: '1', message: 'cancelled' });
    await setup();

    await fireEvent.press(screen.getByText(`${t.app.unlockPro} · $9.99`));

    await waitFor(() => expect(mocked.purchasePackage).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByText(`${t.app.unlockPro} · $9.99`)).toBeTruthy());
    expect(screen.queryByText(t.app.purchaseFailed)).toBeNull();
    expect(screen.queryByText(t.app.purchasePending)).toBeNull();
    expect(ctx.pro.isPro).toBe(false);
    expect(mockedAppLicense).not.toHaveBeenCalled();
  });

  it('pending purchase shows the waiting-for-approval message', async () => {
    mocked.purchasePackage.mockRejectedValueOnce({ userCancelled: false, code: '20', message: 'pending' });
    await setup();

    await fireEvent.press(screen.getByText(`${t.app.unlockPro} · $9.99`));

    expect(await screen.findByText(t.app.purchasePending)).toBeTruthy();
    expect(ctx.pro.isPro).toBe(false);
  });

  it('restore with no Pro purchase on the server (403) shows a clear message', async () => {
    mocked.restorePurchases.mockResolvedValueOnce(proInfo as never);
    mockedAppLicense.mockResolvedValueOnce({ error: 'No active Pro purchase', status: 403 });
    await setup();

    await fireEvent.press(screen.getByText(t.app.restorePurchases));

    expect(await screen.findByText(t.app.noPurchaseToRestore)).toBeTruthy();
    expect(ctx.pro.isPro).toBe(false);
  });

  it('activates a hand-entered license key with source stripe', async () => {
    const save = jest.spyOn(storage, 'saveLicense');
    mockedValidate.mockResolvedValueOnce({ valid: true, email: 'a@b.c' });
    await setup();

    await fireEvent.press(screen.getByText(t.app.haveLicenseKey));
    await fireEvent.changeText(screen.getByPlaceholderText(t.proModal.licenseKeyPlaceholder), 'sk-1111-2222-3333');
    await fireEvent.press(screen.getByRole('button', { name: t.proModal.activate }));

    await waitFor(() => expect(ctx.pro.isPro).toBe(true));
    expect(mockedValidate).toHaveBeenCalledWith('SK-1111-2222-3333');
    expect(save).toHaveBeenCalledWith({ key: 'SK-1111-2222-3333', email: 'a@b.c', source: 'stripe', origin: 'manual' });
    expect(await screen.findByText('a@b.c')).toBeTruthy();
    expect(screen.getByText('Deactivate on this device')).toBeTruthy();
    // Manual (web) key: Restore is hidden so it cannot be swapped for a store key
    expect(screen.queryByText(t.app.restorePurchases)).toBeNull();
  });

  it('the purchase view always shows Restore', async () => {
    await setup();
    expect(screen.getByText(t.app.restorePurchases)).toBeTruthy();
  });

  it('a store-bought key typed in by hand can still be deactivated', async () => {
    mockedValidate.mockResolvedValueOnce({ valid: true, email: null, source: 'app_store' });
    await setup();

    await fireEvent.press(screen.getByText(t.app.haveLicenseKey));
    await fireEvent.changeText(screen.getByPlaceholderText(t.proModal.licenseKeyPlaceholder), 'SK-9999-8888-7777');
    await fireEvent.press(screen.getByRole('button', { name: t.proModal.activate }));

    await waitFor(() => expect(ctx.pro.isPro).toBe(true));
    expect(ctx.pro.licenseSource).toBe('app_store');
    expect(ctx.pro.licenseOrigin).toBe('manual');
    expect(await screen.findByText(t.app.purchasedAppStore)).toBeTruthy();
    await fireEvent.press(screen.getByText('Deactivate on this device'));
    await waitFor(() => expect(ctx.pro.isPro).toBe(false));
  });

  it('retries the license sync once after a successful purchase', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mocked.purchasePackage.mockResolvedValueOnce({ customerInfo: proInfo } as never);
    mockedAppLicense
      .mockResolvedValueOnce({ error: 'Server error', status: 500 })
      .mockResolvedValueOnce({ licenseKey: 'SK-AAAA-BBBB-CCCC', status: 200 });
    await setup();

    await fireEvent.press(screen.getByText(`${t.app.unlockPro} · $9.99`));

    await waitFor(() => expect(ctx.pro.isPro).toBe(true));
    expect(mockedAppLicense).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(t.app.purchaseFailed)).toBeNull();
    warn.mockRestore();
  });

  it('a charged purchase whose sync keeps failing says so and points to Restore, not "failed"', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mocked.purchasePackage.mockResolvedValueOnce({ customerInfo: proInfo } as never);
    mockedAppLicense.mockResolvedValue({ error: 'Network error', status: 0 });
    await setup();

    await fireEvent.press(screen.getByText(`${t.app.unlockPro} · $9.99`));

    expect(await screen.findByText(t.app.purchaseReceivedSyncFailed)).toBeTruthy();
    expect(mockedAppLicense).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(t.app.purchaseFailed)).toBeNull();
    expect(ctx.pro.isPro).toBe(false);
    expect(screen.getByText(t.app.restorePurchases)).toBeTruthy();
    mockedAppLicense.mockReset();
    warn.mockRestore();
  });

  it('never shows a price other than the store priceString', async () => {
    await setup();
    const withDollar = allText().filter((s) => s.includes('$'));
    expect(withDollar.length).toBeGreaterThan(0);
    for (const s of withDollar) expect(s.replace('$9.99', '')).not.toContain('$');
  });

  it('shows Unlock Pro without a price when the offering fails to load', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mocked.getOfferings.mockRejectedValueOnce(new Error('offline'));
    await render(
      <Wrapper>
        <ProPage onClose={jest.fn()} />
      </Wrapper>,
    );
    expect(await screen.findByText(t.app.unlockPro)).toBeTruthy();
    expect(allText().some((s) => s.includes('$'))).toBe(false);
    expect(warn).toHaveBeenCalledWith('Failed to load offerings:', expect.any(Error));
    warn.mockRestore();
  });
});

describe('ProContext startup entitlement sync', () => {
  it('syncs the license once when the entitlement is active and no key is stored', async () => {
    mocked.getCustomerInfo.mockResolvedValue(proInfo as never);
    mockedAppLicense.mockResolvedValue({ licenseKey: 'SK-AAAA-BBBB-CCCC', status: 200 });
    await render(<Wrapper>{null}</Wrapper>);

    await waitFor(() => expect(ctx.pro.isPro).toBe(true));
    expect(ctx.pro.licenseKey).toBe('SK-AAAA-BBBB-CCCC');
    expect(ctx.pro.licenseSource).toBe(platformSource);
    expect(mockedAppLicense).toHaveBeenCalledTimes(1);
    expect(await storage.loadLicense()).toEqual({ key: 'SK-AAAA-BBBB-CCCC', email: '', source: platformSource, origin: 'store' });
    mocked.getCustomerInfo.mockReset();
    mocked.getCustomerInfo.mockResolvedValue({ originalAppUserId: 'x', entitlements: { active: {} } } as never);
    mockedAppLicense.mockReset();
  });

  it('syncs once when the entitlement turns active while running (approved pending purchase)', async () => {
    mockedAppLicense.mockResolvedValue({ licenseKey: 'SK-PEND-PEND-PEND', status: 200 });
    await render(<Wrapper>{null}</Wrapper>);
    await waitFor(() => expect(mocked.getCustomerInfo).toHaveBeenCalled());
    expect(ctx.pro.isPro).toBe(false);

    const listener = mocked.addCustomerInfoUpdateListener.mock.calls.at(-1)?.[0];
    expect(listener).toBeDefined();
    await act(async () => {
      listener!(proInfo as never);
      listener!(proInfo as never); // a second update while the first sync runs
    });

    await waitFor(() => expect(ctx.pro.isPro).toBe(true));
    expect(ctx.pro.licenseKey).toBe('SK-PEND-PEND-PEND');
    expect(ctx.pro.licenseOrigin).toBe('store');
    expect(mockedAppLicense).toHaveBeenCalledTimes(1);
    await act(async () => {
      listener!(proInfo as never); // already Pro: ignored
    });
    expect(mockedAppLicense).toHaveBeenCalledTimes(1);
    mockedAppLicense.mockReset();
  });

  it('removes the entitlement listener on unmount', async () => {
    const { unmount } = await render(<Wrapper>{null}</Wrapper>);
    const listener = mocked.addCustomerInfoUpdateListener.mock.calls.at(-1)?.[0];
    await unmount();
    expect(mocked.removeCustomerInfoUpdateListener).toHaveBeenCalledWith(listener);
  });

  it('keeps a stored key Pro even without an entitlement', async () => {
    await storage.saveLicense({ key: 'SK-WEB1-WEB2-WEB3', email: 'w@b.c', source: 'stripe' });
    await render(<Wrapper>{null}</Wrapper>);

    await waitFor(() => expect(ctx.pro.isPro).toBe(true));
    expect(ctx.pro.licenseKey).toBe('SK-WEB1-WEB2-WEB3');
    expect(mockedAppLicense).not.toHaveBeenCalled();
  });
});
