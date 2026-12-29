'use client';

import { useMemo, useState } from 'react';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLetterValues } from '@/hooks/useLetterValues';
import { BOARD_SIZE } from '@/lib/constants';
import { filterWordInput } from '@/lib/placement';
import { getDependentWord, getWordPlacement, planWordEdit, type WordEditError } from '@/lib/wordEdits';
import { Dialog } from './Dialog';

/** Fix the spelling or score of any word already played, or delete it. */
export function EditWordDialog({ wordId, onClose }: { wordId: string; onClose: () => void }) {
  const { state, dispatch } = useGame();
  const { t } = useLanguage();
  const { getValue, baseLetters, extraLetters } = useLetterValues();

  const placement = useMemo(() => getWordPlacement(state, wordId), [state, wordId]);
  const original = placement?.text ?? '';
  const [text, setText] = useState(original);
  // null: use the calculated score. The saved score may have been set by hand, so start with that.
  const [typedScore, setTypedScore] = useState<string | null>(placement ? String(placement.played.score) : null);
  const [confirming, setConfirming] = useState(false);

  const plan = useMemo(() => planWordEdit(state, wordId, text, getValue), [state, wordId, text, getValue]);
  if (!placement || !plan) return null;

  const { played, playerId } = placement;
  // The saved word always stands, whatever the rules say, so its score can still be corrected
  const changed = text !== original;
  const error = changed && 'error' in plan ? plan.error : null;
  const calculated = !changed ? played.score : 'error' in plan ? null : plan.score;
  const scoreText = typedScore ?? (calculated === null ? '' : String(calculated));
  const score = /^\d{1,4}$/.test(scoreText) ? Number(scoreText) : null;
  const canSave = !error && score !== null && (changed || score !== played.score);
  const dependent = confirming ? getDependentWord(state, wordId) : null;

  const describe = (e: WordEditError) => {
    if (e.type === 'shared') return t.app.editShared.replace('{letter}', e.letter).replace('{word}', e.word);
    if (e.type === 'edge') return t.app.editEdge;
    return t.app.editDisconnected;
  };

  const save = () => {
    if (!canSave || score === null) return;
    const next = changed && !('error' in plan) ? plan : played;
    dispatch({
      type: 'EDIT_WORD',
      wordId,
      word: next.word,
      score,
      // The breakdown only makes sense while it adds up to the score
      breakdown: score === next.score ? next.breakdown : undefined,
      tiles: next.tiles.map(({ letter, row, col }) => ({ letter, row, col })),
    });
    onClose();
  };

  const remove = () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    if (dependent) return;
    dispatch({ type: 'DELETE_WORD', wordId });
    onClose();
  };

  const input = 'min-h-12 rounded-lg border-2 bg-white px-3 text-lg font-bold text-primary focus:outline-none focus:border-primary';

  return (
    <Dialog label={t.app.editWord} onClose={onClose}>
      <form
        className="bg-paper rounded-xl shadow-xl max-w-sm w-full max-h-full overflow-y-auto"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="bg-primary px-5 py-4">
          <h2 className="text-lg font-bold text-on-primary">{t.app.editWord}</h2>
          <p className="truncate text-sm text-on-primary/70">{state.players.find((p) => p.id === playerId)?.name}</p>
        </div>
        <div className="p-5 pb-3 space-y-3">
          <div className="flex items-end gap-2.5">
            <input
              data-autofocus
              type="text"
              aria-label={t.app.editWord}
              value={text}
              onChange={(e) => {
                setText(filterWordInput(e.target.value, text, [...baseLetters, ...extraLetters], BOARD_SIZE));
                setTypedScore(null);
                setConfirming(false);
              }}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={BOARD_SIZE}
              className={`${input} min-w-0 flex-1 uppercase tracking-widest ${error ? 'border-red-400' : 'border-line'}`}
            />
            <label className="w-20 text-xs font-medium text-primary/70">
              {t.app.wordScore}
              <input
                type="text"
                inputMode="numeric"
                value={scoreText}
                onChange={(e) => setTypedScore(e.target.value.replace(/\D/g, ''))}
                onFocus={(e) => e.target.select()}
                maxLength={4}
                className={`${input} mt-1 w-full border-line text-center`}
              />
            </label>
          </div>
          {error && <p role="alert" className="text-sm text-red-700">{describe(error)}</p>}
          {dependent && <p role="alert" className="text-sm text-red-700">{t.app.deleteBlocked.replaceAll('{word}', dependent)}</p>}
          <button
            type="submit"
            disabled={!canSave}
            className="w-full py-2.5 px-4 bg-primary hover:bg-primary-hover text-on-primary font-bold rounded-lg transition-colors disabled:opacity-40"
          >
            {t.common.save}
          </button>
          <div className="flex justify-between text-sm font-medium">
            <button type="button" onClick={remove} className="min-h-11 px-1 text-red-700 hover:underline">
              {confirming && !dependent ? t.app.deleteConfirm : t.common.delete}
            </button>
            <button type="button" onClick={onClose} className="min-h-11 px-1 text-primary/60 hover:text-primary">
              {t.common.cancel}
            </button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
