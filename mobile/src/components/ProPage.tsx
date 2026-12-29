import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';
import { useLanguage } from '@/context/LanguageContext';
import { usePro } from '@/context/ProContext';
import { resendLicense, validateLicense } from '@/lib/api';
import {
  buyPro,
  getProPackage,
  restorePro,
} from '@/lib/purchases';
import { normalizeLicenseSource } from '@/lib/storage';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { alpha } from '@/theme';
import { SlidePage } from './SlidePage';
import { useModalStyles } from './ui';

type View_ = 'main' | 'activate' | 'resend';
type Busy = null | 'buy' | 'restore' | 'activate' | 'resend';

// Pro purchase (RevenueCat), restore, hand-entered keys, and Manage License.
// The only price ever shown is the store's localized priceString.
export function ProPage({ onClose }: { onClose: () => void }) {
  const theme = useTheme();
  const styles = useStyles();
  const modalStyles = useModalStyles();
  const { isPro, licenseKey, licenseEmail, licenseSource, licenseOrigin, activatePro, syncStoreLicense, deactivatePro } =
    usePro();
  const { t } = useLanguage();
  const [view, setView] = useState<View_>('main');
  const [offer, setOffer] = useState<{ priceString: string; pkg: PurchasesPackage } | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [email, setEmail] = useState('');
  const [keyInput, setKeyInput] = useState('');
  const [copied, setCopied] = useState(false);

  // Load the store package whenever the purchase view is shown
  useEffect(() => {
    if (isPro) return;
    let cancelled = false;
    getProPackage().then((p) => {
      if (!cancelled) setOffer(p);
    });
    return () => {
      cancelled = true;
    };
  }, [isPro]);

  const features = [
    t.proModal.features.dictionary,
    t.proModal.features.gameHistory,
    t.proSettings.savedPlayers,
    t.proModal.features.multiLingual,
    t.proModal.features.turnTimer,
    t.app.colourThemes,
    'No future ads',
  ];

  const clearMessages = () => {
    setError('');
    setNotice('');
  };

  const resetAndClose = () => {
    setView('main');
    setEmail('');
    setKeyInput('');
    setCopied(false);
    clearMessages();
    onClose();
  };

  // Spec step 3: a verified store purchase is exchanged for an SK- key.
  // After a charge we retry once, and never call it "failed": Restore finishes the job later.
  const finishStorePurchase = async (appUserId: string, kind: 'purchase' | 'restore') => {
    const sync = () => syncStoreLicense(appUserId, { force: true, app: t.app });
    let result = await sync();
    if ('error' in result && kind === 'purchase') result = await sync();
    if ('ok' in result) {
      setView('main');
    } else if (kind === 'purchase') {
      console.warn('License sync after purchase failed:', result.error);
      setNotice(t.app.purchaseReceivedSyncFailed);
    } else {
      setError(result.error);
    }
  };

  const handleBuy = async () => {
    clearMessages();
    setBusy('buy');
    try {
      const current = offer ?? (await getProPackage());
      if (!current) {
        setError(t.app.purchaseFailed);
        return;
      }
      if (!offer) setOffer(current);
      const outcome = await buyPro(current.pkg);
      if (outcome.kind === 'success') await finishStorePurchase(outcome.appUserId, 'purchase');
      else if (outcome.kind === 'pending') setNotice(t.app.purchasePending);
      else if (outcome.kind === 'error') {
        console.warn('Purchase failed:', outcome.message);
        setError(t.app.purchaseFailed);
      }
      // cancelled: the user backed out, show nothing
    } finally {
      setBusy(null);
    }
  };

  const handleRestore = async () => {
    clearMessages();
    setBusy('restore');
    try {
      const outcome = await restorePro();
      if (outcome.kind === 'success') await finishStorePurchase(outcome.appUserId, 'restore');
      else if (outcome.kind === 'none') setError(t.app.noPurchaseToRestore);
      else if (outcome.kind === 'pending') setNotice(t.app.purchasePending);
      else if (outcome.kind === 'error') {
        console.warn('Restore failed:', outcome.message);
        setError(t.app.purchaseFailed);
      }
    } finally {
      setBusy(null);
    }
  };

  const handleActivate = async () => {
    const key = keyInput.trim().toUpperCase();
    if (!key) {
      setError('Please enter your license key');
      return;
    }
    clearMessages();
    setBusy('activate');
    const data = await validateLicense(key);
    setBusy(null);
    if (data.valid) {
      activatePro(key, data.email, normalizeLicenseSource(data.source));
      setKeyInput('');
      setView('main');
    } else {
      setError(data.error || t.proModal.invalidLicense);
    }
  };

  const handleResend = async () => {
    if (!email || !email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }
    clearMessages();
    setBusy('resend');
    const data = await resendLicense(email.trim());
    setBusy(null);
    if (data.success) {
      setNotice('License key sent! Check your email.');
      setEmail('');
    } else {
      setError(data.error || 'No license found for this email');
    }
  };

  const handleCopy = async () => {
    if (!licenseKey) return;
    try {
      await Clipboard.setStringAsync(licenseKey);
      setCopied(true);
    } catch (e) {
      console.warn('Copy failed:', e);
    }
  };

  // Keys typed in on this device can be deactivated, whatever store they were bought in.
  const canDeactivate = licenseOrigin === 'manual';
  const subtitle =
    licenseEmail ||
    (licenseSource === 'play_store' ? t.app.purchasedPlayStore : licenseSource === 'app_store' ? t.app.purchasedAppStore : '');

  const messages = (
    <>
      {!!error && <Text style={styles.error}>{error}</Text>}
      {!!notice && (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      )}
    </>
  );

  const featureList = (
    <View style={styles.features}>
      {features.map((f) => (
        <View key={f} style={styles.featureRow}>
          <Ionicons name="checkmark" size={16} color={theme.colors.primaryMid} />
          <Text style={styles.featureText}>{f}</Text>
        </View>
      ))}
    </View>
  );

  const restoreButton = (
    <Pressable
      accessibilityRole="button"
      disabled={busy !== null}
      style={[styles.secondaryBtn, busy !== null && styles.disabled]}
      onPress={handleRestore}
    >
      <Text style={styles.secondaryBtnText}>{busy === 'restore' ? t.app.restoring : t.app.restorePurchases}</Text>
    </Pressable>
  );

  const backButton = (
    <Pressable
      accessibilityRole="button"
      style={styles.linkBtn}
      onPress={() => {
        setView('main');
        clearMessages();
      }}
    >
      <Ionicons name="arrow-back" size={14} color={alpha(theme.colors.primary, 0.5)} />
      <Text style={styles.linkText}>{t.common.back}</Text>
    </Pressable>
  );

  let header: { title: string; subtitle: string };
  let body: ReactNode;

  if (view === 'activate') {
    header = { title: t.proModal.activate, subtitle: t.proModal.enterLicenseKey };
    body = (
      <View style={styles.section}>
        <TextInput
          value={keyInput}
          onChangeText={(v) => setKeyInput(v.toUpperCase())}
          placeholder={t.proModal.licenseKeyPlaceholder}
          placeholderTextColor={alpha(theme.colors.primary, 0.4)}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={18}
          onSubmitEditing={handleActivate}
          style={[styles.input, styles.keyInput]}
        />
        {messages}
        <Pressable
          accessibilityRole="button"
          disabled={busy !== null}
          style={[modalStyles.primaryBtn, busy !== null && styles.disabled]}
          onPress={handleActivate}
        >
          <Text style={modalStyles.primaryBtnText}>{busy === 'activate' ? t.proModal.activating : t.proModal.activate}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.linkBtn} onPress={() => { setView('resend'); clearMessages(); }}>
          <Text style={styles.linkText}>{t.proModal.lostKey}</Text>
        </Pressable>
        {backButton}
      </View>
    );
  } else if (view === 'resend') {
    header = { title: t.proModal.resendKey, subtitle: t.proModal.resendKeyDesc };
    body = (
      <View style={styles.section}>
        <Text style={styles.body}>{t.proModal.resendKeyInfo}</Text>
        <TextInput
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            clearMessages();
          }}
          placeholder="your@email.com"
          placeholderTextColor={alpha(theme.colors.primary, 0.4)}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          onSubmitEditing={handleResend}
          style={styles.input}
        />
        {messages}
        <Pressable
          accessibilityRole="button"
          disabled={busy !== null || !email}
          style={[modalStyles.primaryBtn, (busy !== null || !email) && styles.disabled]}
          onPress={handleResend}
        >
          <Text style={modalStyles.primaryBtnText}>{busy === 'resend' ? t.common.loading : t.proModal.sendKey}</Text>
        </Pressable>
        {backButton}
      </View>
    );
  } else if (isPro) {
    // Manage License (spec step 5)
    header = { title: t.proModal.proActive, subtitle };
    body = (
      <View style={styles.section}>
        {!!licenseKey && (
          <View style={styles.keyBox}>
            <Text style={styles.label}>{t.app.licenseKeyLabel}</Text>
            <Text selectable style={styles.keyText}>{licenseKey}</Text>
            <Pressable accessibilityRole="button" style={styles.copyBtn} onPress={handleCopy}>
              <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={14} color={theme.colors.primary} />
              <Text style={styles.copyText}>{copied ? t.app.copied : t.app.copyKey}</Text>
            </Pressable>
          </View>
        )}
        <Text style={styles.label}>{t.proModal.featuresIncluded}</Text>
        {featureList}
        <View style={styles.thanks}>
          <Text style={styles.thanksText}>{t.proModal.proActiveDesc}</Text>
        </View>
        {messages}
        {/* A manually entered (web) key must not be swapped for a store key via Restore. */}
        {licenseOrigin !== 'manual' && restoreButton}
        {canDeactivate && (
          <Pressable accessibilityRole="button" style={styles.linkBtn} onPress={deactivatePro}>
            <Text style={[styles.linkText, { color: alpha(theme.colors.primary, 0.4) }]}>Deactivate on this device</Text>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" style={modalStyles.primaryBtn} onPress={resetAndClose}>
          <Text style={modalStyles.primaryBtnText}>{t.common.close}</Text>
        </Pressable>
      </View>
    );
  } else {
    // Purchase view (spec step 2)
    header = { title: t.proModal.title, subtitle: t.proModal.subtitle };
    const unlockLabel = offer ? `${t.app.unlockPro} · ${offer.priceString}` : t.app.unlockPro;
    body = (
      <View style={styles.section}>
        {featureList}
        {messages}
        <Pressable
          accessibilityRole="button"
          disabled={busy !== null}
          style={[modalStyles.primaryBtn, busy !== null && styles.disabled]}
          onPress={handleBuy}
        >
          {busy === 'buy' ? (
            <ActivityIndicator color={theme.colors.onPrimary} />
          ) : (
            <Text style={[modalStyles.primaryBtnText, styles.bold]}>{unlockLabel}</Text>
          )}
        </Pressable>
        {restoreButton}
        <Pressable
          accessibilityRole="button"
          style={styles.linkBtn}
          onPress={() => {
            setView('activate');
            clearMessages();
          }}
        >
          <Text style={styles.linkText}>{t.app.haveLicenseKey}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.linkBtn} onPress={resetAndClose}>
          <Text style={styles.linkText}>{t.common.close}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <SlidePage title={header.title} subtitle={header.subtitle} onBack={resetAndClose}>
      {body}
    </SlidePage>
  );
}

const useStyles = makeStyles((theme) => ({
  section: { padding: 20, gap: 10 },
  body: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: alpha(theme.colors.primary, 0.7) },
  bold: { fontFamily: theme.fontFamily.bold },
  features: { gap: 8, marginBottom: 6 },
  featureRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  featureText: { flex: 1, fontFamily: theme.fontFamily.regular, fontSize: 14, color: theme.colors.primary },
  label: {
    fontFamily: theme.fontFamily.medium, fontSize: 12, color: alpha(theme.colors.primary, 0.5),
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  keyBox: { backgroundColor: theme.colors.onPrimary, borderRadius: 8, padding: 12, gap: 6, alignItems: 'center', marginBottom: 6 },
  keyText: { fontFamily: theme.fontFamily.bold, fontSize: 18, color: theme.colors.primary, letterSpacing: 1 },
  copyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 6, backgroundColor: theme.colors.surface,
  },
  copyText: { fontFamily: theme.fontFamily.medium, fontSize: 13, color: theme.colors.primary },
  thanks: { backgroundColor: theme.colors.onPrimary, borderRadius: 8, padding: 12 },
  thanksText: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: alpha(theme.colors.primary, 0.7), textAlign: 'center' },
  secondaryBtn: { backgroundColor: theme.colors.surface, borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  secondaryBtnText: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: theme.colors.primary },
  linkBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4, paddingVertical: 8 },
  linkText: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: alpha(theme.colors.primary, 0.6) },
  disabled: { opacity: 0.5 },
  input: {
    borderWidth: 2, borderColor: theme.colors.surface, borderRadius: 8, backgroundColor: theme.colors.white,
    paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, fontFamily: theme.fontFamily.regular, color: theme.colors.primary,
  },
  keyInput: { textAlign: 'center', letterSpacing: 2, fontFamily: theme.fontFamily.medium },
  error: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: '#ef4444' },
  notice: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0', borderWidth: 1, borderRadius: 8, padding: 12 },
  noticeText: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: '#15803d', textAlign: 'center' },
}));
