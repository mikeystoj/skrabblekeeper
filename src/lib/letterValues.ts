import { resolveTileSet, type TileSet, type TileSetId } from './tileSets';
import { getLetterValue } from './scoring';
import { LANGUAGE_CONFIGS } from './proLetters';

export interface LetterValues {
  tileSet: TileSet;
  values: Record<string, number>;
  baseLetters: string[];
  extraLetters: string[];
  getValue: (letter: string) => number;
}

/**
 * Letter values for a game: the tile set (edition), plus any extra letters Pro
 * users mix in from Pro Settings. Extras never override the edition's own values.
 */
export function buildLetterValues(
  tileSetId: TileSetId | undefined,
  isPro: boolean,
  settings: { languages?: string[]; customLetters?: Record<string, { value: number }> }
): LetterValues {
  const tileSet = resolveTileSet(tileSetId);
  const extras: Record<string, number> = {};

  if (isPro) {
    for (const lang of settings.languages || []) {
      for (const [letter, data] of Object.entries(LANGUAGE_CONFIGS[lang]?.customLetters || {})) {
        extras[letter] = data.value;
      }
    }
    for (const [letter, data] of Object.entries(settings.customLetters || {})) {
      extras[letter] = data.value;
    }
  }

  const extraLetters = Object.keys(extras).filter((letter) => !(letter in tileSet.values));
  const values: Record<string, number> = { ...extras, ...tileSet.values };

  return {
    tileSet,
    values,
    baseLetters: tileSet.letters,
    extraLetters,
    getValue: (letter: string) => getLetterValue(letter, values),
  };
}
