'use client';

import { useMemo } from 'react';
import { useGame } from '@/context/GameContext';
import { usePro } from '@/context/ProContext';
import { buildLetterValues } from '@/lib/letterValues';

/**
 * Letter values for the current game: the game's tile set (edition), plus any
 * extra letters Pro users mix in from Pro Settings. Extras never override the
 * edition's own values.
 */
export function useLetterValues() {
  const { state } = useGame();
  const { isPro, settings } = usePro();

  return useMemo(
    () => buildLetterValues(state.tileSet, isPro, settings),
    [state.tileSet, isPro, settings]
  );
}
