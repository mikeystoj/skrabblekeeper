import { palettes, type ThemeId } from '@shared/themes';

export { isThemeId, THEME_IDS, type ThemeId } from '@shared/themes';

/** Colour with opacity, from a #rrggbb value. */
export function alpha(hex: string, opacity: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${opacity})`;
}

// DM Sans via @expo-google-fonts/dm-sans (loaded with expo-font in the root layout).
const fontFamily = {
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semibold: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
} as const;

function createTheme(id: ThemeId) {
  const c = palettes[id];
  return {
    id,
    colors: {
      primary: c.primary,
      primaryMid: c.primaryMid,
      background: c.background,
      onPrimary: c.onPrimary,
      accent: c.accent,
      surface: c.surface,
      border: c.border,
      white: '#ffffff',
    },
    // Board squares by multiplier
    multiplier: {
      TW: { bg: c.primary, text: c.onPrimary, label: 'TW' },
      DW: { bg: c.primaryMid, text: c.onPrimary, label: 'DW' },
      TL: { bg: c.tripleLetter, text: c.onPrimary, label: 'TL' },
      DL: { bg: c.doubleLetter, text: c.onPrimary, label: 'DL' },
      STAR: { bg: c.primaryMid, text: c.onPrimary, label: '★' },
      default: { bg: c.square, text: c.border, label: '' },
    },
    // Tile states. Blank tiles stay neutral grey in every theme.
    tile: {
      placed: { bg: c.onPrimary, text: c.primary },
      pending: { bg: c.background, text: c.primary, ring: c.primary },
      preview: { bg: c.surface, text: c.primary, ring: c.primary },
      previewEmpty: { bg: alpha(c.border, 0.5), ring: alpha(c.primary, 0.5) },
      blank: { bg: '#f5f5f4', text: '#57534e' },
      blankPending: { bg: '#e7e5e4', text: '#44403c' },
      blankPreview: { bg: '#e7e5e4', text: '#57534e' },
      blankBorder: '#78716c',
      border: alpha(c.primary, 0.2),
    },
    fontFamily,
  };
}

export type Theme = ReturnType<typeof createTheme>;

export const themes: Record<ThemeId, Theme> = {
  classic: createTheme('classic'),
  forest: createTheme('forest'),
  berry: createTheme('berry'),
  slate: createTheme('slate'),
};

export const defaultTheme = themes.classic;
