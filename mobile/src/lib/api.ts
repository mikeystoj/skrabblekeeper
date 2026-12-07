// Network client for the Skrabble Keeper API. Every function swallows network
// errors and timeouts and resolves with a documented failure shape: the game
// must stay fully playable offline.

const TIMEOUT_MS = 8000;
const DEFAULT_BASE = 'https://www.skrabblekeeper.com';

function baseUrl(): string {
  return (process.env.EXPO_PUBLIC_API_BASE_URL || DEFAULT_BASE).replace(/\/+$/, '');
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(`${baseUrl()}${path}`, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

const jsonInit = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

async function readJson(res: Response): Promise<Record<string, unknown>> {
  try {
    const data = await res.json();
    return data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export async function checkWord(word: string): Promise<{ isValid: boolean } | null> {
  try {
    const res = await request(`/api/check-word?word=${encodeURIComponent(word)}`);
    if (!res.ok) return null;
    const data = await readJson(res);
    return typeof data.isValid === 'boolean' ? { isValid: data.isValid } : null;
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

export async function validateLicense(
  key: string,
): Promise<{ valid: boolean; email: string | null; source?: string; error?: string }> {
  try {
    const res = await request('/api/validate-license', jsonInit('POST', { licenseKey: key }));
    const data = await readJson(res);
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
    const data = await readJson(res);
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
    const data = await readJson(res);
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
