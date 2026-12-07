import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { SUPPORTED_LANGUAGES, type Language } from '@shared/i18n';
import type { GameState } from '@shared/types';

const GAME_KEY = 'skrabble-keeper-game';
const LANGUAGE_KEY = 'skrabble-language';
const LICENSE_KEY = 'skrabble_pro_license';
const EMAIL_KEY = 'skrabble_pro_email';
const SOURCE_KEY = 'skrabble_pro_source';

export type LicenseSource = 'stripe' | 'app_store' | 'play_store';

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

export interface StoredLicense {
  key: string;
  email: string;
  source: LicenseSource;
}

export async function loadLicense(): Promise<StoredLicense | null> {
  try {
    const [key, email, source] = await Promise.all([
      SecureStore.getItemAsync(LICENSE_KEY),
      SecureStore.getItemAsync(EMAIL_KEY),
      SecureStore.getItemAsync(SOURCE_KEY),
    ]);
    // Store-bought keys have no email: '' is stored, so compare against null (not falsiness)
    if (!key || email === null) return null;
    return { key, email, source: normalizeLicenseSource(source) };
  } catch {
    return null;
  }
}

export async function saveLicense(v: StoredLicense): Promise<void> {
  try {
    await SecureStore.setItemAsync(LICENSE_KEY, v.key);
    await SecureStore.setItemAsync(EMAIL_KEY, v.email);
    await SecureStore.setItemAsync(SOURCE_KEY, normalizeLicenseSource(v.source));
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
    ]);
  } catch (error) {
    console.warn('Failed to clear license:', error);
  }
}
