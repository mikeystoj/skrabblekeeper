import { BOARD_SIZE, BOARD_LAYOUT, BINGO_BONUS } from './constants';
import { isBlankTile } from './scoring';
import type { Direction, PlacedTile, WordScore } from './types';

export type Board = (PlacedTile | null)[][];

export interface PlacedWordScore {
  totalScore: number;
  wordDisplay: string;
  isBingo: boolean;
  breakdown: WordScore[];
}

// Calculate score for placed tiles including board multipliers and perpendicular words
export function calculatePlacedWordScore(
  board: Board,
  word: string,
  startRow: number,
  startCol: number,
  dir: Direction,
  getValue: (letter: string) => number
): PlacedWordScore {
  // First, build the tiles that will be placed (just the input word positions)
  const placedTiles: { letter: string; row: number; col: number; isNew: boolean }[] = [];
  let row = startRow;
  let col = startCol;
  
  for (const letter of word) {
    if (row >= BOARD_SIZE || col >= BOARD_SIZE) break;
    
    // Check if there's an existing tile
    const existingTile = board[row][col];
    
    if (existingTile) {
      // Existing tile - include in word but not as new
      placedTiles.push({
        letter: (existingTile as PlacedTile).letter,
        row,
        col,
        isNew: false,
      });
    } else {
      // New tile
      placedTiles.push({
        letter,
        row,
        col,
        isNew: true,
      });
    }
    
    if (dir === 'horizontal') {
      col++;
    } else {
      row++;
    }
  }
  
  // Now find the FULL main word including prefix and suffix tiles
  const newTiles: { letter: string; row: number; col: number; isNew: boolean }[] = [];
  
  // Find prefix tiles (tiles before the start position)
  let prefixRow = startRow;
  let prefixCol = startCol;
  const prefixTiles: { letter: string; row: number; col: number; isNew: boolean }[] = [];
  
  if (dir === 'horizontal') {
    prefixCol--;
    while (prefixCol >= 0 && board[prefixRow][prefixCol]) {
      const tile = board[prefixRow][prefixCol] as PlacedTile;
      prefixTiles.unshift({
        letter: tile.letter,
        row: prefixRow,
        col: prefixCol,
        isNew: false,
      });
      prefixCol--;
    }
  } else {
    prefixRow--;
    while (prefixRow >= 0 && board[prefixRow][prefixCol]) {
      const tile = board[prefixRow][prefixCol] as PlacedTile;
      prefixTiles.unshift({
        letter: tile.letter,
        row: prefixRow,
        col: prefixCol,
        isNew: false,
      });
      prefixRow--;
    }
  }
  
  // Find suffix tiles (tiles after the placed word ends)
  const lastPlaced = placedTiles[placedTiles.length - 1];
  let suffixRow = lastPlaced ? lastPlaced.row : startRow;
  let suffixCol = lastPlaced ? lastPlaced.col : startCol;
  const suffixTiles: { letter: string; row: number; col: number; isNew: boolean }[] = [];
  
  if (dir === 'horizontal') {
    suffixCol++;
    while (suffixCol < BOARD_SIZE && board[suffixRow][suffixCol]) {
      const tile = board[suffixRow][suffixCol] as PlacedTile;
      suffixTiles.push({
        letter: tile.letter,
        row: suffixRow,
        col: suffixCol,
        isNew: false,
      });
      suffixCol++;
    }
  } else {
    suffixRow++;
    while (suffixRow < BOARD_SIZE && board[suffixRow][suffixCol]) {
      const tile = board[suffixRow][suffixCol] as PlacedTile;
      suffixTiles.push({
        letter: tile.letter,
        row: suffixRow,
        col: suffixCol,
        isNew: false,
      });
      suffixRow++;
    }
  }
  
  // Combine: prefix + placed + suffix = full main word
  newTiles.push(...prefixTiles, ...placedTiles, ...suffixTiles);

  // Calculate main word score
  let mainWordScore = 0;
  let wordMultiplier = 1;
  
  for (const tile of newTiles) {
    const letterValue = getValue(tile.letter);
    
    if (tile.isNew) {
      const multiplier = BOARD_LAYOUT[tile.row]?.[tile.col];
      switch (multiplier) {
        case 'DL':
          mainWordScore += letterValue * 2;
          break;
        case 'TL':
          mainWordScore += letterValue * 3;
          break;
        case 'DW':
        case 'STAR':
          mainWordScore += letterValue;
          wordMultiplier *= 2;
          break;
        case 'TW':
          mainWordScore += letterValue;
          wordMultiplier *= 3;
          break;
        default:
          mainWordScore += letterValue;
      }
    } else {
      mainWordScore += letterValue;
    }
  }
  
  mainWordScore *= wordMultiplier;

  // Find perpendicular words
  const perpDirection = dir === 'horizontal' ? 'vertical' : 'horizontal';
  const perpWords: { word: string; score: number }[] = [];
  
  for (const tile of newTiles) {
    if (!tile.isNew) continue; // Only check new tiles for perpendicular words
    
    // Find start of perpendicular word
    let perpStartRow = tile.row;
    let perpStartCol = tile.col;
    
    if (perpDirection === 'horizontal') {
      while (perpStartCol > 0 && board[perpStartRow][perpStartCol - 1]) {
        perpStartCol--;
      }
    } else {
      while (perpStartRow > 0 && board[perpStartRow - 1][perpStartCol]) {
        perpStartRow--;
      }
    }
    
    // Build perpendicular word
    const perpTiles: { letter: string; row: number; col: number; isNew: boolean }[] = [];
    let pRow = perpStartRow;
    let pCol = perpStartCol;
    
    while (pRow < BOARD_SIZE && pCol < BOARD_SIZE) {
      // Check if this is the new tile position
      if (pRow === tile.row && pCol === tile.col) {
        perpTiles.push({ ...tile });
      } else {
        const existingTile = board[pRow][pCol] as PlacedTile | null;
        if (!existingTile) break;
        perpTiles.push({
          letter: existingTile.letter,
          row: pRow,
          col: pCol,
          isNew: false,
        });
      }
      
      if (perpDirection === 'horizontal') {
        pCol++;
      } else {
        pRow++;
      }
    }
    
    // Only count if perpendicular word has 2+ letters
    if (perpTiles.length >= 2) {
      let perpScore = 0;
      let perpMultiplier = 1;
      
      for (const pTile of perpTiles) {
        const letterValue = getValue(pTile.letter);
        
        if (pTile.isNew) {
          const multiplier = BOARD_LAYOUT[pTile.row]?.[pTile.col];
          switch (multiplier) {
            case 'DL':
              perpScore += letterValue * 2;
              break;
            case 'TL':
              perpScore += letterValue * 3;
              break;
            case 'DW':
            case 'STAR':
              perpScore += letterValue;
              perpMultiplier *= 2;
              break;
            case 'TW':
              perpScore += letterValue;
              perpMultiplier *= 3;
              break;
            default:
              perpScore += letterValue;
          }
        } else {
          perpScore += letterValue;
        }
      }
      
      perpScore *= perpMultiplier;
      const perpWord = perpTiles.map(t => t.letter.toUpperCase()).join('');
      perpWords.push({ word: perpWord, score: perpScore });
    }
  }
  
  // Calculate total
  // Only count main word if it has 2+ letters (single letters aren't words)
  const mainWordIsValid = newTiles.length >= 2;
  let totalScore = (mainWordIsValid ? mainWordScore : 0) + perpWords.reduce((sum, w) => sum + w.score, 0);
  
  // Check for bingo (7 tiles placed)
  const newTileCount = newTiles.filter(t => t.isNew).length;
  const isBingo = newTileCount === 7;
  if (isBingo) {
    totalScore += BINGO_BONUS;
  }
  
  // Build word display and breakdown
  const mainWord = newTiles.map(t => t.letter.toUpperCase()).join('');
  
  // Build breakdown with individual scores
  // Note: mainWordScore is already multiplied by wordMultiplier at this point
  const breakdown: { word: string; score: number }[] = [];
  if (mainWordIsValid) {
    breakdown.push({ word: mainWord, score: mainWordScore });
  }
  perpWords.forEach(w => {
    breakdown.push({ word: w.word, score: w.score });
  });
  
  // Only include main word in display if it's valid (2+ letters)
  const allWords = mainWordIsValid 
    ? [mainWord, ...perpWords.map(w => w.word)]
    : perpWords.map(w => w.word);
  const wordDisplay = allWords.join(' + ');
  
  return { totalScore, wordDisplay, isBingo, breakdown };
}

