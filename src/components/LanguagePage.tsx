'use client';

import { CheckIcon } from '@heroicons/react/24/outline';
import { useLanguage } from '@/context/LanguageContext';
import { FlagIcon } from './FlagIcon';
import { SlidePage } from './SlidePage';

export function LanguagePage({ onBack }: { onBack: () => void }) {
  const { language, setLanguage, supportedLanguages, t } = useLanguage();
  return (
    <SlidePage title={t.app.language} onBack={onBack}>
      <div className="py-2" role="radiogroup" aria-label={t.app.language}>
        {supportedLanguages.map((lang) => (
          <button
            key={lang.code}
            type="button"
            role="radio"
            aria-checked={language === lang.code}
            onClick={() => setLanguage(lang.code)}
            className="flex min-h-12 w-full items-center gap-3 px-5 text-left text-primary hover:bg-surface"
          >
            <FlagIcon code={lang.code} />
            <span className={`flex-1 ${language === lang.code ? 'font-bold' : ''}`}>{lang.nativeName}</span>
            {language === lang.code && <CheckIcon className="w-5 h-5" />}
          </button>
        ))}
      </div>
    </SlidePage>
  );
}
