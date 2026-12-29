'use client';

import { CheckCircleIcon } from '@heroicons/react/24/solid';
import { useLanguage } from '@/context/LanguageContext';
import { usePro } from '@/context/ProContext';
import { isThemeId, palettes, THEME_IDS, type ThemeId } from '@/lib/themes';
import { SlidePage } from './SlidePage';

/** Colour themes (Pro). Applied and saved as soon as one is picked. */
export function ThemePage({ onBack }: { onBack: () => void }) {
  const { settings, updateSettings } = usePro();
  const { t } = useLanguage();
  const active: ThemeId = isThemeId(settings.theme) ? settings.theme : 'classic';
  const names: Record<ThemeId, string> = {
    classic: t.app.themeClassic,
    forest: t.app.themeForest,
    berry: t.app.themeBerry,
    slate: t.app.themeSlate,
  };

  return (
    <SlidePage title={t.app.theme} subtitle={t.app.themeDesc} onBack={onBack}>
      <div className="p-5 space-y-3" role="radiogroup" aria-label={t.app.theme}>
        {THEME_IDS.map((id) => {
          const p = palettes[id];
          const squares = [['TW', p.primary], ['DW', p.primaryMid], ['TL', p.tripleLetter], ['DL', p.doubleLetter]];
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active === id}
              onClick={() => void updateSettings({ theme: id })}
              className="flex w-full items-center gap-3 rounded-lg border-2 p-3 text-left"
              style={{ background: p.background, color: p.primary, borderColor: active === id ? p.primary : p.surface }}
            >
              <span className="flex gap-0.5 rounded-md p-1" style={{ background: p.primary }} aria-hidden>
                {squares.map(([label, color]) => (
                  <span
                    key={label}
                    className="flex h-6 w-6 items-center justify-center rounded-sm text-[9px] font-medium"
                    style={{ background: color, color: p.onPrimary }}
                  >
                    {label}
                  </span>
                ))}
                <span className="flex h-6 w-6 items-center justify-center rounded-sm text-sm font-bold" style={{ background: p.onPrimary }}>K</span>
              </span>
              <span className="flex-1 font-semibold">{names[id]}</span>
              {active === id && <CheckCircleIcon className="w-6 h-6" />}
            </button>
          );
        })}
      </div>
    </SlidePage>
  );
}
