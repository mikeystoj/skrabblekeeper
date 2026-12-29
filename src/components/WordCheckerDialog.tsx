'use client';

import { useRef, useState } from 'react';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { checkWord, defineWord } from '@/lib/clientApi';
import type { WordDefinition } from '@/lib/definitions';
import { Dialog } from './Dialog';

type Status = 'idle' | 'checking' | 'valid' | 'invalid' | 'failed';

/** Standalone dictionary lookup, independent of the board. */
export function WordCheckerDialog({ onClose }: { onClose: () => void }) {
  const [word, setWord] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  // undefined: still looking; null: nothing to show
  const [definition, setDefinition] = useState<WordDefinition | null | undefined>(null);
  // Ignores answers for a word that has since been changed
  const lookup = useRef(0);
  const canCheck = word.length >= 2 && status !== 'checking';

  const handleCheck = async () => {
    if (!canCheck) return;
    const id = ++lookup.current;
    setStatus('checking');
    const result = await checkWord(word);
    if (id !== lookup.current) return;
    setStatus(result ? (result.isValid ? 'valid' : 'invalid') : 'failed');
    if (!result?.isValid) return;
    setDefinition(undefined);
    const found = await defineWord(word);
    if (id === lookup.current) setDefinition(found);
  };

  return (
    <Dialog label="Word Checker" onClose={onClose}>
      <form
        className="bg-paper rounded-xl shadow-xl max-w-sm w-full max-h-full overflow-y-auto"
        onSubmit={(e) => {
          e.preventDefault();
          void handleCheck();
        }}
      >
        <div className="bg-primary px-5 py-4">
          <h2 className="text-lg font-bold text-on-primary flex items-center gap-2">
            <MagnifyingGlassIcon className="w-5 h-5" />
            Word Checker
          </h2>
          <p className="text-on-primary/70 text-sm">Check if a word is valid</p>
        </div>

        <div className="p-5 space-y-3">
          <input
            data-autofocus
            type="text"
            aria-label="Word"
            value={word}
            onChange={(e) => {
              lookup.current++;
              setWord(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''));
              setStatus('idle');
            }}
            placeholder="Type a word..."
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            enterKeyHint="search"
            maxLength={15}
            className={`w-full px-4 py-3 text-xl font-bold tracking-widest text-center border-2 rounded-lg
              focus:outline-none text-primary uppercase
              ${status === 'valid' ? 'border-green-500 bg-green-50' :
                status === 'invalid' ? 'border-red-400 bg-red-50' : 'border-line bg-white focus:border-primary'}`}
          />

          <div role="status">
            {status === 'valid' && (
              <div className="p-4 bg-green-100 border border-green-300 rounded-lg text-center text-green-900">
                <p className="text-green-800 font-bold text-lg">✓ Valid Word!</p>
                <p className="text-sm">&quot;{word}&quot; is in the dictionary</p>
                {definition === undefined && <p className="mt-2 text-sm">Looking up the meaning...</p>}
                {definition && (
                  <div className="mt-3 pt-3 border-t border-green-300 text-left text-sm space-y-1.5">
                    {definition.meanings.map((m) => (
                      <p key={m.partOfSpeech}><strong>{m.partOfSpeech}</strong> {m.text}</p>
                    ))}
                    {definition.base && (
                      <p><strong>{definition.base.word}</strong> {definition.base.meaning.text}</p>
                    )}
                    <p className="text-xs">
                      <a href={definition.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">Wiktionary</a>
                      {' via FreeDictionaryAPI.com'}
                    </p>
                  </div>
                )}
              </div>
            )}
            {status === 'invalid' && (
              <div className="p-4 bg-red-100 border border-red-300 rounded-lg text-center text-red-700">
                <p className="font-bold text-lg">✗ Not Found</p>
                <p className="text-sm">&quot;{word}&quot; is not in the dictionary</p>
              </div>
            )}
            {status === 'failed' && (
              <p className="p-3 bg-amber-100 border border-amber-300 rounded-lg text-center text-amber-800 text-sm">Check failed</p>
            )}
          </div>

          <p className="text-xs text-primary/60 text-center">
            This checker is independent of the board - use it to look up any word.
          </p>
          <button
            type="submit"
            disabled={!canCheck}
            className="w-full py-2.5 px-4 bg-primary hover:bg-primary-hover text-on-primary font-bold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {status === 'checking' ? 'Checking...' : 'Check Word'}
          </button>
          <button type="button" onClick={onClose} className="w-full py-2 text-primary/60 hover:text-primary text-sm transition-colors">
            Close
          </button>
        </div>
      </form>
    </Dialog>
  );
}
