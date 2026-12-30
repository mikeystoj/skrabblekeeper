'use client';

import { useEffect, useState } from 'react';
import { usePro, GameHistoryEntry } from '@/context/ProContext';
import { useLanguage } from '@/context/LanguageContext';
import {
  TrophyIcon,
  ChartBarIcon,
  ShareIcon,
} from '@heroicons/react/24/outline';
import { Dialog } from './Dialog';
import { MiniBoard } from './MiniBoard';
import { ShareScores } from './ShareScores';
import { SlidePage } from './SlidePage';

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDuration(minutes: number | null): string {
  if (!minutes) return '-';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

function GameCard({ game }: { game: GameHistoryEntry }) {
  const { t } = useLanguage();
  const [showBoard, setShowBoard] = useState(false);
  const [sharing, setSharing] = useState(false);
  const sortedPlayers = [...game.players].sort((a, b) => b.score - a.score);
  const winner = sortedPlayers[0];

  return (
    <div className="bg-white rounded-lg border border-surface overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-on-primary border-b border-surface flex justify-between items-center">
        <div>
          <p className="text-sm font-medium text-primary">
            {formatDate(game.playedAt)}
          </p>
          <p className="text-xs text-primary/50">
            {game.totalTurns ? `${game.totalTurns} turns` : ''} 
            {game.durationMinutes ? ` • ${formatDuration(game.durationMinutes)}` : ''}
          </p>
        </div>
        {game.settings?.languages && game.settings.languages.length > 0 && (
          <div className="flex gap-1">
            {game.settings.languages.slice(0, 3).map(lang => (
              <span key={lang} className="text-xs bg-surface px-2 py-0.5 rounded">
                {lang.toUpperCase()}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Content: Players + Mini Board */}
      <div className="p-4">
        <div className="flex gap-4">
          {/* Players list */}
          <div className="flex-1 space-y-2">
            {sortedPlayers.map((player, index) => (
              <div 
                key={index}
                className={`flex items-center justify-between p-2 rounded ${
                  index === 0 ? 'bg-accent/20' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  {index === 0 && <TrophyIcon className="w-4 h-4 text-yellow-500" />}
                  <span className={`text-sm ${index === 0 ? 'font-bold' : ''} text-primary`}>
                    {player.name}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-primary/50">
                    {player.words.length} words
                  </span>
                  <span className={`font-bold ${index === 0 ? 'text-primary' : 'text-primary/70'}`}>
                    {player.score}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Mini Board Preview (always visible if board data exists) */}
          {game.boardState && game.boardState.length > 0 && (
            <div className="flex-shrink-0">
              <MiniBoard boardState={game.boardState} />
            </div>
          )}
        </div>

        {/* Toggle to show/hide board on mobile or if no inline board */}
        {game.boardState && game.boardState.length > 0 && (
          <button
            onClick={() => setShowBoard(!showBoard)}
            className="mt-3 text-xs text-primary/60 hover:text-primary 
              transition-colors underline sm:hidden"
          >
            {showBoard ? 'Hide board' : 'Show board'}
          </button>
        )}

        {/* Expanded board view for mobile */}
        {showBoard && game.boardState && (
          <div className="mt-3 flex justify-center sm:hidden">
            <MiniBoard boardState={game.boardState} />
          </div>
        )}

        {/* Top words preview */}
        {winner.words.length > 0 && (
          <div className="mt-3 pt-3 border-t border-surface">
            <p className="text-xs text-primary/50 mb-1">Top words by {winner.name}:</p>
            <div className="flex flex-wrap gap-1">
              {[...winner.words]
                .sort((a, b) => b.score - a.score)
                .slice(0, 5)
                .map((word, i) => (
                  <span 
                    key={i}
                    className="text-xs bg-surface px-2 py-0.5 rounded"
                  >
                    {word.word} ({word.score})
                  </span>
                ))}
            </div>
          </div>
        )}

        {!!game.boardState?.length && (
          <button
            type="button"
            onClick={() => setSharing(true)}
            className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-line px-3 text-sm font-medium text-primary hover:bg-surface"
          >
            <ShareIcon className="w-4 h-4" />
            {t.app.shareImage}
          </button>
        )}
      </div>

      {sharing && game.boardState && (
        <Dialog label={t.app.shareImage} onClose={() => setSharing(false)}>
          <div className="bg-paper rounded-xl shadow-xl max-w-sm w-full max-h-full overflow-hidden flex flex-col">
            <div className="bg-primary px-5 py-4">
              <h2 className="text-lg font-bold text-on-primary">{t.app.shareImage}</h2>
              <p className="text-on-primary/70 text-sm">{formatDate(game.playedAt)}</p>
            </div>
            <ShareScores players={game.players} tiles={game.boardState} onBack={() => setSharing(false)} />
          </div>
        </Dialog>
      )}
    </div>
  );
}

export function GameHistoryPage({ onBack }: { onBack: () => void }) {
  const { gameHistory, isLoadingHistory, loadGameHistory } = usePro();
  const { t } = useLanguage();

  useEffect(() => {
    void loadGameHistory();
  }, [loadGameHistory]);

  // Calculate stats
  const totalGames = gameHistory.length;
  const avgScore = totalGames > 0
    ? Math.round(
        gameHistory.reduce((acc, game) => {
          const maxScore = Math.max(...game.players.map(p => p.score));
          return acc + maxScore;
        }, 0) / totalGames
      )
    : 0;

  return (
    <SlidePage title={t.gameHistory.title} onBack={onBack}>
      {/* Stats */}
      <div className="px-5 py-4 bg-on-primary border-b border-surface flex justify-around">
        <div className="text-center">
          <p className="text-2xl font-bold text-primary">{totalGames}</p>
          <p className="text-xs text-primary/50">{t.gameHistory.players}</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-primary">{avgScore}</p>
          <p className="text-xs text-primary/50">Avg High Score</p>
        </div>
      </div>

      {/* Games List */}
      <div className="p-5 space-y-3">
        {isLoadingHistory ? (
          <div className="text-center py-8">
            <div className="w-8 h-8 border-3 border-primary border-t-transparent 
              rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-sm text-primary/50">{t.common.loading}</p>
          </div>
        ) : gameHistory.length === 0 ? (
          <div className="text-center py-8">
            <ChartBarIcon className="w-12 h-12 text-primary/30 mx-auto mb-2" />
            <p className="text-primary font-medium">{t.gameHistory.noGames}</p>
            <p className="text-sm text-primary/50">
              {t.gameHistory.noGames}
            </p>
          </div>
        ) : (
          gameHistory.map(game => (
            <GameCard key={game.id} game={game} />
          ))
        )}
      </div>
    </SlidePage>
  );
}