export interface IntersectionInfo {
  row: number;
  col: number;
  wordIndex: number; // Index in the word
  existingLetter: string;
  expectedLetter: string;
  matches: boolean;
}

// Squares from (row, col) to the board edge in the given direction
export function getAvailableSpaces(board: Board, row: number, col: number, dir: Direction): number {
  void board;
  let count = 0;
  let r = row;
  let c = col;

  while (r < BOARD_SIZE && c < BOARD_SIZE) {
    count++;
    if (dir === 'horizontal') {
      c++;
    } else {
      r++;
    }
  }
  return count;
}

export function isBoardEmpty(board: Board): boolean {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c]) return false;
    }
  }
  return true;
}

// Check for intersections with existing tiles
// The word typed should match the full word including existing tiles
export function getIntersections(board: Board, word: string, row: number, col: number, dir: Direction): IntersectionInfo[] {
  const intersections: IntersectionInfo[] = [];
  let r = row;
  let c = col;
  let wordIndex = 0;

  // Walk through the board positions for the length of the input word
  while (wordIndex < word.length && r < BOARD_SIZE && c < BOARD_SIZE) {
    const existingTile = board[r][c];

    if (existingTile) {
      // There's an existing tile here - check if the typed letter matches
      const expectedLetter = word[wordIndex].toUpperCase();
      const existingLetter = existingTile.letter.toUpperCase();

      intersections.push({
        wordIndex,
        row: r,
        col: c,
        existingLetter,
        expectedLetter,
        matches: existingLetter === expectedLetter,
      });
    }

    wordIndex++;

    if (dir === 'horizontal') {
      c++;
    } else {
      r++;
    }
  }

  return intersections;
}

