import { describe, it, expect, vi } from 'vitest';
import { gameReducer, initialState } from '../gameReducer';
import type { GameAction, GameState } from '../types';

function run(actions: GameAction[], start: GameState = initialState): GameState {
  return actions.reduce(gameReducer, start);
}

const twoPlayers: GameAction[] = [
  { type: 'ADD_PLAYER', name: 'A' },
  { type: 'ADD_PLAYER', name: 'B' },
];

describe('gameReducer', () => {
  it('START_GAME starts with the first player and tile set', () => {
    const s = run([...twoPlayers, { type: 'START_GAME', tileSet: 'de' }]);
    expect(s.gameStarted).toBe(true);
    expect(s.currentPlayerId).toBe(s.players[0].id);
    expect(s.tileSet).toBe('de');
  });

  it('submits a word, advances turn, and undoes it', () => {
    const started = run([...twoPlayers, { type: 'START_GAME', tileSet: 'en' }]);
    const placed = run(
      [
        { type: 'PLACE_WORD', startRow: 7, startCol: 7, word: 'CAT', direction: 'horizontal' },
        { type: 'SUBMIT_WORD', word: 'CAT', score: 10 },
      ],
      started
    );
    expect(placed.players[0].score).toBe(10);
    expect(placed.currentPlayerId).toBe(placed.players[1].id);
    expect(placed.pendingTiles).toEqual([]);
    expect(placed.board[7][7]).not.toBeNull();

    const undone = gameReducer(placed, { type: 'UNDO_LAST_WORD' });
    expect(undone.players[0].score).toBe(0);
    expect(undone.board.flat().every((c) => c === null)).toBe(true);
    expect(undone.currentPlayerId).toBe(undone.players[0].id);
  });

  it('NEW_GAME keeps players and tileSet and resets scores; FULL_NEW_GAME resets all', () => {
    const played = run([
      ...twoPlayers,
      { type: 'START_GAME', tileSet: 'fr' },
      { type: 'PLACE_WORD', startRow: 7, startCol: 7, word: 'CAT', direction: 'horizontal' },
      { type: 'SUBMIT_WORD', word: 'CAT', score: 10 },
    ]);
    const next = gameReducer(played, { type: 'NEW_GAME' });
    expect(next.players.map((p) => p.name)).toEqual(['A', 'B']);
    expect(next.players.every((p) => p.score === 0)).toBe(true);
    expect(next.tileSet).toBe('fr');
    expect(gameReducer(played, { type: 'FULL_NEW_GAME' })).toBe(initialState);
  });

  it('is pure: START_GAME does not call fetch', () => {
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    run([...twoPlayers, { type: 'START_GAME' }]);
    expect(f).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
