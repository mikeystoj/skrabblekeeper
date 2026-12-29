'use client';

import { Bars3Icon } from '@heroicons/react/24/outline';
import { useLanguage } from '@/context/LanguageContext';
import { useOpenMenu } from './MenuDrawer';

export function MenuButton({ className }: { className: string }) {
  const { t } = useLanguage();
  const openMenu = useOpenMenu();
  return (
    <button
      type="button"
      onClick={() => openMenu('menu')}
      aria-label={t.app.menu}
      className={`h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg transition-all ${className}`}
    >
      <Bars3Icon className="w-7 h-7" />
    </button>
  );
}
