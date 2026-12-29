import { BOARD_SIZE } from './constants';
import {
  calculatePlacedWordScore,
  checkFirstWordCoversCenter,
  checkWordConnectsToBoard,
  isBoardEmpty,
  type Board,
} from './placement';
import type { Direction, GameState, PlacedTile, PlayedWord, WordScore } from './types';

// Changing or deleting a word that isn't the last one played.
// The rule throughout: a word played later never changes as a side effect. So letters that a later
// word uses can't be altered or removed until that word is dealt with.

/** Where a word sits, with the board as it was just before it was played. */
export interface WordPlacement {
  playerId: string;
  played: PlayedWord;
  before: Board;
  row: number;
  col: number;
  direction: Direction;
  /** The whole word along its line, including letters already there. Lowercase = blank tile. */
  text: string;
}

export type WordEditError =
  | { type: 'empty' }
  | { type: 'edge' }
  | { type: 'disconnected' }
  /** `letter` belongs to another word (or is used by a later one), so it has to stay. */
  | { type: 'shared'; letter: string; word: string };

export interface WordEdit {
  word: string;
  score: number;
  breakdown?: WordScore[];
  tiles: { letter: string; row: number; col: number }[];
}

const key = (t: { row: number; col: number }) => `${t.row},${t.col}`;
const mainWord = (played: PlayedWord) => played.word.split(' + ')[0];

function inOrder(state: GameState) {
  return state.players
    .flatMap((p) => p.words.map((played) => ({ playerId: p.id, played })))
    .sort((a, b) => a.played.timestamp - b.played.timestamp);
}

function boardFrom(words: { played: PlayedWord }[]): Board {
  const board: Board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
  for (const { played } of words) for (const tile of played.tiles) board[tile.row][tile.col] = tile;
  return board;
}

/** The unbroken run of tiles through a square. */
function lineThrough(board: Board, row: number, col: number, dir: Direction): PlacedTile[] {
  const dr = dir === 'vertical' ? 1 : 0;
  const dc = 1 - dr;
  while (board[row - dr]?.[col - dc]) {
    row -= dr;
    col -= dc;
  }
  const line: PlacedTile[] = [];
  for (let tile = board[row]?.[col]; tile; tile = board[row]?.[col]) {
    line.push(tile);
    row += dr;
    col += dc;
  }
  return line;
}

const spell = (tiles: { letter: string }[]) => tiles.map((t) => t.letter).join('');

export function getWordPlacement(state: GameState, wordId: string): WordPlacement | null {
  const words = inOrder(state);
  const index = words.findIndex((w) => w.played.id === wordId);
  const tiles = words[index]?.played.tiles;
  if (!tiles?.length) return null;

  const { playerId, played } = words[index];
  const after = boardFrom(words.slice(0, index + 1));
  const across = lineThrough(after, tiles[0].row, tiles[0].col, 'horizontal');
  const down = lineThrough(after, tiles[0].row, tiles[0].col, 'vertical');

  let direction: Direction;
  if (tiles.length > 1) direction = tiles[0].row === tiles[1].row ? 'horizontal' : 'vertical';
  // A single tile can belong to a word each way: the one listed first is the main one
  else if (spell(across).toUpperCase() === mainWord(played) && across.length > 1) direction = 'horizontal';
  else direction = down.length > 1 ? 'vertical' : 'horizontal';

  const line = direction === 'horizontal' ? across : down;
  return {
    playerId,
    played,
    before: boardFrom(words.slice(0, index)),
    row: line[0].row,
    col: line[0].col,
    direction,
    text: spell(line),
  };
}

/** Squares used by words played after this one, each with the first such word. */
function usedLater(state: GameState, wordId: string): Map<string, string> {
  const words = inOrder(state);
  const index = words.findIndex((w) => w.played.id === wordId);
  const used = new Map<string, string>();
  words.slice(index + 1).forEach(({ played }, i) => {
    const board = boardFrom(words.slice(0, index + i + 2));
    for (const tile of played.tiles) {
      for (const dir of ['horizontal', 'vertical'] as const) {
        const line = lineThrough(board, tile.row, tile.col, dir);
        if (line.length < 2) continue;
        for (const t of line) if (!used.has(key(t))) used.set(key(t), mainWord(played));
      }
    }
  });
  return used;
}

/** The first later word that needs this one's letters, or null if it can be deleted. */
export function getDependentWord(state: GameState, wordId: string): string | null {
  const placement = getWordPlacement(state, wordId);
  if (!placement) return null;
  const used = usedLater(state, wordId);
  for (const tile of placement.played.tiles) {
    const word = used.get(key(tile));
    if (word) return word;
  }
  return null;
}

/** Works out the tiles and score for a new spelling in the same place. */
export function planWordEdit(
  state: GameState,
  wordId: string,
  text: string,
  getValue: (letter: string) => number,
): WordEdit | { error: WordEditError } | null {
  const placement = getWordPlacement(state, wordId);
  if (!placement) return null;
  const { played, before, row, col, direction } = placement;
  const letters = Array.from(text);
  if (letters.length === 0) return { error: { type: 'empty' } };

  const own = new Map(played.tiles.map((t) => [key(t), t]));
  const used = usedLater(state, wordId);
  const words = inOrder(state);
  const ownerOf = (square: string) => {
    const owner = words.find((w) => w.played.tiles.some((t) => key(t) === square));
    return owner ? mainWord(owner.played) : '';
  };

  const tiles: WordEdit['tiles'] = [];
  for (const [i, letter] of letters.entries()) {
    const r = direction === 'vertical' ? row + i : row;
    const c = direction === 'horizontal' ? col + i : col;
    if (r >= BOARD_SIZE || c >= BOARD_SIZE) return { error: { type: 'edge' } };
    const square = key({ row: r, col: c });
    const existing = before[r][c];
    if (existing) {
      if (existing.letter.toUpperCase() !== letter.toUpperCase()) {
        return { error: { type: 'shared', letter: existing.letter.toUpperCase(), word: ownerOf(square) } };
      }
      continue;
    }
    const mine = own.get(square);
    // A square filled later on: this word can't grow through it
    if (!mine && state.board[r][c]) {
      return { error: { type: 'shared', letter: state.board[r][c]!.letter.toUpperCase(), word: ownerOf(square) } };
    }
    tiles.push({ letter, row: r, col: c });
  }

  // Letters a later word relies on must still be there, unchanged
  const placed = new Map(tiles.map((t) => [key(t), t.letter]));
  for (const tile of played.tiles) {
    const word = used.get(key(tile));
    if (word && placed.get(key(tile)) !== tile.letter) {
      return { error: { type: 'shared', letter: tile.letter.toUpperCase(), word } };
    }
  }

  if (tiles.length === 0) return { error: { type: 'empty' } };
  const connected = isBoardEmpty(before)
    ? checkFirstWordCoversCenter(text, row, col, direction)
    : checkWordConnectsToBoard(before, text, row, col, direction);
  if (!connected) return { error: { type: 'disconnected' } };

  const result = calculatePlacedWordScore(before, text, row, col, direction, getValue);
  if (!result.wordDisplay) return { error: { type: 'empty' } };
  return {
    word: result.wordDisplay,
    score: result.totalScore,
    breakdown: result.breakdown.length > 1 ? result.breakdown : undefined,
    tiles,
  };
}
