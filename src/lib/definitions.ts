// Word meanings from freedictionaryapi.com (Wiktionary content, CC BY-SA 4.0).
// Both must be credited wherever a meaning is shown.

const API = 'https://freedictionaryapi.com/api/v1/entries/en';
const TIMEOUT_MS = 4000;
const MAX_MEANINGS = 2;

export interface Meaning {
  partOfSpeech: string;
  text: string;
}

export interface WordDefinition {
  meanings: Meaning[];
  /** Set when the word is a form of another one, e.g. CATS -> cat. */
  base: { word: string; meaning: Meaning } | null;
  sourceUrl: string;
}

// Not playable words, so their meanings would only confuse
const SKIP_PARTS = /symbol|letter|character|proper|^name$|abbreviation|prefix|suffix|phrase/i;
const SKIP_TAGS = new Set(['abbreviation', 'initialism', 'acronym', 'misspelling']);
const DATED_TAGS = new Set(['archaic', 'obsolete', 'dated', 'historical', 'rare', 'nonstandard']);
// Group titles such as "Terms relating to animals." or "Of a person or an animal:"
const HEADING = /\b(terms|senses) relating to\b|:\s*$/i;
const LETTER = /\bletter\b.*\b(alphabets?|script)\b|\bscript letter\b/i;
// The app is rated for all ages
const CRUDE = /\b(vulgar|offensive|derogatory|slur|ethnic slur|pejorative)\b/i;
const GRAMMAR = /^(countable|uncountable|transitive|intransitive|ambitransitive|not comparable|comparable)$/i;
const FORM_OF =
  /\b(?:form|spelling|plural|singular|past|participle|gerund|indicative|imperative|comparative|superlative|degree) of ([a-z-]+)(?=$|[\s]*[.,:;(]| and )/i;

/** "(countable, slang) Pizza." -> "(slang) Pizza." */
function tidy(text: string): string {
  return text
    .trim()
    .replace(/^\(([^)]*)\)\s*/, (_, labels: string) => {
      const kept = labels.split(/,\s*/).filter((l) => !GRAMMAR.test(l));
      return kept.length ? `(${kept.join(', ')}) ` : '';
    });
}

interface Sense {
  definition?: unknown;
  tags?: unknown;
  subsenses?: unknown;
}

/** Every sense followed by the ones nested under it. */
function flatten(senses: Sense[]): Sense[] {
  return senses.flatMap((s) => [s, ...(Array.isArray(s?.subsenses) ? flatten(s.subsenses) : [])]);
}

/** The first suitable sense for each part of speech, preferring ones still in use. */
export function pickMeanings(data: unknown): Meaning[] {
  const entries = (data as { entries?: unknown } | null)?.entries;
  if (!Array.isArray(entries)) return [];
  const found: (Meaning & { dated: boolean })[] = [];
  for (const entry of entries) {
    const partOfSpeech = entry?.partOfSpeech;
    if (typeof partOfSpeech !== 'string' || SKIP_PARTS.test(partOfSpeech) || !Array.isArray(entry.senses)) continue;
    for (const sense of flatten(entry.senses)) {
      if (typeof sense?.definition !== 'string') continue;
      const tags = Array.isArray(sense.tags) ? sense.tags.map(String) : [];
      const all = `${tags.join(' ')} ${sense.definition}`;
      if (tags.some((t) => SKIP_TAGS.has(t)) || CRUDE.test(all)) continue;
      if (HEADING.test(sense.definition) || LETTER.test(sense.definition)) continue;
      const text = tidy(sense.definition);
      if (!text) continue;
      const dated = tags.some((t) => DATED_TAGS.has(t));
      const current = found.find((m) => m.partOfSpeech === partOfSpeech);
      if (!current) found.push({ partOfSpeech, text, dated });
      else if (current.dated && !dated) Object.assign(current, { text, dated });
    }
  }
  return [...found.filter((m) => !m.dated), ...found.filter((m) => m.dated)].map(({ partOfSpeech, text }) => ({
    partOfSpeech,
    text,
  }));
}

/** The word this meaning points to, if it only says "plural of cat" and the like. */
export function getBaseWord(text: string): string | null {
  return FORM_OF.exec(text)?.[1].toLowerCase() ?? null;
}

async function fetchMeanings(word: string): Promise<Meaning[]> {
  const res = await fetch(`${API}/${encodeURIComponent(word)}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    next: { revalidate: 60 * 60 * 24 * 30 },
  } as RequestInit);
  if (!res.ok) throw new Error(`Dictionary responded ${res.status}`);
  return pickMeanings(await res.json());
}

/** Null when there is no suitable meaning. Throws if the dictionary can't be reached. */
export async function lookUpDefinition(input: string): Promise<WordDefinition | null> {
  const word = input.toLowerCase();
  const all = await fetchMeanings(word);
  if (all.length === 0) return null;
  const sourceUrl = `https://en.wiktionary.org/wiki/${encodeURIComponent(word)}`;

  const baseWord = getBaseWord(all[0].text);
  if (baseWord && baseWord !== word) {
    // The base meaning is a bonus: never lose the main one over it
    const baseMeanings = await fetchMeanings(baseWord).catch(() => []);
    const meaning = baseMeanings.find((m) => m.partOfSpeech === all[0].partOfSpeech) ?? baseMeanings[0];
    if (meaning) return { meanings: [all[0]], base: { word: baseWord, meaning }, sourceUrl };
  }
  return { meanings: all.slice(0, MAX_MEANINGS), base: null, sourceUrl };
}
