'use client';

import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { useLanguage } from '@/context/LanguageContext';

interface SlidePageProps {
  title: string;
  subtitle?: string;
  onBack: () => void;
  /** Stays visible below the scrolling content. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** One page of the slide-over menu: header with a back button, then scrolling content. */
export function SlidePage({ title, subtitle, onBack, footer, children }: SlidePageProps) {
  const { t } = useLanguage();
  return (
    <>
      <div className="flex items-center gap-2 bg-primary px-3 py-3 text-on-primary">
        <button
          type="button"
          onClick={onBack}
          aria-label={t.common.back}
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg hover:bg-primary-hover"
        >
          <ArrowLeftIcon className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h2 className="text-lg font-bold">{title}</h2>
          {subtitle && <p className="text-sm text-on-primary/70">{subtitle}</p>}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      {footer && <div className="border-t border-surface p-4">{footer}</div>}
    </>
  );
}
