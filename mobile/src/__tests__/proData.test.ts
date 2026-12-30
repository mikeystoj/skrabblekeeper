import { defaultSettings } from '@/context/ProContext';
import { fetchGames, fetchSettings, storeGame, storeSettings } from '@/lib/proData';

const reply = (status: number, body: unknown) => {
  const mock = jest.fn(async () => ({ ok: status < 400, status, json: async () => body }) as Response);
  globalThis.fetch = mock as unknown as typeof fetch;
  return mock;
};
const game = { durationMinutes: 5, players: [], winner: null, totalTurns: 1, settings: null, boardState: null };

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_BASE_URL = 'https://test.example';
});

it('sends the license key in a header, never in the address', async () => {
  const mock = reply(200, { success: true });
  expect(await storeSettings('SK-1', defaultSettings)).toBe(true);
  const [url, init] = mock.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe('https://test.example/api/pro/settings');
  expect(init).toMatchObject({
    method: 'PUT',
    headers: { Authorization: 'Bearer SK-1', 'Content-Type': 'application/json' },
    body: JSON.stringify({ settings: defaultSettings }),
  });
});

it('returns saved data, and tells "nothing saved" apart from a failure', async () => {
  reply(200, { settings: { theme: 'forest' } });
  expect(await fetchSettings('SK-1')).toEqual({ settings: { theme: 'forest' } });
  reply(200, { settings: null });
  expect(await fetchSettings('SK-1')).toEqual({ settings: null });
  reply(200, { games: [{ id: 'g1' }] });
  expect(await fetchGames('SK-1')).toEqual([{ id: 'g1' }]);
});

it.each([
  ['refused', () => reply(401, { error: 'Invalid license key' })],
  ['offline', () => { globalThis.fetch = jest.fn().mockRejectedValue(new Error('offline')); }],
])('never throws when %s', async (_, setUp) => {
  setUp();
  expect(await fetchSettings('SK-1')).toBeNull();
  expect(await fetchGames('SK-1')).toBeNull();
  expect(await storeSettings('SK-1', defaultSettings)).toBe(false);
  expect(await storeGame('SK-1', game)).toBe(false);
});
