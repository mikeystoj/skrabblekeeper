'use client';

import { BOARD_LAYOUT, MULTIPLIER_COLORS } from '@/lib/constants';

// Mini board component for game history - matches main board color palette
export function MiniBoard({ boardState }: { boardState: { letter: string; row: number; col: number }[] | null }) {
  if (!boardState || boardState.length === 0) {
    return (
      <div className="text-xs text-primary/40 text-center py-4">
        No board data available
      </div>
    );
  }

  // Create a 15x15 grid
  const grid: (string | null)[][] = Array(15).fill(null).map(() => Array(15).fill(null));
  
  // Fill in the letters
  for (const tile of boardState) {
    if (tile.row >= 0 && tile.row < 15 && tile.col >= 0 && tile.col < 15) {
      grid[tile.row][tile.col] = tile.letter;
    }
  }

  const squareColor = (row: number, col: number) => MULTIPLIER_COLORS[BOARD_LAYOUT[row]?.[col] ?? 'default'].bg;

  return (
    <div 
      className="grid gap-[1px] p-1.5 bg-primary rounded-md shadow-md"
      style={{ 
        gridTemplateColumns: 'repeat(15, 1fr)',
        width: '100%',
        maxWidth: '180px',
      }}
    >
      {grid.map((row, rowIndex) =>
        row.map((letter, colIndex) => (
          <div
            key={`${rowIndex}-${colIndex}`}
            className={`aspect-square flex items-center justify-center text-[5px] font-bold rounded-[1px]
              ${letter 
                ? 'bg-on-primary text-primary shadow-sm' 
                : squareColor(rowIndex, colIndex)
              }`}
          >
            {letter?.toUpperCase() || ''}
          </div>
        ))
      )}
    </div>
  );
}
