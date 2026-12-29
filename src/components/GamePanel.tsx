'use client';

import { useLanguage } from '@/context/LanguageContext';
import { ViewMode } from '@/lib/types';
import { MenuButton } from './MenuButton';

interface GamePanelProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  children: React.ReactNode;
}

/** The board's frame, with the Board / Scores switch along its top edge. Both views share it. */
export function GamePanel({ viewMode, onViewModeChange, children }: GamePanelProps) {
  const { t } = useLanguage();
  return (
    <div className="bg-primary rounded-lg shadow-lg p-2 sm:p-3">
      <div className="mb-2 sm:mb-3 flex items-center gap-1">
        <div role="tablist" className="flex flex-1 gap-1 rounded-md bg-on-primary/10 p-1">
          {(['board', 'scores'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={viewMode === mode}
              onClick={() => onViewModeChange(mode)}
              className={`flex-1 py-2 px-3 rounded text-sm font-medium transition-all ${
                viewMode === mode ? 'bg-paper text-primary' : 'text-on-primary hover:bg-on-primary/10'
              }`}
            >
              {mode === 'board' ? t.gameControls.boardTab : t.gameControls.scoresTab}
            </button>
          ))}
        </div>
        <MenuButton className="flex sm:hidden text-on-primary hover:bg-on-primary/10" />
      </div>
      {children}
    </div>
  );
}
