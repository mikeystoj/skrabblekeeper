import { calculatePlacedWordScore } from '@shared/placement';
import { createEmptyBoard } from '@shared/gameReducer';
import { getLetterValue } from '@shared/scoring';
import { TILE_SETS } from '@shared/tileSets';
import { BOARD_SIZE } from '@shared/constants';
import { getTranslations } from '@shared/i18n';
import { SUPPORT_EMAIL } from '@shared/site';
import { theme } from '@/theme';

describe('shared code via @shared/*', () => {
  it('scores CAT on the centre star as 10 with English values', () => {
    const result = calculatePlacedWordScore(
      createEmptyBoard(),
      'CAT',
      7,
      7,
      'horizontal',
      (l) => getLetterValue(l, TILE_SETS.en.values),
    );
    expect(result.totalScore).toBe(10);
  });

  it('resolves the other shared modules', () => {
    expect(BOARD_SIZE).toBe(15);
    expect(getTranslations('de')).toBeDefined();
    expect(SUPPORT_EMAIL).toMatch(/@/);
  });

  it('exposes the theme palette from @/theme', () => {
    expect(theme.colors.navy).toBe('#1e3a5f');
    expect(theme.colors.cream).toBe('#faf8f5');
    expect(theme.multiplier.TW.bg).toBe('#1e3a5f');
  });
});
