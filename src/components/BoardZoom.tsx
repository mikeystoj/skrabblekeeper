'use client';

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BOARD, getZoomView } from '@/lib/boardZoom';
import { BOARD_SIZE } from '@/lib/constants';
import { getPreviewSquares, type Board } from '@/lib/placement';
import type { Direction } from '@/lib/types';
import { BoardSquare } from './BoardSquare';

interface BoardZoomProps {
  board: Board;
  startRow: number;
  startCol: number;
  direction: Direction;
  word: string;
  /** Tapping another empty square starts the word there instead. */
  onSelect: (row: number, col: number) => void;
}

/** Zoomed-in board that follows the word being typed, so it is always in view. */
export function BoardZoom({ board, startRow, startCol, direction, word, onSelect }: BoardZoomProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState<{ width: number; height: number } | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setArea({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const preview = useMemo(
    () => new Map(
      getPreviewSquares(board, startRow, startCol, direction, word).map((s) => [`${s.row}-${s.col}`, s.letter])
    ),
    [board, startRow, startCol, direction, word]
  );

  const view = area && getZoomView(area.width, area.height, startRow, startCol, direction, word.length);

  return (
    <div
      ref={ref}
      className="relative overflow-hidden bg-primary flex-1 min-h-[110px] sm:flex-none sm:h-72"
      // Keeps the typing cursor (and the phone keyboard) where it is
      onMouseDown={(e) => e.preventDefault()}
    >
      {view && (
        <div
          className="absolute left-0 top-0 grid gap-0.5 transition-transform duration-200 ease-out motion-reduce:transition-none"
          style={{
            width: BOARD,
            height: BOARD,
            gridTemplateColumns: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          }}
        >
          {board.map((squares, row) =>
            squares.map((tile, col) => (
              <BoardSquare
                key={`${row}-${col}`}
                row={row}
                col={col}
                tile={tile}
                pendingTile={null}
                isPreview={preview.has(`${row}-${col}`)}
                previewLetter={preview.get(`${row}-${col}`)}
                onClick={() => onSelect(row, col)}
                isSelectable
                tabIndex={-1}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
