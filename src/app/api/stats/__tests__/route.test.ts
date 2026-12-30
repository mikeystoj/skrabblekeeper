import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const writes: { table: string; kind: string; values: Record<string, unknown> }[] = [];
let today: Record<string, unknown> | null = null;

const totals = {
  id: 1,
  total_games_started: 9,
  total_games_completed: 4,
  total_points_scored: 100,
  highest_game_score: 500,
  highest_game_winner: 'Sam',
  first_game_at: '2026-01-01T00:00:00Z',
};

// Only the server client exists in this mock, so using any other client fails the test
vi.mock('@/lib/supabase', () => ({
  getSupabaseAdmin: () => ({
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          single: async () =>
            table === 'global_stats'
              ? { data: totals, error: null }
              : { data: today, error: today ? null : { code: 'PGRST116' } },
        }),
      }),
      update: (values: Record<string, unknown>) => ({
        eq: async () => {
          writes.push({ table, kind: 'update', values });
          return { error: null };
        },
      }),
      insert: async (values: Record<string, unknown>) => {
        writes.push({ table, kind: 'insert', values });
        return { error: null };
      },
    }),
  }),
}));

import { GET, PATCH, POST } from '../route';

const finishedGame = () =>
  new NextRequest('http://localhost/api/stats', {
    method: 'POST',
    body: JSON.stringify({
      players: [
        { name: 'A', score: 30, words: [{ word: 'HELLO', score: 30 }] },
        { name: 'B', score: 12, words: [{ word: 'CAT', score: 12 }] },
      ],
      durationMinutes: 20,
    }),
  });

beforeEach(() => {
  writes.length = 0;
  today = null;
});

describe('/api/stats', () => {
  it('returns the totals without the top player name', async () => {
    const body = await (await GET()).json();
    expect(body.total_games_completed).toBe(4);
    expect(body.highest_game_score).toBe(500);
    expect(body).not.toHaveProperty('highest_game_winner');
  });

  it('counts a started game', async () => {
    expect((await PATCH()).status).toBe(200);
    expect(writes[0]).toMatchObject({ table: 'global_stats', values: { total_games_started: 10 } });
  });

  it('adds a finished game to the totals and starts the day', async () => {
    expect((await POST(finishedGame())).status).toBe(200);
    expect(writes).toMatchObject([
      { table: 'global_stats', kind: 'update', values: { total_games_completed: 5, total_points_scored: 142 } },
      { table: 'daily_stats', kind: 'insert', values: { games_played: 1, words_played: 2, points_scored: 42 } },
    ]);
  });

  it('adds a finished game to a day that already has some', async () => {
    today = { games_played: 2, words_played: 10, points_scored: 100 };
    await POST(finishedGame());
    expect(writes[1]).toMatchObject({
      table: 'daily_stats',
      kind: 'update',
      values: { games_played: 3, words_played: 12, points_scored: 142 },
    });
  });
});
