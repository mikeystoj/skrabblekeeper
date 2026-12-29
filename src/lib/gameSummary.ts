import { BOARD_SIZE } from './constants';
import { isTileSetId, type TileSetId } from './tileSets';
import type { GameState } from './types';

/** A finished game, as sent to the server to be emailed. */
export interface GameSummary {
  players: { name: string; score: number }[];
  /** Every word in the order it was played. `player` is an index into `players`. */
  turns: { player: number; word: string; score: number }[];
  /** One string per row: a space is an empty square, a lowercase letter is a blank tile. */
  board: string[];
  tileSet: TileSetId;
  durationMinutes: number;
}

const MAX_TURNS = 150;
const EMAIL = /^[^\s@<>",;:()[\]\\]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;

export function isEmail(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 254 && EMAIL.test(value);
}

export function buildGameSummary(state: GameState, durationMinutes: number): GameSummary {
  return {
    players: state.players.map(({ name, score }) => ({ name, score })),
    turns: state.players
      .flatMap((p, player) => p.words.map((w) => ({ player, word: w.word, score: w.score, at: w.timestamp })))
      .sort((a, b) => a.at - b.at)
      .map(({ player, word, score }) => ({ player, word, score })),
    board: state.board.map((row) => row.map((tile) => tile?.letter ?? ' ').join('')),
    tileSet: state.tileSet ?? 'en',
    durationMinutes,
  };
}

/**
 * Anyone can call the endpoint, so names and words are cut down to plain text that mail apps
 * can't turn into a link. Otherwise it could be used to send people spam.
 */
function plain(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const text = value
    .replace(/[^\p{L}\p{M}\p{N}\p{Extended_Pictographic}\u200d '’&+,()-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(text).slice(0, max).join('');
}

const isScore = (v: unknown): v is number => Number.isInteger(v) && Math.abs(v as number) < 10000;

/** Rebuilds a summary from untrusted input, or returns null if it isn't one. */
export function parseGameSummary(input: unknown): GameSummary | null {
  const raw = input as Partial<Record<keyof GameSummary, unknown>> | null;
  if (!raw || !Array.isArray(raw.players) || !Array.isArray(raw.turns) || !Array.isArray(raw.board)) return null;
  // Up to 4 players today; a little room so older servers accept newer apps
  if (raw.players.length < 1 || raw.players.length > 8 || raw.turns.length > MAX_TURNS) return null;
  if (!isTileSetId(raw.tileSet)) return null;

  const players: GameSummary['players'] = [];
  for (const [i, p] of raw.players.entries()) {
    const name = plain(p?.name, 20);
    if (name === null || !isScore(p?.score)) return null;
    players.push({ name: name || `Player ${i + 1}`, score: p.score });
  }

  const turns: GameSummary['turns'] = [];
  for (const t of raw.turns) {
    const word = plain(t?.word, 40);
    if (!word || !isScore(t?.score) || !Number.isInteger(t?.player) || !players[t.player]) return null;
    turns.push({ player: t.player, word, score: t.score });
  }

  const board = raw.board;
  const validRow = (r: unknown) => typeof r === 'string' && Array.from(r).length === BOARD_SIZE && /^[\p{L} ]+$/u.test(r);
  if (board.length !== BOARD_SIZE || !board.every(validRow)) return null;

  const minutes = Number(raw.durationMinutes);
  return {
    players,
    turns,
    board: board as string[],
    tileSet: raw.tileSet,
    durationMinutes: Number.isFinite(minutes) ? Math.min(Math.max(Math.round(minutes), 0), 1440) : 0,
  };
}
