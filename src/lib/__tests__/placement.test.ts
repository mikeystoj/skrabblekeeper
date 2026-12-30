import { describe, it, expect } from 'vitest';
import {
  calculatePlacedWordScore,
  getAvailableSpaces,
  getIntersections,
  checkWordConnectsToBoard,
  checkFirstWordCoversCenter,
  filterWordInput,
  faceValuePreview,
  type Board,
} from '../placement';
import { getLetterValue, showBlanksAsCapitals } from '../scoring';
import { TILE_SETS } from '../tileSets';
import { ALPHABET, BOARD_SIZE } from '../constants';

const createEmptyBoard = (): Board =>
  Array.from({ length: BOARD_SIZE }, () => Array<null>(BOARD_SIZE).fill(null));

const en = (l: string) => getLetterValue(l, TILE_SETS.en.values);
const de = (l: string) => getLetterValue(l, TILE_SETS.de.values);

function catBoard(): Board {
  const board = createEmptyBoard();
  'CAT'.split('').forEach((letter, i) => {
    board[7][7 + i] = { letter, row: 7, col: 7 + i, playerId: 'p1' };
  });
  return board;
}

describe('placement', () => {
  const empty = createEmptyBoard();

  it('first word CAT on centre scores 10', () => {
    const r = calculatePlacedWordScore(empty, 'CAT', 7, 7, 'horizontal', en);
    expect(r).toMatchObject({ totalScore: 10, wordDisplay: 'CAT', isBingo: false });
  });

  it('blank tile scores zero', () => {
    expect(calculatePlacedWordScore(empty, 'cAT', 7, 7, 'horizontal', en).totalScore).toBe(4);
  });

  it('bingo adds 50', () => {
    const r = calculatePlacedWordScore(empty, 'ABCDEFG', 7, 7, 'horizontal', en);
    expect(r.totalScore).toBe(84);
    expect(r.isBingo).toBe(true);
  });

  it('crossing an existing tile', () => {
    const r = calculatePlacedWordScore(catBoard(), 'BAT', 6, 8, 'vertical', en);
    expect(r.totalScore).toBe(9);
    expect(r.wordDisplay).toBe('BAT');
  });

  it('extending a word', () => {
    expect(calculatePlacedWordScore(catBoard(), 'CATS', 7, 7, 'horizontal', en).totalScore).toBe(6);
  });

  it('edition values are used', () => {
    const r = calculatePlacedWordScore(empty, 'ÄB', 7, 7, 'horizontal', de);
    expect(r.totalScore).toBe((de('Ä') + de('B')) * 2);
  });

  it('conflict detected', () => {
    const hits = getIntersections(catBoard(), 'BOT', 6, 8, 'vertical');
    expect(hits).toHaveLength(1);
    expect(hits[0].matches).toBe(false);
  });

  it('first word must cover centre', () => {
    // CAT at (7,8) spans cols 8-10 and misses the centre column, so web logic says false
    expect(checkFirstWordCoversCenter('CAT', 7, 8, 'horizontal')).toBe(false);
    expect(checkFirstWordCoversCenter('CAT', 7, 6, 'horizontal')).toBe(true);
    expect(checkFirstWordCoversCenter('CAT', 7, 8, 'vertical')).toBe(false);
  });

  it('connects', () => {
    const board = catBoard();
    expect(checkWordConnectsToBoard(board, 'DOG', 0, 0, 'horizontal')).toBe(false);
    expect(checkWordConnectsToBoard(board, 'AT', 6, 9, 'vertical')).toBe(true);
  });

  it('spaces to edge', () => {
    expect(getAvailableSpaces(empty, 7, 12, 'horizontal')).toBe(3);
  });

  it('filter keeps blanks and uppercases', () => {
    expect(filterWordInput('cat1x', 'cA', ALPHABET, 15)).toBe('cATX');
    expect(filterWordInput('abcdef', '', ALPHABET, 3)).toBe('ABC');
  });

  it('face value preview', () => {
    expect(faceValuePreview('cAT', en)).toBe(2);
  });
});

describe('showBlanksAsCapitals', () => {
  it('shows blanks as capitals and leaves ß alone', () => {
    expect(showBlanksAsCapitals('cAt')).toBe('CAT');
    expect(showBlanksAsCapitals('STRAßE')).toBe('STRAßE');
  });
});

describe('filterWordInput keeps blanks when letters around them change', () => {
  const edit = (raw: string, previous: string) => filterWordInput(raw, previous, [...ALPHABET, 'ß'], BOARD_SIZE);

  it.each([
    ['deleting a letter before the blank', 'CAT', 'HcAT', 'cAT'],
    ['adding a letter before the blank', 'SCAT', 'cAT', 'ScAT'],
    ['deleting a letter after the blank', 'CT', 'cAT', 'cT'],
    ['deleting between two blanks', 'CT', 'cAt', 'ct'],
    ['typing over the blank', 'BAT', 'cAT', 'BAT'],
    ['deleting the blank', 'AT', 'cAT', 'AT'],
    ['deleting before ß', 'AßE', 'TAßE', 'AßE'],
  ])('%s', (_, raw, previous, expected) => {
    expect(edit(raw, previous)).toBe(expected);
  });
});