// Check if the word connects to existing tiles (adjacent or through)
export function checkWordConnectsToBoard(board: Board, word: string, startRow: number, startCol: number, dir: Direction): boolean {
  if (isBoardEmpty(board)) return true; // First word doesn't need to connect

  let row = startRow;
  let col = startCol;

  // Walk through each position the word will occupy
  for (let i = 0; i < word.length; i++) {
    // Check if this position has an existing tile (intersection)
    if (board[row][col]) {
      return true; // Word goes through an existing tile
    }

    // Check adjacent tiles (perpendicular to word direction)
    if (dir === 'horizontal') {
      // Check above and below
      if (row > 0 && board[row - 1][col]) return true;
      if (row < BOARD_SIZE - 1 && board[row + 1][col]) return true;
    } else {
      // Check left and right
      if (col > 0 && board[row][col - 1]) return true;
      if (col < BOARD_SIZE - 1 && board[row][col + 1]) return true;
    }

    if (dir === 'horizontal') {
      col++;
    } else {
      row++;
    }
  }

  // Also check tile immediately before the word start
  if (dir === 'horizontal' && startCol > 0 && board[startRow][startCol - 1]) return true;
  if (dir === 'vertical' && startRow > 0 && board[startRow - 1][startCol]) return true;

  // Also check tile immediately after the word end
  const endRow = dir === 'vertical' ? startRow + word.length : startRow;
  const endCol = dir === 'horizontal' ? startCol + word.length : startCol;
  if (dir === 'horizontal' && endCol < BOARD_SIZE && board[startRow][endCol]) return true;
  if (dir === 'vertical' && endRow < BOARD_SIZE && board[endRow][startCol]) return true;

  return false;
}

// Check if the first word covers the center star (only applies on an empty board)
export function checkFirstWordCoversCenter(word: string, startRow: number, startCol: number, dir: Direction): boolean {
  const centerRow = 7;
  const centerCol = 7;

  if (dir === 'horizontal') {
    // Word must be on center row and span across center column
    if (startRow !== centerRow) return false;
    const endCol = startCol + word.length - 1;
    return startCol <= centerCol && endCol >= centerCol;
  } else {
    // Word must be on center column and span across center row
    if (startCol !== centerCol) return false;
    const endRow = startRow + word.length - 1;
    return startRow <= centerRow && endRow >= centerRow;
  }
}

// How far a line starting at (row, col) is from a tile it would join: 0 when a tile sits
// directly before the square, otherwise the steps to the next tile ahead (Infinity if none).
function distanceToTile(board: Board, row: number, col: number, dir: Direction): number {
  const dr = dir === 'vertical' ? 1 : 0;
  const dc = dir === 'horizontal' ? 1 : 0;
  if (board[row - dr]?.[col - dc]) return 0;
  for (let i = 1; row + dr * i < BOARD_SIZE && col + dc * i < BOARD_SIZE; i++) {
    if (board[row + dr * i][col + dc * i]) return i;
  }
  return Infinity;
}

