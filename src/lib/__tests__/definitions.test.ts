import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/define-word/route';
import { getBaseWord, lookUpDefinition, pickMeanings } from '../definitions';

type Sense = { definition: string; tags?: string[]; subsenses?: Sense[] };
const entry = (partOfSpeech: string, ...senses: Sense[]) => ({ partOfSpeech, senses });
const data = (...entries: unknown[]) => ({ entries });

function mockDictionary(words: Record<string, unknown>) {
  const f = vi.fn(async (url: string) => {
    const body = words[url.split('/').pop()!];
    return body ? Response.json(body) : new Response('{}', { status: 500 });
  });
  vi.stubGlobal('fetch', f);
  return f;
}

afterEach(() => vi.unstubAllGlobals());

describe('pickMeanings', () => {
  it('skips headings but keeps the meanings under them', () => {
    const cat = entry('noun', {
      definition: 'Terms relating to animals.',
      subsenses: [{ definition: '(countable) A mammal of the family Felidae.', subsenses: [{ definition: 'Its flesh.' }] }],
    });
    expect(pickMeanings(data(cat))).toEqual([{ partOfSpeech: 'noun', text: 'A mammal of the family Felidae.' }]);
    const good = entry('adjective', { definition: 'Of a person:', subsenses: [{ definition: 'Ethical.' }] });
    expect(pickMeanings(data(good))[0].text).toBe('Ethical.');
  });

  it('leaves out crude meanings, initialisms, symbols and letters', () => {
    expect(
      pickMeanings(
        data(
          entry('noun', { definition: 'Rude.', tags: ['vulgar'] }, { definition: '(offensive) Rude.' }),
          entry('adjective', { definition: 'Initialism of a b.', tags: ['initialism'] }),
          entry('symbol', { definition: 'A symbol.' }),
          entry('verb', { definition: 'The name of the Latin script letter L.' }),
        ),
      ),
    ).toEqual([]);
  });

  it('prefers a current meaning over an archaic one, and keeps useful labels', () => {
    const quiz = entry('verb', { definition: '(archaic) To hoax.', tags: ['archaic'] }, { definition: '(transitive, slang) To question.' });
    expect(pickMeanings(data(quiz))[0].text).toBe('(slang) To question.');
  });

  it('copes with unexpected data', () => {
    for (const bad of [null, {}, { entries: 'x' }, { entries: [null, { partOfSpeech: 'noun', senses: [null, {}] }] }]) {
      expect(pickMeanings(bad)).toEqual([]);
    }
  });
});

describe('getBaseWord', () => {
  it.each([
    ['plural of cat', 'cat'],
    ['simple past and past participle of quiz', 'quiz'],
    ['Alternative form of chi.', 'chi'],
    ['comparative degree of good and well', 'good'],
    ['A form of lava flow with rough rock', null],
    ['A former unit of currency', null],
  ])('%s -> %s', (text, base) => expect(getBaseWord(text)).toBe(base));
});

describe('lookUpDefinition', () => {
  const cats = data(entry('noun', { definition: 'plural of cat' }), entry('verb', { definition: 'form of cat' }));

  it('adds the meaning of the base word', async () => {
    mockDictionary({ cats, cat: data(entry('noun', { definition: 'A pet.' })) });
    expect(await lookUpDefinition('CATS')).toEqual({
      meanings: [{ partOfSpeech: 'noun', text: 'plural of cat' }],
      base: { word: 'cat', meaning: { partOfSpeech: 'noun', text: 'A pet.' } },
      sourceUrl: 'https://en.wiktionary.org/wiki/cats',
    });
  });

  it('still answers when the base word lookup fails', async () => {
    mockDictionary({ cats });
    expect((await lookUpDefinition('CATS'))?.meanings[0].text).toBe('plural of cat');
  });
});

describe('GET /api/define-word', () => {
  const get = (word: string) => GET(new Request(`https://x.test/api/define-word?word=${encodeURIComponent(word)}`));

  it('rejects anything that is not a plain word, without calling the dictionary', async () => {
    const f = mockDictionary({});
    for (const w of ['', 'a', '../x', 'abcdefghijklmnop', 'é1']) expect((await get(w)).status).toBe(400);
    expect(f).not.toHaveBeenCalled();
  });

  it('returns null when there is no meaning and 502 when the dictionary is down', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mockDictionary({ zzz: data() });
    expect(await (await get('ZZZ')).json()).toEqual({ definition: null });
    expect((await get('DOWN')).status).toBe(502);
  });
});
