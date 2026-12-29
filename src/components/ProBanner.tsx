'use client';

import { SparklesIcon } from '@heroicons/react/24/outline';
import { useLanguage } from '@/context/LanguageContext';
import { useProPrice } from '@/hooks/useProPrice';

export function ProBanner({ onClick, className = '' }: { onClick: () => void; className?: string }) {
  const { t } = useLanguage();
  const price = useProPrice();
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full py-3 px-4 bg-gradient-to-r from-primary to-primary-mid hover:from-primary-hover
        text-on-primary rounded-lg transition-all text-left flex items-center gap-3 ${className}`}
    >
      <span className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
        <SparklesIcon className="w-4 h-4 text-accent" />
      </span>
      <span className="flex-1 min-w-0">
        <span className={`block font-semibold text-sm ${price ? '' : 'invisible'}`}>
          {t.gameControls.proPromo.replace('{price}', price ?? '')}
        </span>
        <span className="block text-xs text-on-primary/70">{t.gameControls.proPromoSubtitle}</span>
      </span>
    </button>
  );
}
