import { describe, expect, it } from 'vitest';
import { LETTER_VALUES } from '../constants';
import { calculateWord, type LetterBonus } from '../wordCalculator';

const word = (text: string, bonuses: Record<number, LetterBonus> = {}) =>
  [...text].map((letter, i) => ({ letter, bonus: bonuses[i] ?? ('none' as const) }));

describe('calculateWord', () => {
  it('matches the worked examples in the scoring guide', () => {
    expect(calculateWord(word('QUIZ'), LETTER_VALUES, 1, false).total).toBe(22);
    expect(calculateWord(word('QUIZ', { 3: 'TL' }), LETTER_VALUES, 1, false).total).toBe(42);
    expect(calculateWord(word('QUIZ'), LETTER_VALUES, 2, false).total).toBe(44);
    expect(calculateWord(word('RETAINS'), LETTER_VALUES, 2, true).total).toBe(64);
  });

  it('applies letter bonuses before word bonuses, and scores blanks 0', () => {
    expect(calculateWord(word('QUIZ', { 0: 'DL', 3: 'blank' }), LETTER_VALUES, 9, false).total).toBe(198);
  });
});
