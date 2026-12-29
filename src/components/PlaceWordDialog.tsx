'use client';

import { useMemo, useRef, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { usePro } from '@/context/ProContext';
import { useLetterValues } from '@/hooks/useLetterValues';
import { useVisualViewport } from '@/hooks/useVisualViewport';
import { checkWord } from '@/lib/clientApi';
import { ALPHABET, BOARD_SIZE } from '@/lib/constants';
import {
  type Board,
  calculatePlacedWordScore,
  checkFirstWordCoversCenter,
  checkWordConnectsToBoard,
  filterWordInput,
  getAvailableSpaces,
  getIntersections,
  guessDirection,
  isBoardEmpty,
  refineDirection,
} from '@/lib/placement';
import type { Direction } from '@/lib/types';
import { BoardZoom } from './BoardZoom';
import { Dialog } from './Dialog';

interface PlaceWordDialogProps {
  startRow: number;
  startCol: number;
  board: Board;
  onPlaceWord: (word: string, direction: Direction) => void;
  onClose: () => void;
  /** Start the word on a different square (tapped on the zoomed board). */
  onMoveStart: (row: number, col: number) => void;
}

type CheckStatus = 'idle' | 'checking' | 'valid' | 'invalid';

/** The typed word plus any tiles already on the board right before and after it. */
function getFullWord(board: Board, word: string, row: number, col: number, direction: Direction): string {
  const dr = direction === 'vertical' ? 1 : 0;
  const dc = 1 - dr;
  let prefix = '';
  for (let r = row - dr, c = col - dc; r >= 0 && c >= 0 && board[r][c]; r -= dr, c -= dc) {
    prefix = board[r][c]!.letter + prefix;
  }
  let suffix = '';
  for (
    let r = row + dr * word.length, c = col + dc * word.length;
    r < BOARD_SIZE && c < BOARD_SIZE && board[r][c];
    r += dr, c += dc
  ) {
    suffix += board[r][c]!.letter;
  }
  return (prefix + word + suffix).toUpperCase();
}

export function PlaceWordDialog({ startRow, startCol, board, onPlaceWord, onClose, onMoveStart }: PlaceWordDialogProps) {
  const { isPro, settings } = usePro();
  const { t } = useLanguage();
  const { baseLetters, extraLetters, getValue } = useLetterValues();
  const viewport = useVisualViewport();
  const inputRef = useRef<HTMLInputElement>(null);
  const [word, setWord] = useState('');
  const [direction, setDirection] = useState<Direction>(() => guessDirection(board, startRow, startCol));
  // Once the player picks a direction themselves, stop guessing
  const [directionLocked, setDirectionLocked] = useState(false);
  const [showBlankPicker, setShowBlankPicker] = useState(false);
  const [checkStatus, setCheckStatus] = useState<CheckStatus>('idle');
  const [checkFailed, setCheckFailed] = useState(false);
  // Ignores answers for a word that has since changed
  const checkId = useRef(0);

  const wordCheckerEnabled = isPro && settings.wordChecker;
  const spaces = {
    horizontal: getAvailableSpaces(board, startRow, startCol, 'horizontal'),
    vertical: getAvailableSpaces(board, startRow, startCol, 'vertical'),
  };
  const maxLength = spaces[direction];
  const isFull = word.length >= maxLength;

  const intersections = useMemo(
    () => getIntersections(board, word, startRow, startCol, direction),
    [board, word, startRow, startCol, direction]
  );
  const hasConflicts = intersections.some((i) => !i.matches);
  const connectsToBoard = !word || checkWordConnectsToBoard(board, word, startRow, startCol, direction);
  const coversCenter =
    !word || !isBoardEmpty(board) || checkFirstWordCoversCenter(word, startRow, startCol, direction);
  const hasPlacementError = !connectsToBoard || !coversCenter;
  const canSubmit = word.length > 0 && !hasConflicts && !hasPlacementError;
  const fullWord = getFullWord(board, word, startRow, startCol, direction);

  // The score this move will get: bonus squares, crossing words and the 7-tile bonus included
  const score = word
    ? calculatePlacedWordScore(board, word, startRow, startCol, direction, getValue).totalScore
    : 0;

  const resetCheck = () => {
    checkId.current++;
    setCheckStatus('idle');
    setCheckFailed(false);
  };

  const changeWord = (next: string) => {
    if (next !== word) resetCheck();
    setWord(next);
    if (!directionLocked) {
      setDirection(
        next
          ? refineDirection(board, next, startRow, startCol, direction)
          : guessDirection(board, startRow, startCol)
      );
    }
  };

  const addLetter = (letter: string) => {
    if (!isFull) changeWord(word + letter);
    inputRef.current?.focus();
  };

  const handleDirectionChange = (next: Direction) => {
    resetCheck();
    setDirectionLocked(true);
    setDirection(next);
    setWord(word.slice(0, spaces[next]));
    inputRef.current?.focus();
  };

  // Start the word on another square, keeping the letters typed so far
  const handleMoveStart = (row: number, col: number) => {
    if (row === startRow && col === startCol) return;
    const next = refineDirection(board, word, row, col, guessDirection(board, row, col));
    resetCheck();
    setDirectionLocked(false);
    setDirection(next);
    setWord(word.slice(0, getAvailableSpaces(board, row, col, next)));
    onMoveStart(row, col);
  };

  const handleCheckWord = async () => {
    if (fullWord.length < 2) return;
    resetCheck();
    const id = checkId.current;
    setCheckStatus('checking');
    const result = await checkWord(fullWord);
    if (id !== checkId.current) return;
    setCheckStatus(result ? (result.isValid ? 'valid' : 'invalid') : 'idle');
    setCheckFailed(!result);
  };

  const handleSubmit = () => {
    if (canSubmit) onPlaceWord(word, direction);
  };

  const letterButton = 'relative aspect-square flex items-center justify-center font-bold text-sm rounded transition-all';

  return (
    <Dialog
      label="Place a Word"
      onClose={showBlankPicker ? () => setShowBlankPicker(false) : onClose}
      className="items-stretch sm:items-center justify-center sm:p-4"
      style={viewport.keyboardOpen ? { height: viewport.height, top: viewport.top } : undefined}
    >
      <div className="relative flex w-full flex-col overflow-hidden bg-paper sm:max-h-full sm:max-w-lg sm:rounded-xl sm:shadow-xl">
        <BoardZoom
          board={board}
          startRow={startRow}
          startCol={startCol}
          direction={direction}
          word={word}
          onSelect={handleMoveStart}
        />

        <div className="min-h-0 shrink overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex flex-1 rounded-md bg-surface p-1">
              {(['horizontal', 'vertical'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={direction === d}
                  onClick={() => handleDirectionChange(d)}
                  className={`flex-1 py-2 px-2 rounded text-sm font-medium transition-all ${
                    direction === d ? 'bg-primary text-on-primary' : 'text-primary hover:bg-line'
                  }`}
                >
                  {d === 'horizontal' ? `→ ${t.board.horizontal}` : `↓ ${t.board.vertical}`}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.cancel}
              className="h-10 w-10 text-3xl leading-none text-primary hover:bg-surface rounded-lg"
            >
              ×
            </button>
          </div>

          <div className="flex gap-2">
            <input
              ref={inputRef}
              data-autofocus
              type="text"
              aria-label="Word"
              value={word}
              onChange={(e) =>
                changeWord(filterWordInput(e.target.value, word, [...ALPHABET, ...baseLetters, ...extraLetters], maxLength))
              }
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              placeholder="Type letters..."
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              enterKeyHint="done"
              maxLength={maxLength}
              className={`min-w-0 flex-1 px-3 py-2 text-lg font-bold tracking-widest text-center border rounded-md
                focus:outline-none focus:ring-1 focus:ring-primary text-primary uppercase
                ${checkStatus === 'valid' ? 'border-green-500 bg-green-50' :
                  checkStatus === 'invalid' ? 'border-red-400 bg-red-50' : 'border-line bg-white'}`}
            />
            {wordCheckerEnabled && word.length >= 2 && (
              <button
                type="button"
                onClick={() => void handleCheckWord()}
                disabled={checkStatus === 'checking'}
                className={`px-3 py-2 rounded-md font-medium text-sm transition-all whitespace-nowrap ${
                  checkStatus === 'checking' ? 'bg-surface text-primary/50 cursor-wait' :
                  checkStatus === 'valid' ? 'bg-green-600 text-white' :
                  checkStatus === 'invalid' ? 'bg-red-500 text-white' : 'bg-accent hover:bg-accent-hover text-primary'
                }`}
              >
                {checkStatus === 'checking' ? '...' : checkStatus === 'valid' ? '✓' : checkStatus === 'invalid' ? '✗' : 'Check'}
              </button>
            )}
          </div>
          <div className="mt-1 mb-3 flex items-center justify-between gap-2 text-xs">
            <p className="text-primary/60">
              {word.length}/{maxLength} letters
              {wordCheckerEnabled && word && fullWord !== word.toUpperCase() && (
                <span className="ml-2 text-primary/80">(checking: <strong>{fullWord}</strong>)</span>
              )}
            </p>
            <p role="status" className="font-medium">
              {checkStatus === 'valid' && <span className="text-green-700">✓ Valid: {fullWord}</span>}
              {checkStatus === 'invalid' && <span className="text-red-600">✗ Not found: {fullWord}</span>}
              {checkFailed && <span className="text-amber-700">Check failed</span>}
            </p>
          </div>

          {(hasConflicts || hasPlacementError) && (
            <p role="alert" className={`mb-3 p-2 rounded text-xs ${hasConflicts ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>
              ⚠️ {hasConflicts
                ? 'Letter conflict - change word to match existing tiles'
                : !coversCenter
                  ? 'First word must cover the center star (★)'
                  : 'Word must connect to existing tiles on the board'}
            </p>
          )}

          <div className="mb-3 grid grid-cols-10 gap-1" onMouseDown={(e) => e.preventDefault()}>
            {/* The phone keyboard already has these */}
            {!viewport.keyboardOpen && baseLetters.map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => addLetter(letter)}
                disabled={isFull}
                className={`${letterButton} bg-surface hover:bg-line disabled:opacity-40 text-primary`}
              >
                {letter}
                <span className="absolute bottom-0 right-0.5 text-[8px] opacity-60">{getValue(letter)}</span>
              </button>
            ))}
            {extraLetters.map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => addLetter(letter)}
                disabled={isFull}
                className={`${letterButton} bg-primary hover:bg-primary-hover disabled:opacity-40 text-on-primary`}
              >
                {letter}
                <span className="absolute bottom-0 right-0.5 text-[8px] opacity-80">{getValue(letter)}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowBlankPicker(true)}
              disabled={isFull}
              aria-label="Blank tile (0 points)"
              title="Blank tile (0 points)"
              className={`${letterButton} bg-stone-100 hover:bg-stone-200 disabled:opacity-40 text-stone-600 border-2 border-dashed border-stone-400`}
            >
              ?
            </button>
            <button
              type="button"
              onClick={() => {
                changeWord(word.slice(0, -1));
                inputRef.current?.focus();
              }}
              disabled={!word}
              aria-label="Backspace"
              className={`${letterButton} bg-accent hover:bg-accent-hover disabled:opacity-40 text-primary`}
            >
              ←
            </button>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className={`w-full py-3 px-3 font-bold rounded-md transition-colors ${
              hasConflicts || hasPlacementError
                ? 'bg-red-100 text-red-700 cursor-not-allowed'
                : 'bg-primary hover:bg-primary-hover text-on-primary disabled:opacity-40'
            }`}
          >
            {hasConflicts ? 'Fix Conflicts' : hasPlacementError ? 'Invalid Placement' : `Place Word${word ? ` +${score}` : ''}`}
          </button>
        </div>

        {showBlankPicker && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center p-4">
            <div className="bg-paper rounded-lg p-4 max-w-xs w-full max-h-full overflow-y-auto shadow-xl">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-bold text-primary">Choose letter for blank tile</h3>
                <button
                  type="button"
                  onClick={() => setShowBlankPicker(false)}
                  aria-label={t.common.cancel}
                  className="h-8 w-8 text-primary text-2xl leading-none"
                >
                  ×
                </button>
              </div>
              <p className="text-xs text-primary/60 mb-3">Blank tiles are worth 0 points but can represent any letter.</p>
              <div className="grid grid-cols-7 gap-1">
                {[...baseLetters, ...extraLetters].map((letter) => (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => {
                      // Lowercase marks a blank tile
                      setShowBlankPicker(false);
                      addLetter(letter.toLowerCase());
                    }}
                    className={`${letterButton} bg-stone-100 hover:bg-stone-300 text-stone-700 border border-stone-300`}
                  >
                    {letter}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
