'use client';

import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { SlidePage } from './SlidePage';

export function NewGamePage({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const { dispatch } = useGame();
  const { t } = useLanguage();

  const option = (type: 'NEW_GAME' | 'FULL_NEW_GAME', title: string, description: string) => (
    <button
      type="button"
      onClick={() => {
        dispatch({ type });
        onDone();
      }}
      className="w-full py-3 px-4 bg-surface hover:bg-line text-primary rounded-lg transition-colors text-left"
    >
      <span className="block font-semibold">{title}</span>
      <span className="block text-sm opacity-70">{description}</span>
    </button>
  );

  return (
    <SlidePage title={t.newGameModal.title} onBack={onBack}>
      <div className="p-5 space-y-2">
        {option('NEW_GAME', t.newGameModal.restartSamePlayers, t.newGameModal.keepScoresReset)}
        {option('FULL_NEW_GAME', t.newGameModal.newPlayers, t.newGameModal.startFresh)}
      </div>
    </SlidePage>
  );
}