// Fewest letters a word from this square needs before it touches the tiles on the board
function lettersToConnect(board: Board, row: number, col: number, dir: Direction): number {
  const max = getAvailableSpaces(board, row, col, dir);
  for (let length = 1; length <= max; length++) {
    if (checkWordConnectsToBoard(board, 'A'.repeat(length), row, col, dir)) return length;
  }
  return Infinity;
}

/** Best guess at which way a word starting on this square will run. */
export function guessDirection(board: Board, row: number, col: number): Direction {
  if (isBoardEmpty(board)) {
    // The first word has to reach the centre star
    return col === 7 && row < 7 ? 'vertical' : 'horizontal';
  }
  const across = distanceToTile(board, row, col, 'horizontal');
  const down = distanceToTile(board, row, col, 'vertical');
  if (across !== down) return across < down ? 'horizontal' : 'vertical';
  return lettersToConnect(board, row, col, 'vertical') < lettersToConnect(board, row, col, 'horizontal')
    ? 'vertical'
    : 'horizontal';
}

/**
 * Direction to use for the word typed so far. Only moves away from the current direction when
 * the word clashes with a tile there and fits cleanly the other way.
 */
export function refineDirection(board: Board, word: string, row: number, col: number, current: Direction): Direction {
  const clashes = (dir: Direction) => getIntersections(board, word, row, col, dir).some(i => !i.matches);
  if (!word || !clashes(current)) return current;
  const other: Direction = current === 'horizontal' ? 'vertical' : 'horizontal';
  const fits =
    word.length <= getAvailableSpaces(board, row, col, other) &&
    !clashes(other) &&
    checkWordConnectsToBoard(board, word, row, col, other);
  return fits ? other : current;
}

// Squares along the placement path, with the typed letters assigned in order.
// The typed word includes letters already on the board, so a square holding a committed (or
// pending) tile uses up its letter but is not returned: the tile itself is already drawn there.
export function getPreviewSquares(
  board: Board,
  row: number,
  col: number,
  dir: Direction,
  word: string,
  pending: { row: number; col: number }[] = []
): { row: number; col: number; letter?: string }[] {
  const squares: { row: number; col: number; letter?: string }[] = [];
  let r = row;
  let c = col;
  let letterIndex = 0;

  // Show available path for word placement
  while (r < BOARD_SIZE && c < BOARD_SIZE) {
    // Skip squares with committed tiles or pending tiles
    if (board[r][c] || pending.some(t => t.row === r && t.col === c)) {
      letterIndex++;
      if (dir === 'horizontal') {
        c++;
      } else {
        r++;
      }
      continue;
    }

    squares.push({
      row: r,
      col: c,
      letter: word[letterIndex] || undefined,
    });

    letterIndex++;

    if (dir === 'horizontal') {
      c++;
    } else {
      r++;
    }
  }

  return squares;
}

// Keep blanks (lowercase letters already in the word), uppercase new input, drop disallowed characters
export function filterWordInput(raw: string, previous: string, allowed: Iterable<string>, maxLength: number): string {
  const validChars = new Set(allowed);
  let filtered = '';

  // We need to preserve existing blank tiles (lowercase) while converting new input to uppercase
  // Compare character by character with current word to preserve blanks
  for (let i = 0; i < raw.length; i++) {
    const char = raw[i];
    const upperChar = char.toUpperCase();

    // Check if this position had a blank tile in the original word
    // (blank tiles are lowercase in our word state)
    if (i < previous.length && previous[i] === previous[i].toLowerCase() && previous[i] !== previous[i].toUpperCase()) {
      // This was a blank tile - keep it if the letter matches
      if (previous[i].toUpperCase() === upperChar) {
        filtered += previous[i]; // Keep the lowercase (blank) version
        continue;
      }
    }

    // For new/changed characters, convert to uppercase (regular tiles)
    if (validChars.has(upperChar)) {
      filtered += upperChar;
    }
  }

  return filtered.slice(0, maxLength);
}

// Face value of a typed word ("+N" preview): blanks (lowercase) are worth 0, no board multipliers
export function faceValuePreview(word: string, getValue: (letter: string) => number): number {
  let score = 0;
  for (const letter of word) {
    if (isBlankTile(letter)) continue;
    score += getValue(letter);
  }
  return score;
}
