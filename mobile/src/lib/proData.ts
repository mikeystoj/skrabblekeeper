import type { GameHistoryEntry, ProSettings } from '@/context/ProContext';
import { jsonInit, request } from '@/lib/api';

// Pro settings and game history, kept on our server under the license key.
// Each returns null or false when the request fails.

const withKey = (key: string, init: RequestInit = {}): RequestInit => ({
  ...init,
  headers: { ...init.headers, Authorization: `Bearer ${key}` },
});

/** `settings` is null when nothing has been saved yet. */
export async function fetchSettings(key: string): Promise<{ settings: Partial<ProSettings> | null } | null> {
  try {
    const { ok, data } = await request('/api/pro/settings', withKey(key));
    return ok ? { settings: (data.settings as Partial<ProSettings> | null | undefined) ?? null } : null;
  } catch {
    return null;
  }
}

export async function storeSettings(key: string, settings: ProSettings): Promise<boolean> {
  try {
    return (await request('/api/pro/settings', withKey(key, jsonInit('PUT', { settings })))).ok;
  } catch {
    return false;
  }
}

export async function fetchGames(key: string): Promise<GameHistoryEntry[] | null> {
  try {
    const { ok, data } = await request('/api/pro/games', withKey(key));
    return ok && Array.isArray(data.games) ? (data.games as GameHistoryEntry[]) : null;
  } catch {
    return null;
  }
}

export async function storeGame(key: string, game: Omit<GameHistoryEntry, 'id' | 'playedAt'>): Promise<boolean> {
  try {
    return (await request('/api/pro/games', withKey(key, jsonInit('POST', game)))).ok;
  } catch {
    return false;
  }
}
