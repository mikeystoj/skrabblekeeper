'use client';

import { useState } from 'react';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { EditWordDialog } from './EditWordDialog';
import { PlayerScoreCard } from './PlayerScoreCard';

export function ScoreView() {
  const { state } = useGame();
  const { t } = useLanguage();
  const [editingWord, setEditingWord] = useState<string | null>(null);

  // Sort players by score for ranking
  const sortedPlayers = [...state.players].sort((a, b) => b.score - a.score);
  
  // Create a map of player ID to rank
  const rankMap = new Map<string, number>();
  sortedPlayers.forEach((player, index) => {
    rankMap.set(player.id, index + 1);
  });

  return (
    <div className="bg-paper rounded-md p-3">
      {state.players.length === 0 ? (
        <div className="text-center text-primary opacity-60 py-8">
          {t.scoreView.noWordsYet}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
          {state.players.map((player) => (
            <PlayerScoreCard
              key={player.id}
              player={player}
              isCurrentPlayer={player.id === state.currentPlayerId}
              rank={rankMap.get(player.id) || 0}
              onEditWord={setEditingWord}
            />
          ))}
        </div>
      )}

      {/* Summary Stats */}
      {state.players.length > 0 && (
        <div className="mt-4 p-3 bg-surface rounded-lg">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="text-xl font-bold text-primary">
                {state.players.reduce((sum, p) => sum + p.score, 0)}
              </div>
              <div className="text-xs text-primary opacity-70">{t.scoreView.totalScore}</div>
            </div>
            <div>
              <div className="text-xl font-bold text-primary">
                {state.players.reduce((sum, p) => sum + p.words.length, 0)}
              </div>
              <div className="text-xs text-primary opacity-70">{t.scoreView.words}</div>
            </div>
            <div>
              <div className="text-xl font-bold text-primary">
                {sortedPlayers[0]?.name || '-'}
              </div>
              <div className="text-xs text-primary opacity-70">Leader</div>
            </div>
          </div>
        </div>
      )}
      {editingWord && <EditWordDialog wordId={editingWord} onClose={() => setEditingWord(null)} />}
    </div>
  );
}
