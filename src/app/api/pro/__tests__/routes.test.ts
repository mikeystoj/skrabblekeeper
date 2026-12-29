import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

type Row = Record<string, unknown>;
const db: Record<string, Row[]> = {};
let failing = '';

// Just enough of the Supabase client to run the routes against tables held in memory
function from(table: string) {
  let rows = [...db[table]];
  const result = () => (failing === table ? { data: null, error: { message: 'down' } } : { data: rows, error: null });
  const query = {
    select: () => query,
    eq: (column: string, value: unknown) => {
      rows = rows.filter((row) => row[column] === value);
      return query;
    },
    order: () => query,
    limit: async () => result(),
    maybeSingle: async () => {
      const { data, error } = result();
      return { data: data?.[0] ?? null, error };
    },
    insert: async (row: Row) => {
      db[table].push(row);
      return { error: result().error };
    },
    upsert: async (row: Row) => {
      db[table] = [...db[table].filter((r) => r.license_key !== row.license_key), row];
      return { error: result().error };
    },
  };
  return query;
}
vi.mock('@/lib/supabase', () => ({ getSupabaseAdmin: () => ({ from }) }));

import * as games from '../games/route';
import * as settings from '../settings/route';

const request = (method: string, key: string | null, body?: unknown) =>
  new NextRequest('http://localhost/api/pro', {
    method,
    headers: key ? { Authorization: `Bearer ${key}` } : {},
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });

const game = { players: [{ name: 'Ann', score: 12, words: [] }], winner: 'Ann', totalTurns: 3, durationMinutes: 4.6 };

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  failing = '';
  db.licenses = [{ license_key: 'SK-ANN' }, { license_key: 'SK-BOB' }];
  db.user_settings = [
    { license_key: 'SK-ANN', settings: { theme: 'forest' } },
    { license_key: 'SK-BOB', settings: { theme: 'berry' } },
  ];
  db.games = [{ license_key: 'SK-BOB', id: 'bobs-game' }];
});

describe('Pro data routes', () => {
  it.each([
    ['no key', null],
    ['an unknown key', 'SK-NOPE'],
  ])('refuses every request with %s and changes nothing', async (_, key) => {
    const before = JSON.stringify(db);
    const responses = await Promise.all([
      settings.GET(request('GET', key)),
      settings.PUT(request('PUT', key, { settings: {} })),
      games.GET(request('GET', key)),
      games.POST(request('POST', key, game)),
    ]);
    expect(responses.map((r) => r.status)).toEqual([401, 401, 401, 401]);
    expect(JSON.stringify(db)).toBe(before);
  });

  it("returns only the caller's own data", async () => {
    const own = await settings.GET(request('GET', 'sk-ann'));
    expect(await own.json()).toEqual({ settings: { theme: 'forest' } });
    expect(own.headers.get('cache-control')).toBe('private, no-store');
    expect(await (await games.GET(request('GET', 'SK-ANN'))).json()).toEqual({ games: [] });
    expect(await (await games.GET(request('GET', 'SK-BOB'))).json()).toMatchObject({ games: [{ id: 'bobs-game' }] });
  });

  it('returns null when no settings are saved', async () => {
    db.user_settings = [];
    expect(await (await settings.GET(request('GET', 'SK-ANN'))).json()).toEqual({ settings: null });
  });

  it("saves under the caller's key, whatever the body says", async () => {
    await settings.PUT(request('PUT', 'SK-ANN', { license_key: 'SK-BOB', settings: { theme: 'slate' } }));
    await games.POST(request('POST', 'SK-ANN', { ...game, license_key: 'SK-BOB' }));
    expect(db.user_settings.find((r) => r.license_key === 'SK-ANN')?.settings).toEqual({ theme: 'slate' });
    expect(db.user_settings.find((r) => r.license_key === 'SK-BOB')?.settings).toEqual({ theme: 'berry' });
    expect(db.games[1]).toMatchObject({ license_key: 'SK-ANN', duration_minutes: 5, total_turns: 3, winner: 'Ann' });
  });

  it('rejects bodies that are not a game or settings', async () => {
    for (const body of ['nonsense', '[]', {}, { players: [] }, 'x'.repeat(200_001)]) {
      expect((await games.POST(request('POST', 'SK-ANN', body))).status).toBe(400);
      expect((await settings.PUT(request('PUT', 'SK-ANN', body))).status).toBe(400);
    }
  });

  it('reports a database failure as an error, not as a bad key', async () => {
    failing = 'licenses';
    expect((await settings.GET(request('GET', 'SK-ANN'))).status).toBe(500);
    failing = 'games';
    expect((await games.GET(request('GET', 'SK-ANN'))).status).toBe(500);
  });
});
