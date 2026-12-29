'use client';

import { BOARD_LAYOUT, MULTIPLIER_COLORS } from '@/lib/constants';
import { PlacedTile } from '@/lib/types';
import { useLetterValues } from '@/hooks/useLetterValues';
import { isBlankTile } from '@/lib/scoring';

interface BoardSquareProps {
  row: number;
  col: number;
  tile: PlacedTile | null;
  pendingTile: PlacedTile | null;
  previewLetter?: string;
  isPreview?: boolean;
  onClick: () => void;
  isSelectable: boolean;
  tabIndex?: number;
}

export function BoardSquare({ 
  row, 
  col, 
  tile, 
  pendingTile,
  previewLetter,
  isPreview = false,
  onClick, 
  isSelectable,
  tabIndex,
}: BoardSquareProps) {
  const multiplier = BOARD_LAYOUT[row][col];
  const colors = (multiplier && MULTIPLIER_COLORS[multiplier]) || MULTIPLIER_COLORS['default'];
  
  const displayTile = tile || pendingTile;
  const isPending = !!pendingTile;
  
  // Check if the tile is a blank (lowercase letter)
  const tileIsBlank = displayTile ? isBlankTile(displayTile.letter) : false;
  const previewIsBlank = previewLetter ? isBlankTile(previewLetter) : false;
  
  // Value from this game's tile set (and any Pro extra letters)
  const { getValue: getLetterValue } = useLetterValues();
  
  // Get letter value for display (blank tiles = 0)
  const letterValue = displayTile 
    ? (tileIsBlank ? 0 : getLetterValue(displayTile.letter))
    : previewLetter 
      ? (previewIsBlank ? 0 : getLetterValue(previewLetter))
      : 0;

  // Determine background styling
  const getBackgroundClass = () => {
    if (displayTile) {
      if (tileIsBlank) {
        // Blank tiles have a distinct appearance with dashed border
        return isPending
          ? 'bg-stone-200 text-stone-700 shadow-md scale-105'
          : 'bg-stone-100 text-stone-600 shadow-sm';
      }
      return isPending
        ? 'bg-paper text-primary ring-2 ring-primary shadow-md scale-105'
        : 'bg-on-primary text-primary shadow-sm';
    }
    if (isPreview && previewLetter) {
      if (previewIsBlank) {
        return 'bg-stone-200 text-stone-600 shadow-sm';
      }
      return 'bg-surface text-primary ring-1 ring-primary shadow-sm';
    }
    if (isPreview) {
      return 'bg-line/50 ring-1 ring-primary/50';
    }
    return `${colors.bg} ${colors.text}`;
  };
  
  // Get border class - blank tiles get dashed border
  const getBorderClass = () => {
    if (tileIsBlank || previewIsBlank) {
      return 'border-2 border-dashed border-stone-500';
    }
    return 'border border-primary/20';
  };

  return (
    <button
      type="button"
      tabIndex={tabIndex}
      aria-label={`${String.fromCharCode(65 + col)}${row + 1}${displayTile ? ` ${displayTile.letter.toUpperCase()}` : ''}`}
      onClick={onClick}
      disabled={!isSelectable || !!tile}
      className={`
        relative w-full aspect-square flex items-center justify-center
        text-xs font-bold rounded-sm transition-all duration-150
        ${getBackgroundClass()}
        ${isSelectable && !tile 
          ? 'hover:brightness-110 hover:scale-105 cursor-pointer' 
          : tile 
            ? 'cursor-default' 
            : 'cursor-not-allowed opacity-70'
        }
        ${getBorderClass()}
      `}
    >
      {displayTile ? (
        <>
          <span className="text-sm sm:text-base font-bold">
            {displayTile.letter.toUpperCase()}
          </span>
          <span className="absolute bottom-0.5 right-0.5 text-[8px] sm:text-[10px] font-medium opacity-70">
            {letterValue}
          </span>
        </>
      ) : previewLetter ? (
        <>
          <span className="text-sm sm:text-base font-bold opacity-90">
            {previewLetter.toUpperCase()}
          </span>
          <span className="absolute bottom-0.5 right-0.5 text-[8px] sm:text-[10px] font-medium opacity-50">
            {letterValue}
          </span>
        </>
      ) : (
        <span className="text-[8px] sm:text-[10px] opacity-60">
          {colors.label}
        </span>
      )}
    </button>
  );
}
