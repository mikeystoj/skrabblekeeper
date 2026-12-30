import { BOARD_LAYOUT, BOARD_SIZE } from './constants';
import type { Translations } from './i18n';
import type { ShareableGame } from './shareableGame';
import { palettes, type ThemeId } from './themes';

export type ScoreImageFormat = 'story' | 'grid';

// The grid is 3:4 because that is the shape of Instagram's profile grid, so nothing is cropped
export const SCORE_IMAGE_SIZE: Record<ScoreImageFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  grid: { width: 1080, height: 1440 },
};

/** The logo with cream lettering (its last two shapes), for dark backgrounds. */
async function loadLightLogo(): Promise<HTMLImageElement> {
  const svg = await (await fetch('/SkrabbleKeeperLogo.svg')).text();
  const shapes = svg.split(/(?=<path)/);
  const light = shapes.map((s, i) => (i >= shapes.length - 2 ? s.replace('#192B42', '#F5F0E8') : s)).join('');
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(light)}`;
  await image.decode();
  return image;
}

/** Draws the picture of a finished game that people share. */
export async function drawScoreImage(
  canvas: HTMLCanvasElement,
  { players, tiles }: ShareableGame,
  format: ScoreImageFormat,
  theme: ThemeId,
  t: Translations
): Promise<void> {
  const family = getComputedStyle(document.body).fontFamily;
  const [logo] = await Promise.all([
    loadLightLogo(),
    document.fonts.load(`700 40px ${family}`),
    document.fonts.load(`500 40px ${family}`),
  ]);

  const { width, height } = SCORE_IMAGE_SIZE[format];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No canvas');
  const p = palettes[theme];
  const story = format === 'story';
  const ranked = [...players].sort((a, b) => b.score - a.score);
  const top = ranked[0]?.score ?? 0;
  const tie = ranked.filter((player) => player.score === top).length > 1;

  const box = (x: number, y: number, w: number, h: number, radius: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  };
  const text = (value: string, x: number, y: number, size: number, weight: number, color: string, align: CanvasTextAlign, maxWidth?: number) => {
    ctx.font = `${weight} ${size}px ${family}`;
    // Shrink long names to fit rather than squashing them
    const wide = maxWidth ? ctx.measureText(value).width / maxWidth : 0;
    if (wide > 1) ctx.font = `${weight} ${size / wide}px ${family}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y);
  };

  box(0, 0, width, height, 0, p.primary);

  // Work out the height first, so everything can be centred
  const gap = 36;
  const side = 90;
  const boardSize = story ? 870 : 846;
  const logoWidth = story ? 450 : 336;
  const logoHeight = (logoWidth * 368) / 794;
  const rowHeight = 102;
  const rows = Math.ceil(ranked.length / 2);
  const scoresHeight = rows * rowHeight + (rows - 1) * 18;
  const headHeight = story ? logoHeight + gap + 96 : logoHeight;
  const total = headHeight + gap + boardSize + gap + scoresHeight + (story ? gap + 40 : 0);
  // Instagram covers the bottom of a story with its own buttons, so it sits slightly high
  let y = (height - total) / 2 - (story ? 36 : 0);

  const title = tie ? t.app.shareTie : t.app.shareWins.replace('{name}', ranked[0]?.name ?? '');
  if (story) {
    ctx.drawImage(logo, (width - logoWidth) / 2, y, logoWidth, logoHeight);
    text(title, width / 2, y + logoHeight + gap + 48, 78, 700, p.onPrimary, 'center', width - side * 2);
  } else {
    ctx.drawImage(logo, side, y, logoWidth, logoHeight);
    text(title, width - side, y + logoHeight / 2, 66, 700, p.onPrimary, 'right', width - side * 2 - logoWidth - 36);
  }
  y += headHeight + gap;

  // Board, in a thin frame
  const left = (width - boardSize) / 2;
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(left + 3, y + 3, boardSize - 6, boardSize - 6, 24);
  ctx.stroke();
  const inset = 24;
  const cell = (boardSize - inset * 2) / BOARD_SIZE;
  const colors = {
    TW: p.primary, DW: p.primaryMid, STAR: p.primaryMid, TL: p.tripleLetter, DL: p.doubleLetter, none: p.square,
  };
  const letters = new Map(tiles.map((tile) => [`${tile.row}-${tile.col}`, tile.letter]));
  BOARD_LAYOUT.forEach((squares, r) =>
    squares.forEach((bonus, c) => {
      const letter = letters.get(`${r}-${c}`);
      const x = left + inset + c * cell;
      const cy = y + inset + r * cell;
      box(x + 1.5, cy + 1.5, cell - 3, cell - 3, 4, letter ? p.onPrimary : colors[bonus ?? 'none']);
      if (letter) text(letter.toUpperCase(), x + cell / 2, cy + cell / 2 + 2, cell * 0.66, 700, p.primary, 'center');
    })
  );
  y += boardSize + gap;

  // Scores, two to a row
  const rowWidth = (width - side * 2 - 18) / 2;
  ranked.forEach((player, i) => {
    const alone = i === ranked.length - 1 && i % 2 === 0;
    const x = alone ? (width - rowWidth) / 2 : side + (i % 2) * (rowWidth + 18);
    const rowY = y + Math.floor(i / 2) * (rowHeight + 18);
    const best = player.score === top;
    ctx.globalAlpha = best ? 1 : 0.14;
    box(x, rowY, rowWidth, rowHeight, 18, best ? p.accent : p.onPrimary);
    ctx.globalAlpha = 1;
    const color = best ? p.primary : p.onPrimary;
    text(player.name, x + 30, rowY + rowHeight / 2 + 2, 42, 500, color, 'left', rowWidth - 190);
    text(String(player.score), x + rowWidth - 30, rowY + rowHeight / 2 + 2, 54, 700, color, 'right');
  });
  y += scoresHeight + gap;

  if (story) {
    ctx.globalAlpha = 0.75;
    text('skrabblekeeper.com', width / 2, y + 20, 39, 500, p.onPrimary, 'center');
    ctx.globalAlpha = 1;
  }
}

/** Opens the share sheet on phones that can share pictures, otherwise downloads it. */
export async function shareCanvas(canvas: HTMLCanvasElement): Promise<void> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('No image');
  const file = new File([blob], 'skrabble-keeper.png', { type: 'image/png' });
  // Desktop share menus rarely lead to Instagram, so computers get the file
  if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) throw error; // Closed the share sheet
    }
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
