import { describe, it, expect } from 'vitest';
import { createEmptyBoard, gameReducer, initialState } from '../gameReducer';
import { getPreviewSquares, guessDirection, refineDirection, type Board } from '../placement';
import type { Direction, GameAction } from '../types';

function boardWith(...words: [string, number, number, Direction][]): Board {
  const board: Board = createEmptyBoard();
  for (const [word, row, col, dir] of words) {
    [...word].forEach((letter, i) => {
      const r = dir === 'vertical' ? row + i : row;
      const c = dir === 'horizontal' ? col + i : col;
      board[r][c] = { letter, row: r, col: c, playerId: 'p' };
    });
  }
  return board;
}
const cat = boardWith(['CAT', 7, 7, 'horizontal']);

describe('getPreviewSquares', () => {
  it('does not repeat the letter of a tile the word crosses', () => {
    // BAG down through the A of CAT
    const squares = getPreviewSquares(cat, 6, 8, 'vertical', 'BAG').filter(s => s.letter);
    expect(squares).toEqual([
      { row: 6, col: 8, letter: 'B' },
      { row: 8, col: 8, letter: 'G' },
    ]);
  });
});

describe('guessDirection', () => {
  it('points the first word at the centre star', () => {
    const empty = createEmptyBoard();
    expect(guessDirection(empty, 7, 5)).toBe('horizontal');
    expect(guessDirection(empty, 4, 7)).toBe('vertical');
    expect(guessDirection(empty, 7, 7)).toBe('horizontal');
  });
  it('goes down when a tile is below or above', () => {
    expect(guessDirection(cat, 6, 8)).toBe('vertical');
    expect(guessDirection(cat, 4, 8)).toBe('vertical');
    expect(guessDirection(cat, 8, 9)).toBe('vertical');
  });
  it('goes across when a tile is beside it on the row', () => {
    expect(guessDirection(cat, 7, 10)).toBe('horizontal');
    expect(guessDirection(cat, 7, 4)).toBe('horizontal');
    const down = boardWith(['CAT', 7, 7, 'vertical']);
    expect(guessDirection(down, 8, 6)).toBe('horizontal');
    expect(guessDirection(down, 8, 8)).toBe('horizontal');
  });
  it('picks the nearer tile when both ways lead to one', () => {
    const board = boardWith(['CAT', 7, 7, 'horizontal'], ['TOP', 7, 9, 'vertical']);
    expect(guessDirection(board, 9, 7)).toBe('horizontal'); // P is 2 away; nothing below
    expect(guessDirection(board, 5, 8)).toBe('vertical');
  });
  it('falls back to the way that touches the board soonest', () => {
    // (8, 5): nothing on its row or column, but going across runs under CAT
    expect(guessDirection(cat, 8, 5)).toBe('horizontal');
    // (5, 10): going down passes beside the T; across touches nothing
    expect(guessDirection(cat, 5, 10)).toBe('vertical');
  });
});

describe('refineDirection', () => {
  it('switches when the word clashes one way and fits the other', () => {
    const board = boardWith(['CAT', 7, 7, 'horizontal'], ['TOP', 7, 9, 'vertical']);
    // From (6, 9) down the next letter must be T; BE across does not clash but sits on top of T
    expect(refineDirection(board, 'BE', 6, 9, 'vertical')).toBe('horizontal');
  });
  it('keeps the direction while the word fits, or fits neither way', () => {
    expect(refineDirection(cat, 'BA', 6, 8, 'vertical')).toBe('vertical');
    expect(refineDirection(cat, 'B', 3, 3, 'horizontal')).toBe('horizontal');
    expect(refineDirection(cat, '', 6, 8, 'vertical')).toBe('vertical');
  });
});

describe('REORDER_PLAYERS', () => {
  const setup: GameAction[] = [
    { type: 'ADD_PLAYER', name: 'A' },
    { type: 'ADD_PLAYER', name: 'B' },
    { type: 'ADD_PLAYER', name: 'C' },
  ];
  const names = (s: typeof initialState) => s.players.map(p => p.name).join('');
  const current = (s: typeof initialState) => s.players.find(p => p.id === s.currentPlayerId)?.name;

  it('makes the first player start when the game has not begun', () => {
    const s = [...setup, { type: 'REORDER_PLAYERS', fromIndex: 2, toIndex: 0 } as GameAction].reduce(gameReducer, initialState);
    expect(names(s)).toBe('CAB');
    expect(current(s)).toBe('C');
  });
  it("keeps the current player's turn mid-game and follows the new order", () => {
    let s = [...setup, { type: 'START_GAME' } as GameAction].reduce(gameReducer, initialState);
    s = gameReducer(s, { type: 'REORDER_PLAYERS', fromIndex: 2, toIndex: 1 });
    expect(names(s)).toBe('ACB');
    expect(current(s)).toBe('A');
    s = gameReducer(s, { type: 'PLACE_WORD', startRow: 7, startCol: 7, word: 'HI', direction: 'horizontal' });
    s = gameReducer(s, { type: 'SUBMIT_WORD', word: 'HI', score: 5 });
    expect(current(s)).toBe('C');
  });
});
