'use client';

import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { SlidePage } from './SlidePage';

/** Mid-game changes: turn order, and whose go it is. */
export function GameSettingsPage({ onBack }: { onBack: () => void }) {
  const { state, dispatch } = useGame();
  const { t } = useLanguage();
  const players = state.players;

  const arrow = (from: number, to: number, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      aria-label={label}
      disabled={to < 0 || to >= players.length}
      onClick={() => dispatch({ type: 'REORDER_PLAYERS', fromIndex: from, toIndex: to })}
      className="flex h-12 w-10 items-center justify-center rounded hover:bg-line disabled:opacity-25"
    >
      {icon}
    </button>
  );

  return (
    <SlidePage title={t.app.gameSettings} onBack={onBack}>
      <div className="p-5 text-primary">
        <h3 className="font-bold">{t.playerSetup.turnOrder}</h3>
        <p className="mt-1 mb-4 text-sm opacity-70">{t.app.gameSettingsDesc}</p>
        <div className="space-y-2" role="radiogroup" aria-label={t.app.nextTurn}>
          {players.map((player, i) => {
            const current = player.id === state.currentPlayerId;
            return (
              <div
                key={player.id}
                className={`flex items-center rounded-lg border-2 bg-surface ${current ? 'border-primary' : 'border-transparent'}`}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={current}
                  aria-label={player.name}
                  onClick={() => dispatch({ type: 'SET_CURRENT_PLAYER', playerId: player.id })}
                  className="flex min-h-14 min-w-0 flex-1 items-center gap-3 pl-3 text-left"
                >
                  <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2 border-primary">
                    {current && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{i + 1}. {player.name}</span>
                    {current && <span className="block text-xs opacity-70">{t.app.nextTurn}</span>}
                  </span>
                  <span className="mr-1 font-bold">{player.score}</span>
                </button>
                {arrow(i, i - 1, `Move ${player.name} up`, <ChevronUpIcon className="w-5 h-5" />)}
                {arrow(i, i + 1, `Move ${player.name} down`, <ChevronDownIcon className="w-5 h-5" />)}
              </div>
            );
          })}
        </div>
      </div>
    </SlidePage>
  );
}
