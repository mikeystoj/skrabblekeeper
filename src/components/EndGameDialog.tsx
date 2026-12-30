'use client';

import { useMemo, useState } from 'react';
import { ArrowPathIcon, ShareIcon, TrophyIcon } from '@heroicons/react/24/outline';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { usePro } from '@/context/ProContext';
import { boardTiles } from '@/lib/shareableGame';
import { Dialog } from './Dialog';
import { EmailSummary } from './EmailSummary';
import { ShareScores } from './ShareScores';

interface EndGameDialogProps {
  onClose: () => void;
  getDurationMinutes: () => number;
}

export function EndGameDialog({ onClose, getDurationMinutes }: EndGameDialogProps) {
  const { state, dispatch } = useGame();
  const { isPro, saveGame, settings } = usePro();
  const { t } = useLanguage();
  const [sharing, setSharing] = useState(false);

  const tiles = useMemo(() => boardTiles(state.board), [state.board]);
  const ranked = [...state.players].sort((a, b) => b.score - a.score);
  const winner = ranked[0];

  const finish = (save: boolean, next: 'FULL_NEW_GAME' | 'NEW_GAME') => {
    if (save) {
      // Adds to the global stats for everyone, and to the history with Pro. It never throws but
      // can be slow, so the next game doesn't wait for it.
      void saveGame({
        durationMinutes: getDurationMinutes(),
        players: state.players.map((p) => ({
          name: p.name,
          score: p.score,
          words: p.words.map((w, i) => ({ word: w.word, score: w.score, turn: i + 1 })),
        })),
        winner: winner?.name || null,
        totalTurns: state.players.reduce((sum, p) => sum + p.words.length, 0),
        settings: { ...settings, tileSet: state.tileSet ?? 'en' },
        boardState: tiles,
      });
    }
    onClose();
    dispatch({ type: next });
  };

  const textButton = 'w-full py-2 text-primary/60 hover:text-primary text-sm transition-colors';

  return (
    <Dialog label={t.gameControls.endGame} onClose={onClose}>
      <div className="bg-paper rounded-xl shadow-xl max-w-sm w-full max-h-full overflow-hidden flex flex-col">
        <div className="bg-primary px-5 py-4">
          <h2 className="text-lg font-bold text-on-primary">{t.gameControls.endGame}</h2>
          <p className="text-on-primary/70 text-sm">{t.endGameModal.title}</p>
        </div>

        {sharing ? (
          <ShareScores players={state.players} tiles={tiles} onBack={() => setSharing(false)} />
        ) : (
          <>
            <div className="min-h-0 overflow-y-auto p-5 space-y-2">
              <div className="text-center mb-4">
                <TrophyIcon className="w-10 h-10 text-yellow-500 mx-auto mb-1" />
                <p className="text-primary font-bold text-lg">{winner?.name || 'No winner'}</p>
                <p className="text-primary/60 text-sm">{winner?.score || 0} points</p>
              </div>

              {ranked.map((player, i) => (
                <div
                  key={player.id}
                  className={`flex items-center justify-between p-2 rounded text-primary ${i === 0 ? 'bg-accent/30' : 'bg-surface'}`}
                >
                  <span className="flex items-center gap-2 text-sm">
                    {i === 0
                      ? <TrophyIcon className="w-4 h-4 text-yellow-600" />
                      : <span className="opacity-60">{['1st', '2nd', '3rd', '4th'][i] ?? `${i + 1}.`}</span>}
                    {player.name}
                  </span>
                  <span className="font-bold">{player.score}</span>
                </div>
              ))}

              <button
                type="button"
                onClick={() => setSharing(true)}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-line px-3 text-sm font-medium text-primary hover:bg-surface"
              >
                <ShareIcon className="w-4 h-4" />
                {t.app.shareImage}
              </button>
              {isPro ? (
                <p className="bg-on-primary rounded-lg p-3 text-xs text-primary/70 text-center">
                  Pro: This game will be saved to your history
                </p>
              ) : (
                <EmailSummary getDurationMinutes={getDurationMinutes} />
              )}
            </div>

            <div className="px-5 pt-3 pb-4 space-y-2 border-t border-surface">
              <button
                type="button"
                onClick={() => finish(true, 'NEW_GAME')}
                className="flex w-full items-center justify-center gap-2 py-2.5 px-4 bg-accent hover:bg-accent-hover text-primary font-bold rounded-lg transition-colors"
              >
                <ArrowPathIcon className="w-4 h-4" />
                {t.app.rematch}
              </button>
              <button
                type="button"
                onClick={() => finish(true, 'FULL_NEW_GAME')}
                className="w-full py-2.5 px-4 bg-primary hover:bg-primary-hover text-on-primary font-bold rounded-lg transition-colors"
              >
                {isPro ? t.endGameModal.saveToHistory : t.gameControls.endGame}
              </button>
              <div className="flex">
                {isPro && (
                  <button type="button" onClick={() => finish(false, 'FULL_NEW_GAME')} className={textButton}>
                    {t.endGameModal.dontSave}
                  </button>
                )}
                <button type="button" onClick={onClose} className={textButton}>{t.common.cancel}</button>
              </div>
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}
