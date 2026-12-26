'use client';

import React, { createContext, useCallback, useContext, useReducer, useEffect } from 'react';
import { GameState, GameAction } from '@/lib/types';
import { STORAGE_KEY } from '@/lib/constants';
import { gameReducer, initialState, STATS_START_ACTION } from '@/lib/gameReducer';

// Context type
interface GameContextType {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
  isLoaded: boolean;
}

const GameContext = createContext<GameContextType | null>(null);

// Provider component
export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, rawDispatch] = useReducer(gameReducer, initialState);
  const dispatch = useCallback<React.Dispatch<GameAction>>((action) => {
    // Track game start in global stats (fire and forget)
    if (action.type === STATS_START_ACTION && typeof window !== 'undefined') {
      fetch('/api/stats', { method: 'PATCH' }).catch(() => {
        // Silently fail - don't block game start
      });
    }
    rawDispatch(action);
  }, []);
  const [isLoaded, setIsLoaded] = React.useState(false);

  // Load state from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Validate the parsed state has expected structure
        if (parsed && parsed.players && Array.isArray(parsed.board)) {
          dispatch({ type: 'LOAD_STATE', state: parsed });
        }
      }
    } catch (error) {
      console.warn('Failed to load game state:', error);
    }
    // Runs after hydration on purpose: localStorage isn't available on the server
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsLoaded(true);
  }, [dispatch]);

  // Save state to localStorage whenever it changes
  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (error) {
        console.warn('Failed to save game state:', error);
      }
    }
  }, [state, isLoaded]);

  return (
    <GameContext.Provider value={{ state, dispatch, isLoaded }}>
      {children}
    </GameContext.Provider>
  );
}

// Hook to use game context
export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}

