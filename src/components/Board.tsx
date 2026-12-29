'use client';

import { useState } from 'react';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLetterValues } from '@/hooks/useLetterValues';
import { BOARD_SIZE } from '@/lib/constants';
import { calculatePlacedWordScore } from '@/lib/placement';
import type { Direction } from '@/lib/types';
import { BingoConfetti } from './BingoConfetti';
import { BoardSquare } from './BoardSquare';
import { PlaceWordDialog } from './PlaceWordDialog';

export function Board() {
  const { state, dispatch } = useGame();
  const { t } = useLanguage();
  const { getValue } = useLetterValues();
  const [selectedSquare, setSelectedSquare] = useState<{ row: number; col: number } | null>(null);
  const [showBingoCelebration, setShowBingoCelebration] = useState(false);

  const handleSquareClick = (row: number, col: number) => {
    // With pending tiles, only allow removing them
    if (state.pendingTiles.length > 0) {
      if (state.pendingTiles.some((tile) => tile.row === row && tile.col === col)) {
        dispatch({ type: 'REMOVE_PENDING_TILE', row, col });
      }
      return;
    }
    if (state.board[row][col]) return;
    setSelectedSquare({ row, col });
  };

  const handlePlaceWord = (word: string, direction: Direction) => {
    if (!selectedSquare) return;
    const { row, col } = selectedSquare;
    const { totalScore, wordDisplay, isBingo, breakdown } = calculatePlacedWordScore(
      state.board, word, row, col, direction, getValue
    );

    // The reducer handles these in order: place the tiles, then commit them and move to the next player
    dispatch({ type: 'PLACE_WORD', startRow: row, startCol: col, word, direction });
    dispatch({
      type: 'SUBMIT_WORD',
      word: wordDisplay,
      score: totalScore,
      breakdown: breakdown.length > 1 ? breakdown : undefined,
    });

    if (isBingo) setShowBingoCelebration(true);
    setSelectedSquare(null);
  };

  const isSelectable = !!state.currentPlayerId && state.gameStarted;

  return (
    <div className="relative">
      {showBingoCelebration && (
        <BingoConfetti onComplete={() => setShowBingoCelebration(false)} t={t.bingo} />
      )}

      <div
        className="grid gap-0.5 sm:gap-1"
        style={{ gridTemplateColumns: `repeat(${BOARD_SIZE}, minmax(0, 1fr))` }}
      >
        {state.board.map((squares, row) =>
          squares.map((tile, col) => (
            <BoardSquare
              key={`${row}-${col}`}
              row={row}
              col={col}
              tile={tile}
              pendingTile={state.pendingTiles.find((p) => p.row === row && p.col === col) || null}
              onClick={() => handleSquareClick(row, col)}
              isSelectable={isSelectable}
            />
          ))
        )}
      </div>

      {selectedSquare && (
        <PlaceWordDialog
          startRow={selectedSquare.row}
          startCol={selectedSquare.col}
          board={state.board}
          onPlaceWord={handlePlaceWord}
          onClose={() => setSelectedSquare(null)}
          onMoveStart={(row, col) => setSelectedSquare({ row, col })}
        />
      )}
    </div>
  );
}
