import type { WordDefinition } from './definitions';
import type { GameSummary } from './gameSummary';

// Calls the browser makes to our own API. Each returns null or false when the request fails.

export async function checkWord(word: string): Promise<{ isValid: boolean } | null> {
  try {
    const response = await fetch(`/api/check-word?word=${encodeURIComponent(word)}`);
    const data = await response.json();
    return response.ok && typeof data.isValid === 'boolean' ? { isValid: data.isValid } : null;
  } catch {
    return null;
  }
}

/** null when the word has no meaning to show, or the lookup failed. */
export async function defineWord(word: string): Promise<WordDefinition | null> {
  try {
    const response = await fetch(`/api/define-word?word=${encodeURIComponent(word)}`);
    const data = await response.json();
    return response.ok && data.definition?.meanings?.length ? data.definition : null;
  } catch {
    return null;
  }
}

export async function sendGameSummary(email: string, game: GameSummary, language: string): Promise<boolean> {
  try {
    const response = await fetch('/api/game-summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, game, language }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
