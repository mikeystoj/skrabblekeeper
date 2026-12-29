import { existsSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildGameSummary, isEmail, parseGameSummary, type GameSummary } from '@/lib/gameSummary';
import { gameReducer, initialState } from '@/lib/gameReducer';
import { renderGameSummaryEmail } from '@/lib/gameSummaryEmail';
import { getTranslations } from '@/lib/i18n';
import { createRateLimit } from '@/lib/rateLimit';

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock('resend', () => ({ Resend: class { emails = { send }; } }));

import { POST } from '../route';

let state = initialState;
for (const name of ['Ann', 'Bob']) state = gameReducer(state, { type: 'ADD_PLAYER', name });
state = gameReducer(state, { type: 'START_GAME', tileSet: 'en' });
state = gameReducer(state, { type: 'PLACE_WORD', startRow: 7, startCol: 7, word: 'CaT', direction: 'horizontal' });
state = gameReducer(state, { type: 'SUBMIT_WORD', word: 'CAT', score: 8 });
const game = buildGameSummary(state, 42);

let n = 0;
const post = (body: unknown, ip = `10.0.0.${n++}`) =>
  POST(
    new Request('https://x.test/api/game-summary', {
      method: 'POST',
      headers: { 'x-forwarded-for': ip },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );

beforeEach(() => {
  vi.stubEnv('RESEND_API_KEY', 're_test');
  send.mockReset().mockResolvedValue({ data: { id: '1' }, error: null });
});

describe('POST /api/game-summary', () => {
  it('emails the scores, board and words to the address given', async () => {
    const res = await post({ email: ' ann@example.com ', game, language: 'en' });
    expect(res.status).toBe(200);
    const mail = send.mock.calls[0][0];
    expect(mail.to).toBe('ann@example.com');
    expect(mail.subject).toBe('Your game summary');
    expect(mail.text).toContain('Ann: 8');
    expect(mail.text).toContain('. . . . . . . C a T');
    expect(mail.text).toContain('1. CAT (Ann) 8');
    expect(mail.html).toContain('C<sub style="font-size:7px">3</sub>');
    expect(mail.html).toContain('src="https://www.skrabblekeeper.com/email-logo.png"');
    expect(existsSync('public/email-logo.png')).toBe(true);
    expect(mail.html).toContain('>A</td>'); // a blank shows no points
  });

  it('uses the chosen language, or English if unknown', async () => {
    await post({ email: 'de@example.com', game, language: 'de' });
    await post({ email: 'xx@example.com', game, language: 'xx' });
    expect(send.mock.calls.map((c) => c[0].subject)).toEqual(['Deine Spielübersicht', 'Your game summary']);
  });

  it('rejects bad input without sending anything', async () => {
    const bad = [
      'not json', 'null', {}, { email: 'a@example.com' }, { email: 'nope', game }, { email: ['a@example.com', 'b@example.com'], game },
      { email: 'a@example.com', game: { ...game, board: ['x'] } },
      { email: 'a@example.com', game: { ...game, turns: [{ player: 9, word: 'CAT', score: 1 }] } },
      { email: 'a@example.com', game: { ...game, players: [{ name: 'Ann', score: '<b>' }] } },
    ];
    for (const body of bad) expect((await post(body)).status).toBe(400);
    expect((await post('x'.repeat(30_001))).status).toBe(413);
    expect(send).not.toHaveBeenCalled();
  });

  it('limits emails per sender and per recipient', async () => {
    const statuses = [];
    for (let i = 0; i < 11; i++) statuses.push((await post({ email: `s${i}@example.com`, game }, '9.9.9.9')).status);
    expect(statuses).toEqual([...Array(10).fill(200), 429]);
    const same = [];
    for (let i = 0; i < 6; i++) same.push((await post({ email: 'One@example.com', game })).status);
    expect(same).toEqual([...Array(5).fill(200), 429]);
  });

  it('reports a failed send without logging the address', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    send.mockResolvedValue({ data: null, error: { name: 'invalid', message: 'bad secret@example.com' } });
    expect((await post({ email: 'secret@example.com', game })).status).toBe(502);
    expect(JSON.stringify(log.mock.calls)).not.toContain('secret@');
    log.mockRestore();
  });
});

describe('game summary', () => {
  it('survives being sent and checked', () => expect(parseGameSummary(JSON.parse(JSON.stringify(game)))).toEqual(game));

  it('strips links and markup from names and words', () => {
    const parsed = parseGameSummary({
      ...game,
      players: [{ name: '<a>evil.com', score: 1 }, { name: 'http://x.co', score: 0 }],
      turns: [{ player: 0, word: 'www.bad.com', score: 1 }],
    })!;
    const { html, text } = renderGameSummaryEmail(parsed, getTranslations('en'));
    for (const out of [html, text]) expect(out).not.toMatch(/evil\.com|x\.co\b|bad\.com|<a>/);
    expect(parseGameSummary({ ...game, players: [{ name: 'Zoë 🎲', score: 1 }], turns: [] })!.players[0].name).toBe('Zoë 🎲');
  });

  it('stays under the size where Gmail cuts emails off, even for a full board', () => {
    const big: GameSummary = {
      ...game,
      board: Array(15).fill('ABCDEFGHIJKLMNO'),
      turns: Array(150).fill({ player: 0, word: 'QUIZZICALLY', score: 100 }),
    };
    expect(renderGameSummaryEmail(big, getTranslations('de')).html.length).toBeLessThan(100_000);
  });

  it.each([['a@b.co', true], ['a.b+c@mail.example.com', true], ['a@b', false], ['a b@c.com', false], ['a@b.com,c@d.com', false], ['x <a@b.com>', false]])(
    'isEmail(%s) is %s',
    (value, ok) => expect(isEmail(value)).toBe(ok),
  );

  it('lets requests through again once the window has passed', () => {
    const allow = createRateLimit(1, 1000);
    expect([allow('a', 0), allow('a', 500), allow('b', 500), allow('a', 1500)]).toEqual([true, false, true, true]);
  });
});
