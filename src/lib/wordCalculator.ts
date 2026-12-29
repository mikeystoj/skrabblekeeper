import { BINGO_BONUS } from './constants';

export type LetterBonus = 'none' | 'DL' | 'TL' | 'blank';

export interface CalculatorLetter {
  letter: string;
  bonus: LetterBonus;
}

const TIMES = { none: 1, DL: 2, TL: 3, blank: 0 } as const;

/** Score of one word worked out by hand: letter bonuses first, then word bonuses, then the bingo. */
export function calculateWord(
  letters: CalculatorLetter[],
  values: Record<string, number>,
  wordMultiplier: number,
  bingo: boolean
) {
  const points = letters.map(({ letter, bonus }) => (values[letter] ?? 0) * TIMES[bonus]);
  const letterTotal = points.reduce((sum, p) => sum + p, 0);
  return { points, letterTotal, total: letterTotal * wordMultiplier + (bingo ? BINGO_BONUS : 0) };
}
