// Colour themes for the website and the app. Classic is the default; the others are a Pro feature.
// Colours are named by role, so every component works with every theme.

export interface Palette {
  /** Text, main buttons, board frame and triple-word squares */
  primary: string;
  /** Double-word squares and the star */
  primaryMid: string;
  background: string;
  /** Text on primary, placed tiles, soft panels */
  onPrimary: string;
  accent: string;
  surface: string;
  border: string;
  tripleLetter: string;
  doubleLetter: string;
  /** Plain board squares */
  square: string;
}

export const THEME_IDS = ['classic', 'forest', 'berry', 'slate'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export const palettes: Record<ThemeId, Palette> = {
  classic: {
    primary: '#1e3a5f', primaryMid: '#3d5a80', background: '#faf8f5', onPrimary: '#f5f0e8', accent: '#c4a882',
    surface: '#e8dfd2', border: '#d4c4a8', tripleLetter: '#8b7355', doubleLetter: '#a69076', square: '#404f71',
  },
  forest: {
    primary: '#17452f', primaryMid: '#2f7d57', background: '#f7f9f4', onPrimary: '#f0f4ea', accent: '#d0ac5c',
    surface: '#dde7d6', border: '#bfcfb6', tripleLetter: '#94641f', doubleLetter: '#ad8a4a', square: '#3f6350',
  },
  berry: {
    primary: '#5a1a3c', primaryMid: '#a33f72', background: '#fcf7f9', onPrimary: '#f9edf2', accent: '#dc9fb4',
    surface: '#f1dfe6', border: '#dfc2cd', tripleLetter: '#6a4c93', doubleLetter: '#9179b0', square: '#74465d',
  },
  slate: {
    primary: '#272b33', primaryMid: '#586272', background: '#f7f7f8', onPrimary: '#f2f2f4', accent: '#e9a65a',
    surface: '#e2e4e8', border: '#c7cbd2', tripleLetter: '#a8571b', doubleLetter: '#bd8148', square: '#424853',
  },
};

export function isThemeId(value: unknown): value is ThemeId {
  return THEME_IDS.includes(value as ThemeId);
}
