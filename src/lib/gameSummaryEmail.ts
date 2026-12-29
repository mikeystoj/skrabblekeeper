import { BOARD_LAYOUT } from './constants';
import type { GameSummary } from './gameSummary';
import type { Translations } from './i18n';
import { getLetterValue } from './scoring';
import { SITE_URL } from './site';
import { resolveTileSet } from './tileSets';

// Same colours as the board in the app's Classic theme
const SQUARES: Record<string, { bg: string; label: string }> = {
  TW: { bg: '#1e3a5f', label: 'TW' },
  DW: { bg: '#3d5a80', label: 'DW' },
  TL: { bg: '#8b7355', label: 'TL' },
  DL: { bg: '#a69076', label: 'DL' },
  STAR: { bg: '#3d5a80', label: '&#9733;' },
};
const PLAIN_SQUARE = { bg: '#404f71', label: '&nbsp;' };

// A PNG, as mail apps don't show SVGs. Its alt text is styled for when images are blocked.
const LOGO_URL = `${SITE_URL}/email-logo.png`;

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// A table rather than an image, because many mail apps hide images until you allow them.
// Styles are kept short so it stays well under the size at which Gmail cuts emails off.
function boardHtml(summary: GameSummary): string {
  const { values } = resolveTileSet(summary.tileSet);
  const rows = summary.board.map((row, r) => {
    const cells = Array.from(row).map((letter, c) => {
      if (letter !== ' ') {
        const blank = letter !== letter.toUpperCase();
        const points = blank ? '' : `<sub style="font-size:7px">${getLetterValue(letter, values)}</sub>`;
        return `<td bgcolor="${blank ? '#e7e0f5' : '#faf8f3'}" style="color:#1e3a5f;font-size:13px;font-weight:bold">${letter.toUpperCase()}${points}</td>`;
      }
      const square = SQUARES[BOARD_LAYOUT[r][c] ?? ''] ?? PLAIN_SQUARE;
      return `<td bgcolor="${square.bg}" style="color:#d4c4a8;font-size:7px">${square.label}</td>`;
    });
    return `<tr height="24" align="center">${cells.join('')}</tr>`;
  });
  return `<table role="presentation" width="100%" cellspacing="1" cellpadding="0" bgcolor="#1e3a5f" style="table-layout:fixed;max-width:420px;margin:0 auto;border:3px solid #1e3a5f;border-radius:6px;line-height:1">${rows.join('')}</table>`;
}

export function renderGameSummaryEmail(summary: GameSummary, t: Translations) {
  const ranked = [...summary.players].sort((a, b) => b.score - a.score);
  const isWinner = (score: number) => score === ranked[0].score;
  const heading = (text: string) =>
    `<h2 style="color:#1e3a5f;font-size:16px;margin:28px 0 10px">${escape(text)}</h2>`;
  const row = (cells: string, bg = '#ffffff') => `<tr bgcolor="${bg}">${cells}</tr>`;
  const cell = (content: string, extra = '') => `<td style="padding:7px 10px;${extra}">${content}</td>`;

  const scores = ranked.map((p) =>
    row(
      cell(`${isWinner(p.score) ? '&#127942; ' : ''}${escape(p.name)}`) +
        cell(`<b>${p.score}</b>`, 'text-align:right'),
      isWinner(p.score) ? '#ebdcc3' : '#f5f0e8',
    ),
  );
  const turns = summary.turns.map((turn, i) =>
    row(
      cell(String(i + 1), 'color:#8b7355;width:20px') +
        cell(`<b>${escape(turn.word)}</b>`) +
        cell(escape(summary.players[turn.player].name)) +
        cell(`+${turn.score}`.replace('+-', '-'), 'text-align:right'),
      i % 2 ? '#ffffff' : '#faf8f3',
    ),
  );
  const table = (rows: string[]) =>
    `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="color:#1e3a5f;font-size:14px">${rows.join('')}</table>`;

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f5f0e8;margin:0;padding:16px 8px">
<div style="max-width:500px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden">
<div style="background:#1e3a5f;padding:24px;text-align:center"><img src="${LOGO_URL}" width="220" height="102" alt="Skrabble Keeper" style="display:block;margin:0 auto;border:0;color:#f5f0e8;font-size:22px;font-weight:bold">
<p style="color:#d4c4a8;margin:6px 0 0;font-size:14px">${escape(t.app.summarySubject)}${summary.durationMinutes > 0 ? ` &middot; ${summary.durationMinutes} min` : ''}</p></div>
<div style="padding:4px 14px 24px">
${heading(t.app.summaryScores)}${table(scores)}
${heading(t.app.summaryBoard)}${boardHtml(summary)}
${heading(t.app.summaryWords)}${table(turns)}
</div>
<div style="background:#f5f0e8;padding:18px;text-align:center;color:#6b7a90;font-size:12px;line-height:1.6">${escape(t.app.summaryWhy)}<br><a href="${SITE_URL}" style="color:#1e3a5f">skrabblekeeper.com</a></div>
</div></body></html>`;

  const text = [
    t.app.summaryScores,
    ...ranked.map((p) => `${p.name}: ${p.score}`),
    '',
    t.app.summaryBoard,
    ...summary.board.map((r) => Array.from(r).map((l) => (l === ' ' ? '.' : l)).join(' ')),
    '',
    t.app.summaryWords,
    ...summary.turns.map((turn, i) => `${i + 1}. ${turn.word} (${summary.players[turn.player].name}) ${turn.score}`),
    '',
    t.app.summaryWhy,
    SITE_URL,
  ].join('\n');

  return { subject: t.app.summarySubject, html, text };
}
