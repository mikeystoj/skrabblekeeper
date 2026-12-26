'use client';

import { useState, useMemo, useEffect } from 'react';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { BoardSquare } from './BoardSquare';
import { BOARD_SIZE, BINGO_BONUS } from '@/lib/constants';
import { useLetterValues } from '@/hooks/useLetterValues';
import { isBlankTile } from '@/lib/scoring';
import { Direction } from '@/lib/types';
import {
  type Board as BoardGrid,
  calculatePlacedWordScore,
  getAvailableSpaces,
  getIntersections,
  checkWordConnectsToBoard,
  checkFirstWordCoversCenter,
  isBoardEmpty,
  getPreviewSquares,
  filterWordInput,
  faceValuePreview,
} from '@/lib/placement';

interface PreviewSquare {
  row: number;
  col: number;
  letter?: string;
}

// Confetti component for Bingo celebration
function BingoConfetti({ onComplete, t }: { onComplete: () => void; t: { title: string; subtitle: string; bonusPoints: string; letsGo: string } }) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 4000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  // Generate confetti pieces once (lazy state initializer keeps render pure)
  const [confettiPieces] = useState(() => {
    const pieces = [];
    const colors = ['#1e3a5f', '#c4a882', '#f5f0e8', '#3d5a80', '#e8dfd2', '#ffd700', '#ff6b6b', '#4ecdc4'];
    
    for (let i = 0; i < 100; i++) {
      pieces.push({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.5,
        duration: 2 + Math.random() * 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 6 + Math.random() * 8,
        rotation: Math.random() * 360,
        round: Math.random() > 0.5,
      });
    }
    return pieces;
  });

  return (
    <div 
      className="fixed inset-0 z-50 pointer-events-none overflow-hidden"
      style={{ perspective: '1000px' }}
    >
      {/* Confetti pieces */}
      {confettiPieces.map((piece) => (
        <div
          key={piece.id}
          className="absolute animate-confetti-fall"
          style={{
            left: `${piece.left}%`,
            top: '-20px',
            width: `${piece.size}px`,
            height: `${piece.size}px`,
            backgroundColor: piece.color,
            borderRadius: piece.round ? '50%' : '2px',
            transform: `rotate(${piece.rotation}deg)`,
            animationDelay: `${piece.delay}s`,
            animationDuration: `${piece.duration}s`,
          }}
        />
      ))}
      
      {/* Center celebration message */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-auto">
        <div 
          className="bg-[#1e3a5f] text-[#f5f0e8] px-8 py-6 rounded-2xl shadow-2xl 
            animate-bounce-in text-center transform"
          onClick={onComplete}
        >
          <div className="text-4xl mb-2">🎉</div>
          <h2 className="text-2xl font-bold mb-1">{t.title}</h2>
          <p className="text-[#c4a882] font-medium">{t.subtitle}</p>
          <p className="text-[#f5f0e8]/70 text-sm mt-2">+{BINGO_BONUS} {t.bonusPoints}</p>
          <button 
            className="mt-4 px-4 py-2 bg-[#c4a882] hover:bg-[#b39872] text-[#1e3a5f] 
              font-bold rounded-lg transition-colors text-sm"
          >
            {t.letsGo}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Board() {
  const { state, dispatch } = useGame();
  const { t } = useLanguage();
  const { getValue: getTileValue } = useLetterValues();
  const [selectedSquare, setSelectedSquare] = useState<{ row: number; col: number } | null>(null);
  const [previewWord, setPreviewWord] = useState('');
  const [previewDirection, setPreviewDirection] = useState<Direction>('horizontal');
  const [showBingoCelebration, setShowBingoCelebration] = useState(false);

  // Calculate preview squares based on current input in the letter picker
  const previewSquares = useMemo((): PreviewSquare[] => {
    if (!selectedSquare) return [];
    return getPreviewSquares(
      state.board,
      selectedSquare.row,
      selectedSquare.col,
      previewDirection,
      previewWord,
      state.pendingTiles
    );
  }, [selectedSquare, previewWord, previewDirection, state.board, state.pendingTiles]);

  const handleSquareClick = (row: number, col: number) => {
    // If there are pending tiles, don't allow opening a new letter picker
    // User must submit or clear current word first
    if (state.pendingTiles.length > 0) {
      // If clicking on a pending tile, remove it
      const pendingTile = state.pendingTiles.find(t => t.row === row && t.col === col);
      if (pendingTile) {
        dispatch({ type: 'REMOVE_PENDING_TILE', row, col });
      }
      // Otherwise ignore the click - they need to submit or clear first
      return;
    }

    // If square is occupied by committed tile, do nothing
    if (state.board[row][col]) return;

    // Open letter picker with this starting position
    setSelectedSquare({ row, col });
    setPreviewWord('');
    setPreviewDirection('horizontal');
  };

  const handlePlaceWord = (word: string, direction: Direction) => {
    if (selectedSquare) {
      // Calculate score before placing
      const { totalScore, wordDisplay, isBingo, breakdown } = calculatePlacedWordScore(
        state.board,
        word, 
        selectedSquare.row, 
        selectedSquare.col, 
        direction,
        getTileValue
      );
      
      // Place the word (adds to pending tiles)
      dispatch({
        type: 'PLACE_WORD',
        startRow: selectedSquare.row,
        startCol: selectedSquare.col,
        word,
        direction,
      });
      
      // Show bingo celebration if 7 tiles used
      if (isBingo) {
        setShowBingoCelebration(true);
      }
      
      // Immediately submit the word (commits tiles and moves to next player)
      // Use setTimeout to ensure PLACE_WORD is processed first
      setTimeout(() => {
        dispatch({
          type: 'SUBMIT_WORD',
          word: wordDisplay,
          score: totalScore,
          breakdown: breakdown.length > 1 ? breakdown : undefined,
        });
      }, 0);
      
      setSelectedSquare(null);
      setPreviewWord('');
    }
  };

  const handleClosePicker = () => {
    setSelectedSquare(null);
    setPreviewWord('');
  };

  // Callback to update preview from LetterPicker
  const handlePreviewUpdate = (word: string, direction: Direction) => {
    setPreviewWord(word);
    setPreviewDirection(direction);
  };

  const isSelectable = !!state.currentPlayerId && state.gameStarted;

  // Check if a square is in the preview path
  const getPreviewInfo = (row: number, col: number): { isPreview: boolean; letter?: string } => {
    const preview = previewSquares.find(p => p.row === row && p.col === col);
    if (preview) {
      return { isPreview: true, letter: preview.letter };
    }
    return { isPreview: false };
  };

  return (
    <div className="relative">
      {/* Bingo Celebration */}
      {showBingoCelebration && (
        <BingoConfetti onComplete={() => setShowBingoCelebration(false)} t={t.bingo} />
      )}

      {/* Board Grid */}
      <div 
        className="grid gap-0.5 sm:gap-1 p-2 sm:p-3 bg-[#1e3a5f] rounded-lg shadow-lg mx-auto"
        style={{ 
          gridTemplateColumns: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
          maxWidth: '560px',
        }}
      >
        {Array.from({ length: BOARD_SIZE }).map((_, row) =>
          Array.from({ length: BOARD_SIZE }).map((_, col) => {
            const tile = state.board[row][col];
            const pendingTile = state.pendingTiles.find(t => t.row === row && t.col === col) || null;
            const { isPreview, letter: previewLetter } = getPreviewInfo(row, col);
            
            return (
              <BoardSquare
                key={`${row}-${col}`}
                row={row}
                col={col}
                tile={tile}
                pendingTile={pendingTile}
                previewLetter={previewLetter}
                isPreview={isPreview}
                onClick={() => handleSquareClick(row, col)}
                isSelectable={isSelectable}
              />
            );
          })
        )}
      </div>

      {/* Letter Picker Modal */}
      {selectedSquare && (
        <LetterPickerWithPreview
          startRow={selectedSquare.row}
          startCol={selectedSquare.col}
          board={state.board}
          onPlaceWord={handlePlaceWord}
          onClose={handleClosePicker}
          onPreviewUpdate={handlePreviewUpdate}
        />
      )}
    </div>
  );
}

// Wrapper component that passes preview updates to parent
interface LetterPickerWithPreviewProps {
  startRow: number;
  startCol: number;
  board: BoardGrid;
  onPlaceWord: (word: string, direction: Direction) => void;
  onClose: () => void;
  onPreviewUpdate: (word: string, direction: Direction) => void;
}

function LetterPickerWithPreview({
  startRow,
  startCol,
  board,
  onPlaceWord,
  onClose,
  onPreviewUpdate,
}: LetterPickerWithPreviewProps) {
  return (
    <LetterPickerEnhanced
      startRow={startRow}
      startCol={startCol}
      board={board}
      onPlaceWord={onPlaceWord}
      onClose={onClose}
      onPreviewUpdate={onPreviewUpdate}
    />
  );
}

// Enhanced LetterPicker with preview callback
import { useState as useStateEnhanced, useEffect as useEffectEnhanced, useRef, useCallback, useMemo as useMemoEnhanced } from 'react';
import { ALPHABET } from '@/lib/constants';
import { usePro } from '@/context/ProContext';

interface LetterPickerEnhancedProps {
  startRow: number;
  startCol: number;
  board: BoardGrid;
  onPlaceWord: (word: string, direction: Direction) => void;
  onClose: () => void;
  onPreviewUpdate: (word: string, direction: Direction) => void;
}



function LetterPickerEnhanced({ 
  startRow, 
  startCol, 
  board,
  onPlaceWord, 
  onClose,
  onPreviewUpdate,
}: LetterPickerEnhancedProps) {
  const { isPro, settings } = usePro();
  const [word, setWord] = useStateEnhanced('');
  const [direction, setDirection] = useStateEnhanced<Direction>('horizontal');
  const [showBlankPicker, setShowBlankPicker] = useStateEnhanced(false);
  const [wordCheckStatus, setWordCheckStatus] = useStateEnhanced<'idle' | 'checking' | 'valid' | 'invalid'>('idle');
  const [wordCheckError, setWordCheckError] = useStateEnhanced<string | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Word checker enabled check
  const wordCheckerEnabled = isPro && settings.wordChecker;

  // Letters for this game's tile set, plus any Pro extra letters
  const { baseLetters, extraLetters: customLettersList, getValue: getLetterValue } = useLetterValues();
  const hasCustomLetters = customLettersList.length > 0;

  // Check if the board is empty (first move)
  const boardIsEmpty = useMemoEnhanced(() => isBoardEmpty(board), [board]);

  // Calculate available spaces in each direction
  const horizontalSpaces = getAvailableSpaces(board, startRow, startCol, 'horizontal');
  const verticalSpaces = getAvailableSpaces(board, startRow, startCol, 'vertical');

  // Get current intersections
  const intersections = useMemoEnhanced(() => {
    return getIntersections(board, word, startRow, startCol, direction);
  }, [board, word, startRow, startCol, direction]);

  // Check if there are any conflicts
  const hasConflicts = intersections.some(i => !i.matches);
  const hasIntersections = intersections.length > 0;
  
  // Check connectivity rules
  const connectsToBoard = useMemoEnhanced(() => {
    if (word.length === 0) return true;
    return checkWordConnectsToBoard(board, word, startRow, startCol, direction);
  }, [board, word, startRow, startCol, direction]);
  
  const coversCenter = useMemoEnhanced(() => {
    if (word.length === 0) return true;
    if (!boardIsEmpty) return true; // Only applies to first word
    return checkFirstWordCoversCenter(word, startRow, startCol, direction);
  }, [boardIsEmpty, word, startRow, startCol, direction]);
  
  // Combined validation
  const hasPlacementError = !connectsToBoard || !coversCenter;

  // Update preview whenever word or direction changes
  useEffectEnhanced(() => {
    onPreviewUpdate(word, direction);
  }, [word, direction, onPreviewUpdate]);

  // Focus input on mount
  useEffectEnhanced(() => {
    inputRef.current?.focus();
  }, []);

  // Close on escape key
  useEffectEnhanced(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showBlankPicker) {
          setShowBlankPicker(false);
        } else {
          onClose();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, showBlankPicker]);

  // Close on click outside
  useEffectEnhanced(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Valid characters (uppercase only for typing - blank tiles come from picker)
    const maxLength = direction === 'horizontal' ? horizontalSpaces : verticalSpaces;
    const newWord = filterWordInput(
      e.target.value,
      word,
      [...ALPHABET, ...baseLetters, ...customLettersList],
      maxLength
    );
    setWord(newWord);
    // Reset word check status when word changes
    if (newWord !== word) {
      setWordCheckStatus('idle');
    }
  };

  const handleLetterClick = (letter: string) => {
    const maxLength = direction === 'horizontal' ? horizontalSpaces : verticalSpaces;
    if (word.length < maxLength) {
      setWord(prev => prev + letter);
      setWordCheckStatus('idle'); // Reset word check when word changes
    }
    inputRef.current?.focus();
  };

  const handleBlankTileClick = () => {
    const maxLength = direction === 'horizontal' ? horizontalSpaces : verticalSpaces;
    if (word.length < maxLength) {
      setShowBlankPicker(true);
    }
  };

  const handleBlankLetterSelect = (letter: string) => {
    // Add as lowercase to indicate it's a blank tile
    setWord(prev => prev + letter.toLowerCase());
    setShowBlankPicker(false);
    setWordCheckStatus('idle'); // Reset word check when word changes
    inputRef.current?.focus();
  };

  const handleBackspace = () => {
    setWord(prev => prev.slice(0, -1));
    setWordCheckStatus('idle'); // Reset word check when word changes
    inputRef.current?.focus();
  };

  // Build the full word including prefix and suffix tiles from board
  const getFullWordForCheck = useCallback((): string => {
    // Find prefix tiles (tiles before the start position)
    let prefixRow = startRow;
    let prefixCol = startCol;
    let prefix = '';
    
    if (direction === 'horizontal') {
      prefixCol--;
      while (prefixCol >= 0 && board[prefixRow][prefixCol]) {
        const tile = board[prefixRow][prefixCol] as { letter: string };
        prefix = tile.letter + prefix;
        prefixCol--;
      }
    } else {
      prefixRow--;
      while (prefixRow >= 0 && board[prefixRow][prefixCol]) {
        const tile = board[prefixRow][prefixCol] as { letter: string };
        prefix = tile.letter + prefix;
        prefixRow--;
      }
    }
    
    // Find suffix tiles (tiles after the word ends)
    // First, walk through the typed word to find where it ends
    let endRow = startRow;
    let endCol = startCol;
    for (let i = 0; i < word.length; i++) {
      if (direction === 'horizontal') {
        endCol++;
      } else {
        endRow++;
      }
    }
    
    let suffix = '';
    if (direction === 'horizontal') {
      while (endCol < BOARD_SIZE && board[endRow][endCol]) {
        const tile = board[endRow][endCol] as { letter: string };
        suffix += tile.letter;
        endCol++;
      }
    } else {
      while (endRow < BOARD_SIZE && board[endRow][endCol]) {
        const tile = board[endRow][endCol] as { letter: string };
        suffix += tile.letter;
        endRow++;
      }
    }
    
    return prefix + word.toUpperCase() + suffix;
  }, [board, startRow, startCol, direction, word]);

  // Check word against dictionary API
  const handleCheckWord = async () => {
    const fullWord = getFullWordForCheck();
    if (fullWord.length < 2) return;
    
    setWordCheckStatus('checking');
    setWordCheckError(null);
    
    try {
      const response = await fetch(`/api/check-word?word=${encodeURIComponent(fullWord)}`);
      const data = await response.json();
      
      if (response.ok) {
        setWordCheckStatus(data.isValid ? 'valid' : 'invalid');
      } else {
        setWordCheckError(data.error || 'Check failed');
        setWordCheckStatus('idle');
      }
    } catch (error) {
      console.error('Word check error:', error);
      setWordCheckError('Network error');
      setWordCheckStatus('idle');
    }
  };

  const handleSubmit = () => {
    if (word.length > 0 && !hasConflicts && !hasPlacementError) {
      onPlaceWord(word, direction);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && word.length > 0 && !hasConflicts && !hasPlacementError) {
      handleSubmit();
    }
  };

  const handleDirectionChange = (newDirection: Direction) => {
    setDirection(newDirection);
    // Trim word if it exceeds the new direction's available spaces
    const maxLength = newDirection === 'horizontal' ? horizontalSpaces : verticalSpaces;
    if (word.length > maxLength) {
      setWord(word.slice(0, maxLength));
    }
  };

  // Calculate score preview (only count NEW tiles, not existing ones)
  const calculatePreviewScore = (): number => {
    // Existing tiles don't add to your score
    const newLetters = word
      .split('')
      .filter((_, i) => !intersections.some(int => int.wordIndex === i))
      .join('');
    return faceValuePreview(newLetters, getLetterValue);
  };

  const maxLength = direction === 'horizontal' ? horizontalSpaces : verticalSpaces;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-start sm:items-center justify-center z-50 p-4 pt-2 sm:pt-4">
      <div 
        ref={modalRef}
        className="bg-[#faf8f5] rounded-xl shadow-xl p-4 sm:p-5 max-w-md w-full max-h-[90vh] overflow-y-auto relative"
      >
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-bold text-[#1e3a5f]">Place a Word</h3>
          <button
            onClick={onClose}
            className="text-[#1e3a5f] hover:text-[#0f1f36] text-2xl leading-none"
          >
            ×
          </button>
        </div>

        {/* Direction Toggle */}
        <div className="mb-3">
          <div className="flex rounded-md bg-[#e8dfd2] p-1">
            <button
              onClick={() => handleDirectionChange('horizontal')}
              className={`flex-1 py-2 px-2 rounded text-sm font-medium transition-all flex items-center justify-center gap-1
                ${direction === 'horizontal' 
                  ? 'bg-[#1e3a5f] text-[#f5f0e8]' 
                  : 'text-[#1e3a5f] hover:bg-[#d4c4a8]'
                }`}
            >
              <span>→</span>
              <span className="text-xs">({horizontalSpaces})</span>
            </button>
            <button
              onClick={() => handleDirectionChange('vertical')}
              className={`flex-1 py-2 px-2 rounded text-sm font-medium transition-all flex items-center justify-center gap-1
                ${direction === 'vertical' 
                  ? 'bg-[#1e3a5f] text-[#f5f0e8]' 
                  : 'text-[#1e3a5f] hover:bg-[#d4c4a8]'
                }`}
            >
              <span>↓</span>
              <span className="text-xs">({verticalSpaces})</span>
            </button>
          </div>
        </div>

        {/* Word Input */}
        <div className="mb-3">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={word}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Type letters..."
              className={`flex-1 px-3 py-2 text-lg font-bold tracking-widest text-center
                border rounded-md focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]
                text-[#1e3a5f] bg-white uppercase
                ${wordCheckStatus === 'valid' ? 'border-green-500 bg-green-50' : 
                  wordCheckStatus === 'invalid' ? 'border-red-400 bg-red-50' : 
                  'border-[#d4c4a8]'}`}
              maxLength={maxLength}
            />
            {/* Check Word Button - Only show if word checker is enabled */}
            {wordCheckerEnabled && word.length >= 2 && (
              <button
                onClick={handleCheckWord}
                disabled={wordCheckStatus === 'checking'}
                className={`px-3 py-2 rounded-md font-medium text-sm transition-all whitespace-nowrap
                  ${wordCheckStatus === 'checking' 
                    ? 'bg-[#e8dfd2] text-[#1e3a5f]/50 cursor-wait' 
                    : wordCheckStatus === 'valid'
                      ? 'bg-green-500 text-white'
                      : wordCheckStatus === 'invalid'
                        ? 'bg-red-400 text-white'
                        : 'bg-[#c4a882] hover:bg-[#b39872] text-[#1e3a5f]'
                  }`}
              >
                {wordCheckStatus === 'checking' ? '...' : 
                 wordCheckStatus === 'valid' ? '✓' : 
                 wordCheckStatus === 'invalid' ? '✗' : 
                 'Check'}
              </button>
            )}
          </div>
          <div className="flex items-center justify-between mt-1">
            <p className="text-xs text-[#1e3a5f] opacity-60">
              {word.length}/{maxLength} letters
              {/* Show full word being checked if there are prefix/suffix tiles */}
              {wordCheckerEnabled && word.length > 0 && getFullWordForCheck() !== word.toUpperCase() && (
                <span className="ml-2 text-[#1e3a5f]/80">
                  (checking: <strong>{getFullWordForCheck()}</strong>)
                </span>
              )}
            </p>
            {/* Word check status message */}
            {wordCheckerEnabled && wordCheckStatus === 'valid' && (
              <p className="text-xs text-green-600 font-medium">✓ Valid: {getFullWordForCheck()}</p>
            )}
            {wordCheckerEnabled && wordCheckStatus === 'invalid' && (
              <p className="text-xs text-red-500 font-medium">✗ Not found: {getFullWordForCheck()}</p>
            )}
            {wordCheckError && (
              <p className="text-xs text-amber-600">{wordCheckError}</p>
            )}
          </div>
        </div>

        {/* Word Preview */}
        {word.length > 0 && (
          <div className={`mb-3 p-2 rounded-md border ${
            hasConflicts 
              ? 'bg-red-50 border-red-300' 
              : 'bg-[#e8dfd2] border-[#d4c4a8]'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex gap-1 flex-wrap">
                {word.split('').map((letter, i) => {
                  const intersection = intersections.find(int => int.wordIndex === i);
                  const isConflict = intersection && !intersection.matches;
                  const isExisting = intersection && intersection.matches; // Tile already on board
                  const isBlank = isBlankTile(letter);
                  
                  return (
                    <div 
                      key={i}
                      className={`w-7 h-7 rounded flex items-center justify-center
                        font-bold text-sm relative
                        ${isConflict 
                          ? 'bg-red-500 text-white' 
                          : isExisting
                            ? 'bg-[#d4c4a8] text-[#1e3a5f] opacity-60' // Existing tile - muted
                            : isBlank
                              ? 'bg-stone-200 text-stone-700 border-2 border-dashed border-stone-400'
                              : 'bg-[#1e3a5f] text-[#f5f0e8]' // New tile - prominent
                        }`}
                      title={isExisting ? 'Already on board' : 'New tile'}
                    >
                      {letter.toUpperCase()}
                      {!isExisting && (
                        <span className="absolute bottom-0 right-0.5 text-[7px] opacity-60">
                          {isBlank ? '0' : getLetterValue(letter)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="text-right ml-2">
                <div className={`text-xl font-bold ${hasConflicts ? 'text-red-600' : 'text-[#1e3a5f]'}`}>
                  +{calculatePreviewScore()}
                </div>
              </div>
            </div>
            
            {/* Conflict Warning */}
            {hasConflicts && (
              <div className="mt-2 p-2 bg-red-100 rounded text-xs text-red-700">
                ⚠️ Letter conflict - change word to match existing tiles
              </div>
            )}
            
            {/* Placement Error Warnings */}
            {!coversCenter && (
              <div className="mt-2 p-2 bg-amber-100 rounded text-xs text-amber-700">
                ⚠️ First word must cover the center star (★)
              </div>
            )}
            
            {!connectsToBoard && coversCenter && (
              <div className="mt-2 p-2 bg-amber-100 rounded text-xs text-amber-700">
                ⚠️ Word must connect to existing tiles on the board
              </div>
            )}
          </div>
        )}

        {/* Letter Grid */}
        <div className="mb-3">
          <div className="grid grid-cols-9 gap-1">
            {baseLetters.map((letter) => (
              <button
                key={letter}
                onClick={() => handleLetterClick(letter)}
                onKeyDown={(e) => e.key === 'Enter' && word.length > 0 && !hasConflicts && !hasPlacementError && handleSubmit()}
                disabled={word.length >= maxLength}
                className="relative aspect-square flex items-center justify-center 
                  bg-[#e8dfd2] hover:bg-[#d4c4a8] disabled:opacity-40
                  text-[#1e3a5f] font-bold text-sm
                  rounded transition-all"
              >
                {letter}
                <span className="absolute bottom-0 right-0.5 text-[6px] opacity-50">
                  {getLetterValue(letter)}
                </span>
              </button>
            ))}
            {/* Custom letters (German, French, Spanish, etc.) */}
            {hasCustomLetters && customLettersList.map((letter) => (
              <button
                key={letter}
                onClick={() => handleLetterClick(letter)}
                disabled={word.length >= maxLength}
                className="relative aspect-square flex items-center justify-center 
                  bg-[#1e3a5f] hover:bg-[#162d4d] disabled:opacity-40
                  text-[#f5f0e8] font-bold text-sm
                  rounded transition-all"
              >
                {letter}
                <span className="absolute bottom-0 right-0.5 text-[6px] opacity-80">
                  {getLetterValue(letter)}
                </span>
              </button>
            ))}
            {/* Blank tile button */}
            <button
              onClick={handleBlankTileClick}
              onKeyDown={(e) => e.key === 'Enter' && word.length > 0 && !hasConflicts && !hasPlacementError && handleSubmit()}
              disabled={word.length >= maxLength}
              className="relative aspect-square flex items-center justify-center 
                bg-stone-100 hover:bg-stone-200 disabled:bg-stone-50 disabled:text-stone-300
                text-stone-500 font-bold text-xs
                rounded transition-all border-2 border-dashed border-stone-400 disabled:border-stone-200"
              title="Blank tile (0 points) - click to choose letter"
            >
              ?
              <span className="absolute bottom-0 right-0.5 text-[6px] opacity-50">
                0
              </span>
            </button>
            {/* Backspace button */}
            <button
              onClick={handleBackspace}
              onKeyDown={(e) => e.key === 'Enter' && word.length > 0 && !hasConflicts && !hasPlacementError && handleSubmit()}
              disabled={word.length === 0}
              className="aspect-square flex items-center justify-center 
                bg-[#c4a882] hover:bg-[#b39872] disabled:opacity-40
                text-[#1e3a5f] font-bold text-lg rounded transition-all"
            >
              ←
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2 px-3 bg-[#e8dfd2] hover:bg-[#d4c4a8] 
              text-[#1e3a5f] font-medium rounded-md transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={word.length === 0 || hasConflicts || hasPlacementError}
            className={`flex-1 py-2 px-3 font-bold rounded-md transition-colors
              ${hasConflicts || hasPlacementError
                ? 'bg-red-200 text-red-400 cursor-not-allowed' 
                : 'bg-[#1e3a5f] hover:bg-[#162d4d] text-[#f5f0e8] disabled:opacity-40'
              }`}
          >
            {hasConflicts ? 'Fix Conflicts' : hasPlacementError ? 'Invalid Placement' : 'Place Word'}
          </button>
        </div>

        {/* Blank Tile Letter Picker Overlay */}
        {showBlankPicker && (
          <div className="absolute inset-0 bg-black/60 rounded-xl flex items-center justify-center p-4">
            <div className="bg-[#faf8f5] rounded-lg p-4 max-w-xs w-full shadow-xl">
              <div className="flex justify-between items-center mb-3">
                <h4 className="font-bold text-[#1e3a5f]">Choose letter for blank tile</h4>
                <button
                  onClick={() => setShowBlankPicker(false)}
                  className="text-[#1e3a5f] hover:text-[#0f1f36] text-xl leading-none"
                >
                  ×
                </button>
              </div>
              <p className="text-xs text-[#1e3a5f] opacity-60 mb-3">
                Blank tiles are worth 0 points but can represent any letter.
              </p>
              <div className="grid grid-cols-9 gap-1">
                {baseLetters.map((letter) => (
                  <button
                    key={letter}
                    onClick={() => handleBlankLetterSelect(letter)}
                    className="aspect-square flex items-center justify-center 
                      bg-stone-100 hover:bg-stone-300 
                      text-stone-700 font-bold text-sm
                      rounded transition-all border border-stone-300"
                  >
                    {letter}
                  </button>
                ))}
                {/* Custom letters for blank tiles */}
                {hasCustomLetters && customLettersList.map((letter) => (
                  <button
                    key={letter}
                    onClick={() => handleBlankLetterSelect(letter)}
                    className="aspect-square flex items-center justify-center 
                      bg-[#1e3a5f] hover:bg-[#162d4d] 
                      text-[#f5f0e8] font-bold text-sm
                      rounded transition-all"
                  >
                    {letter}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
