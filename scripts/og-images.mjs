// Draws the link preview images in public/og. Run from the project root after changing the text:
//   node scripts/og-images.mjs
// Social sites cache images by address, so if a design changes, bump OG_VERSION in src/lib/seo.ts.
// Needs mobile/node_modules for the DM Sans font (npm install in mobile/).
import { readFileSync, writeFileSync } from 'node:fs';
import { ImageResponse } from 'next/og.js';

const NAVY = '#1e3a5f';
const CREAM = '#f5f0e8';
const IMAGES = {
  home: ['Free Scrabble Score Keeper', 'Tap in your words. We do the maths.'],
  de: ['Kostenloser Scrabble Punktezähler', 'Wort antippen, Punkte fertig.'],
  fr: ['Compteur de points Scrabble gratuit', 'Placez vos mots, on fait les calculs.'],
  es: ['Contador de puntos de Scrabble gratis', 'Pon tus palabras y nosotros sumamos.'],
  it: ['Segnapunti Scrabble gratuito', 'Inserisci le parole, ai conti pensiamo noi.'],
  'how-to-score-scrabble': ['How to Score Scrabble', 'Rules, bonus squares and examples'],
  'scrabble-score-calculator': ['Scrabble Score Calculator', 'Work out any word in seconds'],
  'scrabble-score-sheet': ['Printable Scrabble Score Sheet', 'Free, one page, up to 4 players'],
  'scrabble-letter-values': ['Scrabble Letter Values', 'Points for every tile'],
};

const font = (weight, name) => ({
  name: 'DM Sans',
  weight,
  data: readFileSync(`mobile/node_modules/@expo-google-fonts/dm-sans/${weight}${name}/DMSans_${weight}${name}.ttf`),
});
const fonts = [font(500, 'Medium'), font(700, 'Bold')];

// The lettering (the last two shapes) goes cream so the logo shows up on navy
const shapes = readFileSync('public/SkrabbleKeeperLogo.svg', 'utf8').split(/(?=<path)/);
const logo = `data:image/svg+xml;base64,${Buffer.from(
  shapes.map((s, i) => (i >= shapes.length - 2 ? s.replace('#192B42', CREAM) : s)).join(''),
).toString('base64')}`;

const box = (style, ...children) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });

const LAYOUT = Object.fromEntries(
  [...readFileSync('src/lib/constants.ts', 'utf8').matchAll(/^ {2}\[(.*)\],$/gm)].map((m, i) => [i, m[1].split(', ').map((v) => v.replace(/'|null/g, ''))]),
);
const BONUS = { TW: '#152c49', DW: '#4a6d9a', TL: '#8b7355', DL: '#a69076', STAR: '#4a6d9a' };
const POINTS = { S: 1, C: 3, O: 1, R: 1, E: 1, K: 5, P: 3, Q: 10, Z: 10, J: 8, X: 8, H: 4, W: 4, B: 3, D: 2, A: 1 };

const tile = (letter, size) =>
  box(
    {
      width: size, height: size, borderRadius: size * 0.1, background: '#faf8f3', color: NAVY, position: 'relative',
      alignItems: 'center', justifyContent: 'center', fontSize: size * 0.62, fontWeight: 700,
      boxShadow: '0 3px 6px rgba(0,0,0,0.35)',
    },
    letter,
    box({ position: 'absolute', right: size * 0.09, bottom: size * 0.02, fontSize: size * 0.22 }, String(POINTS[letter])),
  );

// Part of the board with SCORE and KEEPER crossing, running off the right-hand edge
function board() {
  const size = 72;
  const letters = {};
  [...'SCORE'].forEach((l, i) => (letters[`2,${i + 1}`] = l));
  [...'KEEPER'].forEach((l, i) => (letters[`${i + 1},5`] = l));
  const rows = Array.from({ length: 9 }, (_, r) =>
    box({ gap: 5 }, ...Array.from({ length: 8 }, (_, c) => {
      const letter = letters[`${r},${c}`];
      if (letter) return tile(letter, size);
      return box({ width: size, height: size, borderRadius: 7, background: BONUS[LAYOUT[r + 5][c + 3]] ?? '#34527d' });
    })),
  );
  return box({ position: 'absolute', left: 640, top: -32, flexDirection: 'column', gap: 5 }, ...rows);
}

function letterTiles() {
  const rows = ['QZJ', 'XKH', 'BDA'].map((row) => box({ gap: 18 }, ...[...row].map((l) => tile(l, 150))));
  return box({ position: 'absolute', left: 668, top: 72, flexDirection: 'column', gap: 18 }, ...rows);
}

for (const [name, [title, subtitle]] of Object.entries(IMAGES)) {
  const image = box(
    { width: '100%', height: '100%', background: NAVY, fontFamily: 'DM Sans', position: 'relative', overflow: 'hidden' },
    name === 'scrabble-letter-values' ? letterTiles() : board(),
    box(
      { position: 'absolute', left: 60, top: 0, width: 540, height: 630, flexDirection: 'column', justifyContent: 'center' },
      { type: 'img', props: { src: logo, width: 324, height: 150, style: { marginLeft: -4 } } },
      box({ marginTop: 32, fontSize: title.length > 28 ? 52 : 62, lineHeight: 1.1, fontWeight: 700, color: CREAM, letterSpacing: -1 }, title),
      box({ marginTop: 20, fontSize: 28, lineHeight: 1.3, fontWeight: 500, color: '#d4c4a8' }, subtitle),
    ),
  );
  const png = Buffer.from(await new ImageResponse(image, { width: 1200, height: 630, fonts }).arrayBuffer());
  writeFileSync(`public/og/${name}.png`, png);
  console.log(name, `${Math.round(png.length / 1024)} KB`);
}
