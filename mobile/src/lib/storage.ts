import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { SUPPORTED_LANGUAGES, type Language } from '@shared/i18n';
import type { GameState } from '@shared/types';

const GAME_KEY = 'skrabble-keeper-game';
const LANGUAGE_KEY = 'skrabble-language';
const LICENSE_KEY = 'skrabble_pro_license';
const EMAIL_KEY = 'skrabble_pro_email';
const SOURCE_KEY = 'skrabble_pro_source';
const ORIGIN_KEY = 'skrabble_pro_origin';
const PRO_SETTINGS_KEY = 'skrabble-pro-settings';

export type LicenseSource = 'stripe' | 'app_store' | 'play_store';

// How the key reached this device: typed in by hand, or fetched after a store purchase/restore.
// Separate from `source` (where it was bought): a store key can be typed in on another device.
export type LicenseOrigin = 'manual' | 'store';

export function normalizeLicenseOrigin(value: unknown): LicenseOrigin {
  return value === 'store' ? 'store' : 'manual';
}

export function normalizeLicenseSource(value: unknown): LicenseSource {
  return value === 'app_store' || value === 'play_store' ? value : 'stripe';
}

export async function loadGameState(): Promise<GameState | null> {
  try {
    const raw = await AsyncStorage.getItem(GAME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      Array.isArray(parsed.players) &&
      Array.isArray(parsed.board) &&
      parsed.board.length === 15
    ) {
      return parsed as GameState;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveGameState(s: GameState): Promise<void> {
  try {
    await AsyncStorage.setItem(GAME_KEY, JSON.stringify(s));
  } catch (error) {
    console.warn('Failed to save game state:', error);
  }
}

export async function loadLanguage(): Promise<Language | null> {
  try {
    const v = await AsyncStorage.getItem(LANGUAGE_KEY);
    return SUPPORTED_LANGUAGES.some((l) => l.code === v) ? (v as Language) : null;
  } catch {
    return null;
  }
}

export async function saveLanguage(l: Language): Promise<void> {
  try {
    await AsyncStorage.setItem(LANGUAGE_KEY, l);
  } catch (error) {
    console.warn('Failed to save language:', error);
  }
}

/** Last known Pro settings, so they apply at launch and offline. Tied to the license key. */
export async function loadCachedSettings(licenseKey: string): Promise<Record<string, unknown> | null> {
  try {
    const parsed = JSON.parse((await AsyncStorage.getItem(PRO_SETTINGS_KEY)) ?? 'null');
    if (parsed?.licenseKey !== licenseKey || !parsed.settings || typeof parsed.settings !== 'object') return null;
    return parsed.settings;
  } catch {
    return null;
  }
}

export async function saveCachedSettings(licenseKey: string, settings: object): Promise<void> {
  try {
    await AsyncStorage.setItem(PRO_SETTINGS_KEY, JSON.stringify({ licenseKey, settings }));
  } catch (error) {
    console.warn('Failed to cache settings:', error);
  }
}

export async function clearCachedSettings(): Promise<void> {
  try {
    await AsyncStorage.removeItem(PRO_SETTINGS_KEY);
  } catch (error) {
    console.warn('Failed to clear cached settings:', error);
  }
}

export interface StoredLicense {
  key: string;
  email: string;
  source: LicenseSource;
  /** Absent means 'manual' (keys stored before origin was tracked). */
  origin?: LicenseOrigin;
}

export async function loadLicense(): Promise<StoredLicense | null> {
  try {
    const [key, email, source, origin] = await Promise.all([
      SecureStore.getItemAsync(LICENSE_KEY),
      SecureStore.getItemAsync(EMAIL_KEY),
      SecureStore.getItemAsync(SOURCE_KEY),
      SecureStore.getItemAsync(ORIGIN_KEY),
    ]);
    // Store-bought keys have no email: '' is stored, so compare against null (not falsiness)
    if (!key || email === null) return null;
    return { key, email, source: normalizeLicenseSource(source), origin: normalizeLicenseOrigin(origin) };
  } catch {
    return null;
  }
}

export async function saveLicense(v: StoredLicense): Promise<void> {
  try {
    await SecureStore.setItemAsync(LICENSE_KEY, v.key);
    await SecureStore.setItemAsync(EMAIL_KEY, v.email);
    await SecureStore.setItemAsync(SOURCE_KEY, normalizeLicenseSource(v.source));
    await SecureStore.setItemAsync(ORIGIN_KEY, normalizeLicenseOrigin(v.origin));
  } catch (error) {
    console.warn('Failed to save license:', error);
  }
}

export async function clearLicense(): Promise<void> {
  try {
    await Promise.all([
      SecureStore.deleteItemAsync(LICENSE_KEY),
      SecureStore.deleteItemAsync(EMAIL_KEY),
      SecureStore.deleteItemAsync(SOURCE_KEY),
      SecureStore.deleteItemAsync(ORIGIN_KEY),
    ]);
  } catch (error) {
    console.warn('Failed to clear license:', error);
  }
}
