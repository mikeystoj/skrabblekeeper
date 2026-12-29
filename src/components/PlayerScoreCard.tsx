'use client';

import { useState } from 'react';
import { PencilIcon } from '@heroicons/react/24/outline';
import { Player } from '@/lib/types';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';

interface PlayerScoreCardProps {
  player: Player;
  isCurrentPlayer: boolean;
  rank: number;
  onEditWord: (wordId: string) => void;
}

export function PlayerScoreCard({ player, isCurrentPlayer, rank, onEditWord }: PlayerScoreCardProps) {
  const { dispatch } = useGame();
  const { t } = useLanguage();
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(player.name);

  const handleSaveEdit = () => {
    if (editName.trim() && editName !== player.name) {
      dispatch({ type: 'UPDATE_PLAYER_NAME', playerId: player.id, name: editName.trim() });
    }
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditName(player.name);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveEdit();
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  };

  // The current player's header is dark, so everything on it switches to light
  const rankColors = rank !== 1
    ? 'bg-paper text-primary'
    : isCurrentPlayer ? 'bg-accent text-primary' : 'bg-primary text-on-primary';

  return (
    <div className={`overflow-hidden rounded-lg bg-white ${isCurrentPlayer ? 'border-2 border-primary' : 'border border-line'}`}>
      <div className={`flex items-center justify-between gap-2 px-3 py-2 ${isCurrentPlayer ? 'bg-primary text-on-primary' : 'bg-surface text-primary'}`}>
        <div className="flex min-w-0 items-center gap-2">
          <span className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${rankColors}`}>
            {rank}
          </span>
          {isEditing ? (
            <input
              type="text"
              aria-label={player.name}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={20}
              className="w-32 rounded border border-line bg-white px-2 py-1 text-sm font-bold text-primary"
              autoFocus
            />
          ) : (
            <>
              <h3 className="truncate font-bold">{player.name}</h3>
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="rounded p-1.5 opacity-70 hover:opacity-100"
                aria-label="Edit player"
              >
                <PencilIcon className="w-3.5 h-3.5" />
              </button>
              {isCurrentPlayer && (
                <span className="flex-shrink-0 rounded-full bg-surface px-2 py-0.5 text-xs text-primary">{t.scoreView.currentPlayer}</span>
              )}
            </>
          )}
        </div>
        <span className="text-2xl font-bold">{player.score}</span>
      </div>

      {isEditing && (
        <div className="flex gap-2 px-3 pt-3">
          <button type="button" onClick={handleSaveEdit} className="flex-1 py-1.5 px-2 bg-primary text-on-primary font-medium rounded text-sm">
            {t.common.save}
          </button>
          <button type="button" onClick={handleCancelEdit} className="flex-1 py-1.5 px-2 bg-surface text-primary font-medium rounded text-sm">
            {t.common.cancel}
          </button>
        </div>
      )}

      <div className="p-3 text-primary">
        <h4 className="text-xs font-medium opacity-70">{t.scoreView.words} ({player.words.length})</h4>
        {player.words.length === 0 ? (
          <p className="mt-2 text-xs italic opacity-60">{t.scoreView.noWordsYet}</p>
        ) : (
          <ul className="mt-1 max-h-72 divide-y divide-surface overflow-y-auto">
            {player.words.slice().reverse().map((word) => {
              const parts = word.word.split(' + ');
              const breakdown = word.breakdown && word.breakdown.length > 1 ? word.breakdown : null;
              return (
                <li key={word.id}>
                  <button
                    type="button"
                    onClick={() => onEditWord(word.id)}
                    title={t.app.editWord}
                    className="w-full rounded px-1 py-2 text-left hover:bg-on-primary"
                  >
                    <span className="flex items-center justify-between text-sm font-bold">
                      {breakdown ? breakdown[0].word : parts[0]}
                      <span className="flex items-center gap-1.5">
                        +{word.score}
                        <PencilIcon className="w-3 h-3 opacity-50" />
                      </span>
                    </span>
                    {breakdown ? (
                      <span className="mt-1 flex flex-wrap items-center gap-1 text-[11px]">
                        <span className="italic opacity-60">breakdown:</span>
                        {breakdown.map((item, i) => (
                          <span key={i} className="rounded bg-surface px-1.5 py-0.5">
                            {item.word} <strong>+{item.score}</strong>
                          </span>
                        ))}
                      </span>
                    ) : parts.length > 1 && (
                      <span className="mt-1 block text-[11px] opacity-70">also formed: {parts.slice(1).join(', ')}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
