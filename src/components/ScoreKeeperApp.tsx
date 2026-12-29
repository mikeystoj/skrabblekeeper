'use client';

import { useState } from 'react';
import { useGame } from '@/context/GameContext';
import { MenuProvider } from '@/components/MenuDrawer';
import { TopBar } from '@/components/TopBar';
import { GamePanel } from '@/components/GamePanel';
import { Board } from '@/components/Board';
import { ScoreView } from '@/components/ScoreView';
import { PlayerSetup } from '@/components/PlayerSetup';
import { GameControls } from '@/components/GameControls';
import { Footer } from '@/components/Footer';
import { ViewMode } from '@/lib/types';

// `children` is server-rendered content (About/FAQ) shown before a game starts.
// It is also rendered in the loading state so it is in the initial HTML for crawlers.
export function ScoreKeeperApp({ children }: { children?: React.ReactNode }) {
  const { state, isLoaded } = useGame();
  const [viewMode, setViewMode] = useState<ViewMode>('board');

  // A new game or rematch starts on the board
  const isFresh = state.players.every((p) => p.words.length === 0);
  const [wasFresh, setWasFresh] = useState(isFresh);
  if (isFresh !== wasFresh) {
    setWasFresh(isFresh);
    if (isFresh) setViewMode('board');
  }

  // Show loading state while hydrating from localStorage
  if (!isLoaded) {
    return (
      <>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="w-10 h-10 border-3 border-primary border-t-transparent
              rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-primary">Loading...</p>
          </div>
        </div>
        {children}
      </>
    );
  }

  // Show player setup if game hasn't started
  if (!state.gameStarted) {
    return (
      <MenuProvider>
        <div className="min-h-screen flex flex-col">
          <TopBar />
          <main className="py-6 flex-1">
            <PlayerSetup />
          </main>
          {children}
          <Footer />
        </div>
      </MenuProvider>
    );
  }

  // Main game view. The footer's links are in the menu, under About App
  return (
    <MenuProvider>
      <div className="min-h-screen flex flex-col">
        <TopBar inGame />
        <main className="pt-3 sm:pt-1 pb-6 px-3 flex-1">
          <div className="max-w-[560px] lg:max-w-[856px] mx-auto grid lg:grid-cols-[minmax(0,1fr)_280px] gap-4 items-start">
            <GamePanel viewMode={viewMode} onViewModeChange={setViewMode}>
              {viewMode === 'board' ? <Board /> : <ScoreView />}
            </GamePanel>
            <div>
              <GameControls showTurn={viewMode === 'board'} />
            </div>
          </div>
        </main>
      </div>
    </MenuProvider>
  );
}
