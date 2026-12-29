'use client';

import { useState } from 'react';
import { BINGO_BONUS } from '@/lib/constants';
import { TILE_SETS, TILE_SET_IDS, type TileSetId } from '@/lib/tileSets';
import { calculateWord, type CalculatorLetter, type LetterBonus } from '@/lib/wordCalculator';

const BONUSES: { id: LetterBonus; label: string; color: string }[] = [
  { id: 'none', label: 'No bonus', color: 'bg-paper text-primary border-line' },
  { id: 'DL', label: 'Double Letter', color: 'bg-dl text-on-primary border-dl' },
  { id: 'TL', label: 'Triple Letter', color: 'bg-tl text-on-primary border-tl' },
  { id: 'blank', label: 'Blank tile', color: 'bg-stone-100 text-stone-700 border-dashed border-stone-500' },
];

const WORD_BONUSES = [
  { times: 1, label: 'None' },
  { times: 2, label: 'Double Word' },
  { times: 3, label: 'Triple Word' },
  { times: 4, label: 'Two Double Words' },
  { times: 9, label: 'Two Triple Words' },
];

/** Works out the score of a single word. Starts with an example so the page explains itself. */
export function WordCalculator() {
  const [edition, setEdition] = useState<TileSetId>('en');
  const [letters, setLetters] = useState<CalculatorLetter[]>(
    [...'QUIZ'].map((letter, i) => ({ letter, bonus: i === 3 ? 'TL' : 'none' }))
  );
  const [times, setTimes] = useState(1);
  const [bingoTicked, setBingoTicked] = useState(false);

  const values = TILE_SETS[edition].values;
  const bingo = bingoTicked && letters.length >= 7;
  const { points, letterTotal, total } = calculateWord(letters, values, times, bingo);
  const word = letters.map((l) => l.letter).join('');

  const allowed = (text: string, id: TileSetId) =>
    [...text.toUpperCase()].filter((l) => l in TILE_SETS[id].values).slice(0, 15);

  const changeWord = (text: string, id: TileSetId = edition) =>
    setLetters(allowed(text, id).map((letter, i) => ({
      letter,
      bonus: letters[i]?.letter === letter ? letters[i].bonus : 'none',
    })));

  const nextBonus = (index: number) =>
    setLetters(letters.map((l, i) => {
      if (i !== index) return l;
      const at = BONUSES.findIndex((b) => b.id === l.bonus);
      return { ...l, bonus: BONUSES[(at + 1) % BONUSES.length].id };
    }));

  const field = 'mt-1 w-full min-h-12 rounded-lg border-2 border-line bg-white px-3 text-primary focus:border-primary focus:outline-none';

  return (
    <div className="rounded-xl bg-paper p-4 sm:p-5 shadow-md space-y-4 text-primary">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="text-sm font-medium">
          Your word
          <input
            type="text"
            value={word}
            onChange={(e) => changeWord(e.target.value)}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={15}
            className={`${field} text-xl font-bold uppercase tracking-widest`}
          />
        </label>
        <label className="text-sm font-medium">
          Edition
          <select
            value={edition}
            onChange={(e) => {
              const id = e.target.value as TileSetId;
              setEdition(id);
              changeWord(word, id);
            }}
            className={field}
          >
            {TILE_SET_IDS.map((id) => <option key={id} value={id}>{TILE_SETS[id].name}</option>)}
          </select>
        </label>
      </div>

      <div>
        <h3 className="text-sm font-medium">Tap a letter to change its bonus</h3>
        <div className="mt-2 flex min-h-16 flex-wrap gap-1.5">
          {letters.map((l, i) => {
            const bonus = BONUSES.find((b) => b.id === l.bonus) ?? BONUSES[0];
            return (
              <button
                key={i}
                type="button"
                onClick={() => nextBonus(i)}
                aria-label={`${l.letter}: ${bonus.label}, ${points[i]} points`}
                className={`flex h-16 w-12 flex-col items-center justify-center rounded-lg border-2 ${bonus.color}`}
              >
                <span className="text-xl font-bold leading-tight">{l.letter}</span>
                <span className="text-xs">{l.bonus === 'DL' || l.bonus === 'TL' ? `${l.bonus} ` : ''}{points[i]}</span>
              </button>
            );
          })}
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {BONUSES.slice(1).map((b) => (
            <li key={b.id} className="flex items-center gap-1.5">
              <span className={`h-3.5 w-3.5 rounded-sm border ${b.color}`} aria-hidden /> {b.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
        <label className="text-sm font-medium">
          Word bonus
          <select value={times} onChange={(e) => setTimes(Number(e.target.value))} className={field}>
            {WORD_BONUSES.map((b) => (
              <option key={b.times} value={b.times}>{b.label}{b.times > 1 ? ` (×${b.times})` : ''}</option>
            ))}
          </select>
        </label>
        <label className={`flex min-h-12 items-center gap-2 text-sm font-medium ${letters.length < 7 ? 'opacity-50' : ''}`}>
          <input
            type="checkbox"
            checked={bingo}
            disabled={letters.length < 7}
            onChange={(e) => setBingoTicked(e.target.checked)}
            className="h-5 w-5 accent-primary"
          />
          Used all 7 tiles (+{BINGO_BONUS})
        </label>
      </div>

      <div role="status" className="rounded-lg bg-primary px-4 py-3 text-on-primary flex items-center justify-between gap-4">
        <span className="text-sm opacity-80">
          {letters.length ? points.join(' + ') : 'Type a word'}
          {letters.length > 1 && ` = ${letterTotal}`}
          {times > 1 && `, × ${times}`}
          {bingo && `, + ${BINGO_BONUS}`}
        </span>
        <span className="whitespace-nowrap text-2xl font-bold">{total} {total === 1 ? 'point' : 'points'}</span>
      </div>
    </div>
  );
}
