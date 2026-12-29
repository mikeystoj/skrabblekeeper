// Network client for the Skrabble Keeper API. Every function swallows network
// errors and timeouts and resolves with a documented failure shape: the game
// must stay fully playable offline.

import type { WordDefinition } from '@shared/definitions';
import type { GameSummary } from '@shared/gameSummary';

const TIMEOUT_MS = 8000;
const DEFAULT_BASE = 'https://www.skrabblekeeper.com';

function baseUrl(): string {
  return (process.env.EXPO_PUBLIC_API_BASE_URL || DEFAULT_BASE).replace(/\/+$/, '');
}

interface ApiResult {
  ok: boolean;
  status: number;
  data: Record<string, unknown>;
}

async function readJson(res: Response): Promise<Record<string, unknown>> {
  try {
    const data = await res.json();
    return data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

// The timer covers the whole exchange, including reading the body, so a stalled body
// is aborted at TIMEOUT_MS too. Rejects on network errors/timeouts (callers catch).
export async function request(path: string, init?: RequestInit): Promise<ApiResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${baseUrl()}${path}`, { ...init, signal: controller.signal });
    const data = await readJson(res);
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

export const jsonInit = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export async function checkWord(word: string): Promise<{ isValid: boolean } | null> {
  try {
    const res = await request(`/api/check-word?word=${encodeURIComponent(word)}`);
    if (!res.ok) return null;
    const data = res.data;
    return typeof data.isValid === 'boolean' ? { isValid: data.isValid } : null;
  } catch {
    return null;
  }
}

/** `definition` is null when the word has no meaning to show; the whole result is null if the lookup failed. */
export async function defineWord(word: string): Promise<{ definition: WordDefinition | null } | null> {
  try {
    const res = await request(`/api/define-word?word=${encodeURIComponent(word)}`);
    if (!res.ok) return null;
    const definition = res.data.definition as WordDefinition | null | undefined;
    if (definition === null) return { definition: null };
    return Array.isArray(definition?.meanings) && definition.meanings.length > 0 ? { definition } : null;
  } catch {
    return null;
  }
}

export async function statsGameStarted(): Promise<void> {
  try {
    await request('/api/stats', { method: 'PATCH' });
  } catch {
    // ignore
  }
}

export async function statsGameCompleted(game: unknown): Promise<void> {
  try {
    await request('/api/stats', jsonInit('POST', game));
  } catch {
    // ignore
  }
}

export async function sendGameSummary(email: string, game: GameSummary, language: string): Promise<boolean> {
  try {
    const res = await request('/api/game-summary', jsonInit('POST', { email, game, language }));
    return res.ok && res.data.success === true;
  } catch {
    return false;
  }
}

export async function validateLicense(
  key: string,
): Promise<{ valid: boolean; email: string | null; source?: string; error?: string }> {
  try {
    const res = await request('/api/validate-license', jsonInit('POST', { licenseKey: key }));
    const data = res.data;
    if (res.ok && data.valid === true) {
      return {
        valid: true,
        email: typeof data.email === 'string' ? data.email : null,
        source: typeof data.source === 'string' ? data.source : undefined,
      };
    }
    return {
      valid: false,
      email: null,
      error: typeof data.error === 'string' ? data.error : 'Invalid license key',
    };
  } catch {
    return { valid: false, email: null, error: 'Network error' };
  }
}

export async function resendLicense(
  email: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await request('/api/resend-license', jsonInit('POST', { email }));
    const data = res.data;
    if (res.ok && data.success === true) return { success: true };
    return { success: false, error: typeof data.error === 'string' ? data.error : 'Request failed' };
  } catch {
    return { success: false, error: 'Network error' };
  }
}

export async function appLicense(
  appUserId: string,
): Promise<{ licenseKey?: string; error?: string; status: number }> {
  try {
    const res = await request('/api/app-license', jsonInit('POST', { appUserId }));
    const data = res.data;
    if (res.ok && typeof data.licenseKey === 'string') {
      return { licenseKey: data.licenseKey, status: res.status };
    }
    return {
      error: typeof data.error === 'string' ? data.error : 'Request failed',
      status: res.status,
    };
  } catch {
    return { error: 'Network error', status: 0 };
  }
}
