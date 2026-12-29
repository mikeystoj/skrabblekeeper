import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gameReducer, initialState } from '../gameReducer';
import { calculatePlacedWordScore } from '../placement';
import { getLetterValue } from '../scoring';
import type { Direction, GameState } from '../types';
import { getDependentWord, getWordPlacement, planWordEdit } from '../wordEdits';

const value = (l: string) => getLetterValue(l);

function play(state: GameState, word: string, startRow: number, startCol: number, direction: Direction): GameState {
  vi.advanceTimersByTime(1000);
  const s = calculatePlacedWordScore(state.board, word, startRow, startCol, direction, value);
  const next = gameReducer(state, { type: 'PLACE_WORD', startRow, startCol, word, direction });
  return gameReducer(next, { type: 'SUBMIT_WORD', word: s.wordDisplay, score: s.totalScore, breakdown: s.breakdown });
}
const row = (s: GameState, r: number) => s.board[r].map((t) => t?.letter ?? '.').join('');
const id = (s: GameState, word: string) =>
  s.players.flatMap((p) => p.words).find((w) => w.word.split(' + ')[0] === word)!.id;
function edit(s: GameState, word: string, text: string) {
  const plan = planWordEdit(s, id(s, word), text, value);
  if (!plan || 'error' in plan) throw new Error(JSON.stringify(plan));
  return gameReducer(s, { type: 'EDIT_WORD', wordId: id(s, word), ...plan });
}
const errorOf = (s: GameState, word: string, text: string) => {
  const plan = planWordEdit(s, id(s, word), text, value);
  return plan && 'error' in plan ? plan.error : null;
};

let game: GameState;
beforeEach(() => {
  vi.useFakeTimers();
  game = initialState;
  for (const name of ['Ann', 'Bob']) game = gameReducer(game, { type: 'ADD_PLAYER', name });
  game = gameReducer(game, { type: 'START_GAME' });
  game = play(game, 'CATS', 7, 5, 'horizontal'); // Ann: S lands on 7,8
  game = play(game, 'STOP', 7, 8, 'vertical'); // Bob, through the S
  game = play(game, 'PEN', 10, 8, 'horizontal'); // Ann, through the P
});
afterEach(() => vi.useRealTimers());

describe('getWordPlacement', () => {
  it('finds the whole word, including letters that were already there', () => {
    expect(getWordPlacement(game, id(game, 'STOP'))).toMatchObject({ row: 7, col: 8, direction: 'vertical', text: 'STOP' });
    expect(getWordPlacement(game, id(game, 'PEN'))).toMatchObject({ row: 10, col: 8, direction: 'horizontal', text: 'PEN' });
    expect(getWordPlacement(game, 'nope')).toBeNull();
  });

  it('works out the direction of a word made by a single tile', () => {
    const s = play(game, 'PENS', 10, 8, 'horizontal');
    expect(getWordPlacement(s, id(s, 'PENS'))).toMatchObject({ direction: 'horizontal', text: 'PENS' });
  });
});

describe('editing a word', () => {
  it('gives the original score back when nothing changes', () => {
    for (const p of game.players) {
      for (const w of p.words) {
        const text = getWordPlacement(game, w.id)!.text;
        expect(planWordEdit(game, w.id, text, value)).toMatchObject({ word: w.word, score: w.score });
      }
    }
  });

  it('changes the board, the word and the player total, and nothing else', () => {
    const s = edit(game, 'CATS', 'BATS');
    expect(row(s, 7)).toBe('.....BATS......');
    expect(s.players[0].words[0]).toMatchObject({ word: 'BATS', id: id(game, 'CATS') });
    expect(s.players[0].score).toBe(s.players[0].words.reduce((n, w) => n + w.score, 0));
    expect(s.players[1]).toEqual(game.players[1]);
    expect(s.currentPlayerId).toBe(game.currentPlayerId);
  });

  it('can make a word longer or shorter', () => {
    const longer = edit(game, 'PEN', 'PENCE');
    expect(row(longer, 10)).toBe('........PENCE..');
    expect(row(edit(longer, 'PENCE', 'PEN'), 10)).toBe('........PEN....');
  });

  it("won't change letters that other words use", () => {
    expect(errorOf(game, 'CATS', 'CATE')).toEqual({ type: 'shared', letter: 'S', word: 'STOP' });
    expect(errorOf(game, 'CATS', 'CAT')).toEqual({ type: 'shared', letter: 'S', word: 'STOP' });
    expect(errorOf(game, 'STOP', 'ATOP')).toEqual({ type: 'shared', letter: 'S', word: 'CATS' });
    expect(errorOf(game, 'STOP', 'STOW')).toEqual({ type: 'shared', letter: 'P', word: 'PEN' });
  });

  it('rejects words that are empty, too long or leave no tiles', () => {
    expect(errorOf(game, 'PEN', '')).toEqual({ type: 'empty' });
    expect(errorOf(game, 'PEN', 'P')).toEqual({ type: 'empty' });
    expect(errorOf(game, 'PEN', 'PENNNNNN')).toEqual({ type: 'edge' });
  });

  it('keeps the first word on the centre star', () => {
    let s = gameReducer(initialState, { type: 'ADD_PLAYER', name: 'Ann' });
    s = play(s, 'CAT', 7, 5, 'horizontal');
    expect(errorOf(s, 'CAT', 'CA')).toEqual({ type: 'disconnected' });
  });

  it('keeps blanks worth nothing', () => {
    let s = gameReducer(initialState, { type: 'ADD_PLAYER', name: 'Ann' });
    s = play(s, 'qAT', 7, 7, 'horizontal');
    expect(getWordPlacement(s, id(s, 'QAT'))!.text).toBe('qAT');
    expect(edit(s, 'QAT', 'qATS').players[0].score).toBe((0 + 1 + 1 + 1) * 2);
  });
});

describe('deleting a word', () => {
  it('names the later word that needs its letters', () => {
    expect(getDependentWord(game, id(game, 'CATS'))).toBe('STOP');
    expect(getDependentWord(game, id(game, 'STOP'))).toBe('PEN');
    expect(getDependentWord(game, id(game, 'PEN'))).toBeNull();
  });

  it('allows an earlier word that nothing depends on', () => {
    const s = play(game, 'COT', 7, 5, 'vertical');
    expect(getDependentWord(s, id(s, 'PEN'))).toBeNull();
    const after = gameReducer(s, { type: 'DELETE_WORD', wordId: id(s, 'PEN') });
    expect(row(after, 10)).toBe('........P......'); // the P belongs to STOP
    expect(after.players[0].words.map((w) => w.word)).toEqual(['CATS']);
    expect(after.players[0].score).toBe(after.players[0].words[0].score);
    expect(after.players[1]).toEqual(s.players[1]);
  });

  it('ignores a word that is not there', () => {
    expect(gameReducer(game, { type: 'DELETE_WORD', wordId: 'nope' })).toBe(game);
  });
});
