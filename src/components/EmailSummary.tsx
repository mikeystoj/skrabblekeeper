'use client';

import { useState } from 'react';
import { CheckCircleIcon, EnvelopeIcon } from '@heroicons/react/24/outline';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { sendGameSummary } from '@/lib/clientApi';
import { buildGameSummary, isEmail } from '@/lib/gameSummary';

type Status = 'closed' | 'open' | 'invalid' | 'sending' | 'failed' | 'sent';

/** Optional extra on the End Game screen: email the board, scores and words to yourself. */
export function EmailSummary({ getDurationMinutes }: { getDurationMinutes: () => number }) {
  const { state } = useGame();
  const { t, language } = useLanguage();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('closed');

  const send = async () => {
    const address = email.trim();
    if (!isEmail(address)) {
      setStatus('invalid');
      return;
    }
    setStatus('sending');
    const sent = await sendGameSummary(address, buildGameSummary(state, getDurationMinutes()), language);
    setStatus(sent ? 'sent' : 'failed');
  };

  const box = 'flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-line px-3 text-sm font-medium text-primary';

  if (status === 'closed') {
    return (
      <button type="button" onClick={() => setStatus('open')} className={`${box} hover:bg-surface`}>
        <EnvelopeIcon className="w-4 h-4" />
        {t.app.summaryOffer}
      </button>
    );
  }

  if (status === 'sent') {
    return (
      <p role="status" className={box}>
        <CheckCircleIcon className="w-5 h-5 text-green-600" />
        {t.app.summarySent}
      </p>
    );
  }

  return (
    <form
      noValidate
      className="rounded-lg border border-line p-3 space-y-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      <p className="text-xs leading-relaxed text-primary/70">{t.app.summaryHint}</p>
      <input
        type="email"
        autoFocus
        autoComplete="email"
        aria-label={t.app.summaryEmail}
        placeholder={t.app.summaryEmail}
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setStatus('open');
        }}
        readOnly={status === 'sending'}
        maxLength={254}
        className="w-full min-h-11 px-3 rounded-lg border border-line bg-white text-primary placeholder-primary/40 focus:border-primary focus:outline-none"
      />
      {(status === 'invalid' || status === 'failed') && (
        <p role="alert" className="text-sm text-red-700">
          {status === 'invalid' ? t.app.summaryInvalid : t.app.summaryFailed}
        </p>
      )}
      <button
        type="submit"
        disabled={status === 'sending'}
        className="w-full min-h-11 rounded-lg bg-accent hover:bg-accent-hover text-sm font-medium text-primary disabled:opacity-50"
      >
        {status === 'sending' ? t.app.summarySending : t.app.summarySend}
      </button>
    </form>
  );
}
