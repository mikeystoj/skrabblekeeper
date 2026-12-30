import type { GameState } from './types';

/** What the score picture needs. Works for the game being played and for saved ones. */
export interface ShareableGame {
  players: { name: string; score: number }[];
  /** The letters on the board. */
  tiles: { letter: string; row: number; col: number }[];
}

export function boardTiles(board: GameState['board']): ShareableGame['tiles'] {
  return board.flatMap((squares, row) => squares.flatMap((tile, col) => (tile ? [{ letter: tile.letter, row, col }] : [])));
}
