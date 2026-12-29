'use client';

import { useState } from 'react';
import { CheckIcon } from '@heroicons/react/24/outline';
import { usePro, normalizeLicenseSource } from '@/context/ProContext';
import { useLanguage } from '@/context/LanguageContext';
import { useProPrice } from '@/hooks/useProPrice';
import { SlidePage } from './SlidePage';

type View = 'main' | 'activate' | 'purchase' | 'resend';

const PRIMARY = `w-full py-3 px-4 bg-primary hover:bg-primary-hover text-on-primary font-bold rounded-lg
  transition-colors disabled:opacity-50 disabled:cursor-not-allowed`;
const INPUT = `w-full px-4 py-3 rounded-lg border-2 border-surface focus:border-primary focus:outline-none
  bg-white text-primary placeholder-primary/40`;

/** Buy, activate or look up a Keeper Pro license. */
export function ProPage({ onBack }: { onBack: () => void }) {
  const { isPro, licenseEmail, licenseSource, activatePro, deactivatePro } = usePro();
  const { t } = useLanguage();
  const price = useProPrice();
  const [view, setView] = useState<View>('main');
  const [email, setEmail] = useState('');
  const [licenseKey, setLicenseKey] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const features = [
    t.proModal.features.dictionary,
    t.proModal.features.gameHistory,
    t.app.colourThemes,
    t.proSettings.savedPlayers,
    t.proModal.features.multiLingual,
    t.proModal.features.turnTimer,
    'No future ads',
  ];

  const handlePurchase = async () => {
    if (!email || !email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || 'Failed to start checkout');
      }
    } catch {
      setError('Failed to connect. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleActivate = async () => {
    if (!licenseKey.trim()) {
      setError('Please enter your license key');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/validate-license', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey: licenseKey.trim() }),
      });

      const data = await response.json();

      if (data.valid) {
        activatePro(
          licenseKey.trim().toUpperCase(),
          typeof data.email === 'string' ? data.email : null,
          normalizeLicenseSource(data.source),
        );
        setView('main');
      } else {
        setError(data.error || 'Invalid license key');
      }
    } catch {
      setError('Failed to validate. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendKey = async () => {
    if (!email || !email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    setIsLoading(true);
    setError('');
    setSuccessMessage('');

    try {
      const response = await fetch('/api/resend-license', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSuccessMessage('License key sent! Check your email.');
        setEmail('');
      } else {
        setError(data.error || 'No license found for this email');
      }
    } catch {
      setError('Failed to send. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const show = (next: View) => {
    setView(next);
    setError('');
    setSuccessMessage('');
  };

  const featureList = (
    <ul className="space-y-2">
      {features.map((feature) => (
        <li key={feature} className="flex items-start gap-2 text-sm text-primary">
          <CheckIcon className="w-4 h-4 text-primary-mid mt-0.5 flex-shrink-0" />
          {feature}
        </li>
      ))}
    </ul>
  );

  const emailInput = (
    <input
      type="email"
      autoComplete="email"
      aria-label={t.app.summaryEmail}
      placeholder="your@email.com"
      value={email}
      onChange={(e) => {
        setEmail(e.target.value);
        setError('');
        setSuccessMessage('');
      }}
      className={INPUT}
    />
  );

  const errorMessage = error && <p role="alert" className="text-red-600 text-sm">{error}</p>;

  if (view === 'purchase') {
    return (
      <SlidePage title={t.proModal.title} subtitle={price ? `${price} ${t.proModal.oneTimeFee.toLowerCase()}` : t.proModal.oneTimeFee} onBack={() => show('main')}>
        <form
          noValidate
          className="p-5 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void handlePurchase();
          }}
        >
          <p className="text-sm text-primary/70">Enter your email to receive your license key after purchase.</p>
          {emailInput}
          {errorMessage}
          <button type="submit" disabled={isLoading} className={PRIMARY}>
            {isLoading ? t.common.loading : t.proModal.buyNow}
          </button>
          <p className="text-xs text-center text-primary/60">Secure payment via Stripe</p>
        </form>
      </SlidePage>
    );
  }

  if (view === 'activate') {
    return (
      <SlidePage title={t.proModal.activate} onBack={() => show('main')}>
        <form
          className="p-5 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void handleActivate();
          }}
        >
          <p className="text-sm text-primary/70">{t.proModal.enterLicenseKey}</p>
          <input
            type="text"
            aria-label={t.proModal.enterLicenseKey}
            placeholder={t.proModal.licenseKeyPlaceholder}
            value={licenseKey}
            onChange={(e) => setLicenseKey(e.target.value.toUpperCase())}
            className={`${INPUT} font-mono text-center tracking-wider`}
            maxLength={18}
          />
          {errorMessage}
          <button type="submit" disabled={isLoading} className={PRIMARY}>
            {isLoading ? t.proModal.activating : t.proModal.activate}
          </button>
        </form>
      </SlidePage>
    );
  }

  if (view === 'resend') {
    return (
      <SlidePage title={t.proModal.resendKey} subtitle={t.proModal.resendKeyDesc} onBack={() => show('main')}>
        <form
          noValidate
          className="p-5 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void handleResendKey();
          }}
        >
          <p className="text-sm text-primary/70">{t.proModal.resendKeyInfo}</p>
          {emailInput}
          {errorMessage}
          {successMessage && (
            <p role="status" className="bg-green-50 border border-green-200 rounded-lg p-3 text-green-700 text-sm text-center">
              {successMessage}
            </p>
          )}
          <button type="submit" disabled={isLoading || !email} className={PRIMARY}>
            {isLoading ? t.common.loading : t.proModal.sendKey}
          </button>
        </form>
      </SlidePage>
    );
  }

  if (isPro) {
    const boughtIn =
      licenseSource === 'play_store' ? t.app.purchasedPlayStore :
      licenseSource === 'app_store' ? t.app.purchasedAppStore : undefined;
    return (
      <SlidePage title={t.proModal.proActive} subtitle={licenseEmail || boughtIn} onBack={onBack}>
        <div className="p-5">
          <p className="text-xs font-medium text-primary/60 uppercase tracking-wide mb-3">{t.proModal.featuresIncluded}</p>
          {featureList}
          <p className="my-4 bg-on-primary rounded-lg p-3 text-xs text-primary/70 text-center">{t.proModal.proActiveDesc}</p>
          <button type="button" onClick={deactivatePro} className="w-full text-sm text-primary/60 hover:text-primary transition-colors py-2">
            Deactivate on this device
          </button>
        </div>
      </SlidePage>
    );
  }

  return (
    <SlidePage title={t.proModal.title} subtitle={t.proModal.subtitle} onBack={onBack}>
      <p className="px-5 py-4 border-b border-surface text-sm text-primary/60">
        <span className="text-3xl font-bold text-primary">{price ?? '\u00a0'}</span> {t.proModal.oneTimeFee.toLowerCase()}
      </p>
      <div className="p-5 space-y-5">
        {featureList}
        <div className="space-y-2">
          <button type="button" onClick={() => show('purchase')} className={PRIMARY}>{t.proModal.buyNow}{price && ` - ${price}`}</button>
          <button
            type="button"
            onClick={() => show('activate')}
            className="w-full py-2.5 px-4 bg-surface hover:bg-line text-primary font-medium rounded-lg transition-colors text-sm"
          >
            {t.proModal.activateLicense}
          </button>
          <button
            type="button"
            onClick={() => show('resend')}
            className="w-full py-2 px-4 text-primary/60 hover:text-primary text-sm transition-colors"
          >
            {t.proModal.lostKey}
          </button>
        </div>
      </div>
    </SlidePage>
  );
}
