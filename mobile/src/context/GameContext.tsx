import React, { createContext, useCallback, useContext, useEffect, useReducer, useState } from 'react';
import { gameReducer, initialState, STATS_START_ACTION } from '@shared/gameReducer';
import type { GameAction, GameState } from '@shared/types';
import { statsGameStarted } from '@/lib/api';
import { loadGameState, saveGameState } from '@/lib/storage';

interface GameContextType {
  state: GameState;
  dispatch: (a: GameAction) => void;
  isLoaded: boolean;
}

const GameContext = createContext<GameContextType | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, rawDispatch] = useReducer(gameReducer, initialState);
  const [isLoaded, setIsLoaded] = useState(false);

  const dispatch = useCallback((action: GameAction) => {
    // Track game start in global stats (fire and forget; never throws)
    if (action.type === STATS_START_ACTION) void statsGameStarted();
    rawDispatch(action);
  }, []);

  // Resume the saved game on launch; corrupt or wrongly shaped data starts fresh
  useEffect(() => {
    let cancelled = false;
    loadGameState().then((saved) => {
      if (cancelled) return;
      if (saved) rawDispatch({ type: 'LOAD_STATE', state: saved });
      setIsLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist every change once the saved game has been loaded
  useEffect(() => {
    if (isLoaded) void saveGameState(state);
  }, [state, isLoaded]);

  return <GameContext.Provider value={{ state, dispatch, isLoaded }}>{children}</GameContext.Provider>;
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) throw new Error('useGame must be used within a GameProvider');
  return context;
}
