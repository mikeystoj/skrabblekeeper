// App palette and type, matching the web (light theme only).
// Multiplier/tile colours are the hex values behind the Tailwind classes in
// src/components/BoardSquare.tsx and MULTIPLIER_COLORS in src/lib/constants.ts.
// Tailwind `stone-*` classes are given as their sRGB hex equivalents.

const colors = {
  navy: '#1e3a5f',
  cream: '#faf8f5',
  cream2: '#f5f0e8',
  tan: '#c4a882',
  white: '#ffffff',
} as const;

// Board squares by multiplier (MULTIPLIER_COLORS).
const multiplier = {
  TW: { bg: '#1e3a5f', text: '#f5f0e8', label: 'TW' },
  DW: { bg: '#3d5a80', text: '#f5f0e8', label: 'DW' },
  TL: { bg: '#8b7355', text: '#f5f0e8', label: 'TL' },
  DL: { bg: '#a69076', text: '#f5f0e8', label: 'DL' },
  STAR: { bg: '#3d5a80', text: '#f5f0e8', label: '★' },
  default: { bg: '#404f71', text: '#d4c4a8', label: '' },
} as const;

// Tile states (BoardSquare.tsx getBackgroundClass / getBorderClass).
const tile = {
  placed: { bg: '#f5f0e8', text: '#1e3a5f' }, // bg-[#f5f0e8] text-[#1e3a5f]
  pending: { bg: '#faf8f5', text: '#1e3a5f', ring: '#1e3a5f' }, // ring-2 ring-[#1e3a5f]
  preview: { bg: '#e8dfd2', text: '#1e3a5f', ring: '#1e3a5f' }, // ring-1
  previewEmpty: { bg: 'rgba(212, 196, 168, 0.5)', ring: 'rgba(30, 58, 95, 0.5)' }, // bg-[#d4c4a8]/50 ring-[#1e3a5f]/50
  blank: { bg: '#f5f5f4', text: '#57534e' }, // bg-stone-100 text-stone-600
  blankPending: { bg: '#e7e5e4', text: '#44403c' }, // bg-stone-200 text-stone-700
  blankPreview: { bg: '#e7e5e4', text: '#57534e' }, // bg-stone-200 text-stone-600
  blankBorder: '#78716c', // border-2 border-dashed border-stone-500
  border: 'rgba(30, 58, 95, 0.2)', // border-[#1e3a5f]/20
} as const;

// DM Sans via @expo-google-fonts/dm-sans (loaded with expo-font in the root layout).
const fontFamily = {
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semibold: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
} as const;

export const theme = { colors, multiplier, tile, fontFamily } as const;
export type Theme = typeof theme;
