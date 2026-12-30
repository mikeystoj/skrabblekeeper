// Draws every website and app icon from scripts/tile.svg. Run from the project root:
//   node scripts/icons.mjs
// Phones crop icons to a circle or rounded square, so the whole tile has to fit inside a circle.
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const NAVY = '#1e3a5f'; // also the Android icon background in mobile/app.config.ts
const SHADOW = '#13253d';
const SIZE = 300;
const TILE_CENTRE = 104.5;

const [rect, letter, points] = readFileSync('scripts/tile.svg', 'utf8').match(/<(rect|path)[^>]*\/>/g);
const shadow = rect.replace(/(fill|stroke)="#\w+"/g, `$1="${SHADOW}"`).replace('rotate', 'translate(3 6) rotate');

/** At scale 1 the tile's corners reach 40% of the icon's width from its centre (50% is the circle's edge). */
const icon = (scale, background) => `<svg width="512" height="512" viewBox="0 0 ${SIZE} ${SIZE}" fill="none" xmlns="http://www.w3.org/2000/svg">
${background}<g transform="translate(150 150) scale(${scale}) translate(-${TILE_CENTRE} -${TILE_CENTRE})">
${shadow}
${rect}
${letter}
${points}
</g>
</svg>
`;
const square = `<rect width="${SIZE}" height="${SIZE}" fill="${NAVY}"/>\n`;
const rounded = `<rect width="${SIZE}" height="${SIZE}" rx="60" fill="${NAVY}"/>\n`;

const png = (svg, size) => sharp(Buffer.from(svg), { density: (72 * size) / 512 * 2 }).resize(size, size).png();
const app = icon(1.08, square);
const tab = icon(1.2, rounded); // tabs don't crop, so the tile can be bigger

await Promise.all([
  // Apple rejects app icons with transparency
  png(app, 1024).removeAlpha().toFile('mobile/assets/icon.png'),
  // Android shows only the middle two thirds of this one
  png(icon(0.72, ''), 1024).toFile('mobile/assets/adaptive-icon.png'),
  png(app, 192).toFile('public/icon-192.png'),
  png(app, 512).toFile('public/icon-512.png'),
  png(icon(1, square), 512).toFile('public/icon-maskable-512.png'),
  png(app, 180).removeAlpha().toFile('src/app/apple-icon.png'),
]);
writeFileSync('src/app/icon.svg', tab);

// favicon.ico: a short index followed by the PNGs
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((s) => png(tab, s).ensureAlpha().toBuffer()));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
images.forEach((image, i) => {
  const at = 6 + 16 * i;
  head.writeUInt8(sizes[i], at);
  head.writeUInt8(sizes[i], at + 1);
  head.writeUInt16LE(1, at + 4);
  head.writeUInt16LE(32, at + 6);
  head.writeUInt32LE(image.length, at + 8);
  head.writeUInt32LE(offset, at + 12);
  offset += image.length;
});
writeFileSync('src/app/favicon.ico', Buffer.concat([head, ...images]));
