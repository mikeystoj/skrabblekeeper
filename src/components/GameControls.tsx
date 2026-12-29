'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ClockIcon, FlagIcon, MagnifyingGlassIcon, PauseIcon, PlayIcon, UsersIcon } from '@heroicons/react/24/outline';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { usePro } from '@/context/ProContext';
import { EndGameDialog } from './EndGameDialog';
import { useOpenMenu } from './MenuDrawer';
import { ProBanner } from './ProBanner';
import { WordCheckerDialog } from './WordCheckerDialog';

/** `showTurn`: turn, undo/pass and ranking. Off on the Scores tab, which has its own scores. */
export function GameControls({ showTurn }: { showTurn: boolean }) {
  const { state, dispatch } = useGame();
  const { isPro, settings } = usePro();
  const { t } = useLanguage();
  const openMenu = useOpenMenu();
  const [showEndGame, setShowEndGame] = useState(false);
  const [showWordChecker, setShowWordChecker] = useState(false);

  // Timer state
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerExpired, setTimerExpired] = useState(false);

  const currentPlayer = state.players.find(p => p.id === state.currentPlayerId);
  const canUndo = state.players.some(p => p.words.length > 0);

  // Game length is counted from when the game opened, and starts again for a rematch
  const startedAt = useRef(0);
  useEffect(() => {
    if (!canUndo || !startedAt.current) startedAt.current = Date.now();
  }, [canUndo]);

  // Reset the timer when the player or timer settings change. Done during render
  // (React's "adjust state when props change" pattern) rather than in an effect.
  const timerKey = `${state.currentPlayerId}|${isPro}|${settings.timerEnabled}|${settings.timerMinutes}|${canUndo}`;
  const [lastTimerKey, setLastTimerKey] = useState<string | null>(null);
  if (timerKey !== lastTimerKey) {
    setLastTimerKey(timerKey);
    if (state.currentPlayerId && isPro && settings.timerEnabled && settings.timerMinutes > 0) {
      setTimeRemaining(settings.timerMinutes * 60);
      setIsTimerRunning(true);
      setTimerExpired(false);
    }
  }

  // Timer countdown effect (re-runs every tick, so the closure sees the current time)
  useEffect(() => {
    if (!isTimerRunning || timeRemaining === null || timeRemaining <= 0) return;

    const interval = setInterval(() => {
      const next = timeRemaining - 1;
      setTimeRemaining(next);
      if (next <= 0) {
        setTimerExpired(true);
        setIsTimerRunning(false);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isTimerRunning, timeRemaining]);

  // Format time for display
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get timer color based on remaining time
  const getTimerColor = (): string => {
    if (timeRemaining === null) return 'text-primary';
    if (timeRemaining <= 10) return 'text-red-500 animate-pulse';
    if (timeRemaining <= 30) return 'text-orange-500';
    return 'text-primary';
  };
  
  const lastWord = useMemo(
    () => state.players.flatMap(p => p.words).reduce<{ word: string; score: number; timestamp: number } | null>(
      (last, w) => (!last || w.timestamp > last.timestamp ? w : last),
      null
    ),
    [state.players]
  );

  const handlePass = () => {
    if (state.players.length > 1 && state.currentPlayerId) {
      const currentIndex = state.players.findIndex(p => p.id === state.currentPlayerId);
      const nextIndex = (currentIndex + 1) % state.players.length;
      dispatch({ type: 'SET_CURRENT_PLAYER', playerId: state.players[nextIndex].id });
      // Timer resets automatically when currentPlayerId changes
    }
  };

  const handleTimerExpired = () => {
    setTimerExpired(false);
    handlePass();
  };

  const button = `flex min-h-11 items-center justify-center gap-2 py-2 px-3 text-primary font-medium rounded-md
    transition-colors text-sm disabled:opacity-40 disabled:cursor-not-allowed`;

  return (
    <div className="bg-paper rounded-lg shadow-md p-3 space-y-3">
      {/* Current Player */}
      {currentPlayer && showTurn && (
        <div className="p-2 bg-surface rounded-md">
          <div className="flex items-center justify-between text-sm">
            <span className="text-primary">{t.gameControls.turn}: <strong>{currentPlayer.name}</strong></span>
            <span className="text-primary">{t.gameControls.score}: <strong>{currentPlayer.score}</strong></span>
          </div>

          {/* Timer Display */}
          {isPro && settings.timerEnabled && timeRemaining !== null && (
            <div className="mt-2 pt-2 border-t border-line">
              <div className="flex items-center justify-center gap-2">
                <ClockIcon className="w-4 h-4 text-primary/60" />
                <span className={`text-2xl font-bold font-mono ${getTimerColor()}`}>
                  {formatTime(timeRemaining)}
                </span>
                {/* Pause/Resume Button */}
                {!timerExpired && (
                  <button
                    onClick={() => setIsTimerRunning(!isTimerRunning)}
                    className={`ml-2 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                      isTimerRunning 
                        ? 'bg-primary hover:bg-primary-hover text-on-primary' 
                        : 'bg-amber-500 hover:bg-amber-600 text-white'
                    }`}
                    title={isTimerRunning ? 'Pause timer' : 'Resume timer'}
                  >
                    {isTimerRunning ? (
                      <PauseIcon className="w-4 h-4" />
                    ) : (
                      <PlayIcon className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
              
              {/* Paused indicator */}
              {!isTimerRunning && !timerExpired && (
                <p className="text-xs text-amber-600 text-center mt-1 animate-pulse">{t.gameControls.timerPaused}</p>
              )}
              
              {/* Timer Expired Warning */}
              {timerExpired && (
                <div className="mt-2 bg-red-100 border border-red-300 rounded-md p-2 text-center">
                  <p className="text-red-600 text-sm font-medium flex items-center justify-center gap-1">
                    <ClockIcon className="w-4 h-4" />
                    Time&apos;s up!
                  </p>
                  <button
                    onClick={handleTimerExpired}
                    className="mt-1 text-xs bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded"
                  >
                    {t.gameControls.passTurn}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {showTurn && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => dispatch({ type: 'UNDO_LAST_WORD' })}
            disabled={!canUndo}
            className={`${button} flex-col !gap-0.5 bg-surface hover:bg-line`}
          >
            <span>{t.gameControls.undoLast}</span>
            {lastWord && (
              <span className="max-w-full truncate text-xs opacity-70">{lastWord.word} (+{lastWord.score})</span>
            )}
          </button>
          <button
            type="button"
            onClick={handlePass}
            disabled={state.players.length < 2}
            className={`${button} bg-accent hover:bg-accent-hover`}
          >
            {t.gameControls.passTurn}
          </button>
        </div>
      )}

      {/* Scoreboard */}
      {showTurn && state.players.length > 0 && (
        <div className="p-2 bg-surface rounded-md">
          <div className="space-y-1">
            {[...state.players]
              .sort((a, b) => b.score - a.score)
              .map((player, index) => (
                <div 
                  key={player.id}
                  className={`flex items-center justify-between px-2 py-1 rounded ${
                    player.id === state.currentPlayerId 
                      ? 'bg-primary text-on-primary' 
                      : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium w-6 flex-shrink-0 ${
                      player.id === state.currentPlayerId ? 'text-accent' : 'text-primary/50'
                    }`}>
                      {index === 0 ? '1st' : index === 1 ? '2nd' : index === 2 ? '3rd' : `${index + 1}th`}
                    </span>
                    <span className={`text-sm font-medium truncate max-w-[100px] ${
                      player.id === state.currentPlayerId ? '' : 'text-primary'
                    }`}>
                      {player.name}
                    </span>
                  </div>
                  <span className={`font-bold text-sm ${
                    player.id === state.currentPlayerId ? '' : 'text-primary'
                  }`}>
                    {player.score}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

      {isPro && settings.wordChecker && (
        <button type="button" onClick={() => setShowWordChecker(true)} className={`${button} w-full bg-surface hover:bg-line`}>
          <MagnifyingGlassIcon className="w-4 h-4" />
          Word Checker
        </button>
      )}

      <div className="flex gap-2">
        <button type="button" onClick={() => openMenu('gameSettings')} className={`${button} flex-auto !gap-1.5 !px-2 bg-surface hover:bg-line`}>
          <UsersIcon className="w-4 h-4 flex-shrink-0" />
          {t.app.gameSettings}
        </button>
        {canUndo && (
          <button type="button" onClick={() => setShowEndGame(true)} className={`${button} flex-auto !gap-1.5 !px-2 bg-accent hover:bg-accent-hover`}>
            <FlagIcon className="w-4 h-4 flex-shrink-0" />
            {t.gameControls.endGame}
          </button>
        )}
      </div>

      {!isPro && <ProBanner onClick={() => openMenu('pro')} />}

      {showEndGame && (
        <EndGameDialog
          onClose={() => setShowEndGame(false)}
          getDurationMinutes={() => Math.round((Date.now() - startedAt.current) / 60000)}
        />
      )}
      {showWordChecker && <WordCheckerDialog onClose={() => setShowWordChecker(false)} />}
    </div>
  );
}
