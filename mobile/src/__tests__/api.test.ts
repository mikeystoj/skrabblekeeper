import {
  appLicense,
  checkWord,
  defineWord,
  resendLicense,
  statsGameCompleted,
  statsGameStarted,
  validateLicense,
} from '@/lib/api';

const BASE = 'https://test.example';
const game = {
  durationMinutes: 5,
  players: [],
  winner: null,
  totalTurns: 1,
  settings: null,
  boardState: null,
};

const ok = (body: unknown, status = 200) =>
  Promise.resolve({ ok: status < 400, status, json: async () => body } as Response);

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_BASE_URL = BASE;
});
afterEach(() => jest.restoreAllMocks());

describe('api client when offline', () => {
  beforeEach(() => {
    globalThis.fetch = jest.fn().mockRejectedValue(new Error('offline'));
  });

  it('never throws and returns failure shapes', async () => {
    expect(await checkWord('CAT')).toBeNull();
    expect(await defineWord('CAT')).toBeNull();
    await expect(statsGameStarted()).resolves.toBeUndefined();
    await expect(statsGameCompleted(game)).resolves.toBeUndefined();
    expect(await validateLicense('SK-1')).toMatchObject({ valid: false, email: null });
    expect(await resendLicense('a@b.c')).toMatchObject({ success: false });
    const r = await appLicense('id');
    expect(r.status).toBe(0);
    expect(typeof r.error).toBe('string');
  });
});

describe('api client online', () => {
  it('calls the expected URLs', async () => {
    const f = jest.fn().mockImplementation(() => ok({ isValid: true }));
    globalThis.fetch = f;
    expect(await checkWord('CAT')).toEqual({ isValid: true });
    expect(f.mock.calls[0][0]).toBe(`${BASE}/api/check-word?word=CAT`);

    await statsGameStarted();
    expect(f.mock.calls[1][0]).toBe(`${BASE}/api/stats`);
    expect(f.mock.calls[1][1].method).toBe('PATCH');

    await statsGameCompleted(game);
    expect(f.mock.calls[2][0]).toBe(`${BASE}/api/stats`);
    expect(f.mock.calls[2][1].method).toBe('POST');
    expect(JSON.parse(f.mock.calls[2][1].body)).toEqual(game);
  });

  it('parses license responses', async () => {
    globalThis.fetch = jest
      .fn()
      .mockImplementationOnce(() => ok({ valid: true, email: null, source: 'app_store' }))
      .mockImplementationOnce(() => ok({ error: 'none' }, 404))
      .mockImplementationOnce(() => ok({ licenseKey: 'SK-9' }))
      .mockImplementationOnce(() => ok({ error: 'no entitlement' }, 403));
    expect(await validateLicense('SK-1')).toEqual({ valid: true, email: null, source: 'app_store' });
    expect(await resendLicense('a@b.c')).toEqual({ success: false, error: 'none' });
    expect(await appLicense('id')).toEqual({ licenseKey: 'SK-9', status: 200 });
    expect(await appLicense('id')).toEqual({ error: 'no entitlement', status: 403 });
  });

  it('tells "no meaning" apart from a failed or malformed lookup', async () => {
    const definition = { meanings: [{ partOfSpeech: 'noun', text: 'A pet.' }], base: null, sourceUrl: 'x' };
    globalThis.fetch = jest
      .fn()
      .mockImplementationOnce(() => ok({ definition }))
      .mockImplementationOnce(() => ok({ definition: null }))
      .mockImplementationOnce(() => ok({}))
      .mockImplementationOnce(() => ok({}, 502));
    expect(await defineWord('CAT')).toEqual({ definition });
    expect(await defineWord('CAT')).toEqual({ definition: null });
    expect(await defineWord('CAT')).toBeNull();
    expect(await defineWord('CAT')).toBeNull();
  });

  it('returns null for checkWord on a non-ok response', async () => {
    globalThis.fetch = jest.fn().mockImplementation(() => ok({}, 500));
    expect(await checkWord('CAT')).toBeNull();
  });
});
