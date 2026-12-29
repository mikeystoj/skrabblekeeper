'use client';

import { useEffect } from 'react';
import { usePro } from '@/context/ProContext';
import { isThemeId, palettes } from '@/lib/themes';

/** Applies the chosen colour theme to the whole page. Themes are a Pro feature: otherwise it's Classic. */
export function ThemeSync() {
  const { isPro, settings } = usePro();
  const theme = isPro && isThemeId(settings.theme) ? settings.theme : 'classic';

  useEffect(() => {
    const p = palettes[theme];
    const vars = {
      '--primary': p.primary,
      '--primary-mid': p.primaryMid,
      '--paper': p.background,
      '--on-primary': p.onPrimary,
      '--accent': p.accent,
      '--surface': p.surface,
      '--line': p.border,
      '--tl': p.tripleLetter,
      '--dl': p.doubleLetter,
      '--square': p.square,
    };
    for (const [name, value] of Object.entries(vars)) document.documentElement.style.setProperty(name, value);
  }, [theme]);

  return null;
}
