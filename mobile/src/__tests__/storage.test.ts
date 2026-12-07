import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initialState } from '@shared/gameReducer';
import {
  clearLicense,
  loadGameState,
  loadLanguage,
  loadLicense,
  saveGameState,
  saveLanguage,
  saveLicense,
} from '@/lib/storage';

beforeEach(async () => {
  await AsyncStorage.clear();
  for (const k of ['skrabble_pro_license', 'skrabble_pro_email', 'skrabble_pro_source']) {
    await SecureStore.deleteItemAsync(k);
  }
});

describe('game state storage', () => {
  it('round-trips a game', async () => {
    const s = { ...initialState, gameStarted: true, currentPlayerId: 'a' };
    await saveGameState(s);
    expect(await loadGameState()).toEqual(s);
  });

  it('returns null when missing', async () => {
    expect(await loadGameState()).toBeNull();
  });

  it('returns null for unparseable JSON', async () => {
    await AsyncStorage.setItem('skrabble-keeper-game', '{not json');
    expect(await loadGameState()).toBeNull();
  });

  it('returns null for wrongly shaped JSON', async () => {
    await AsyncStorage.setItem('skrabble-keeper-game', '{"players":"x"}');
    expect(await loadGameState()).toBeNull();
    await AsyncStorage.setItem(
      'skrabble-keeper-game',
      JSON.stringify({ players: [], board: [[]] }),
    );
    expect(await loadGameState()).toBeNull();
  });
});

describe('language storage', () => {
  it('round-trips and rejects unsupported values', async () => {
    expect(await loadLanguage()).toBeNull();
    await saveLanguage('de');
    expect(await loadLanguage()).toBe('de');
    await AsyncStorage.setItem('skrabble-language', 'xx');
    expect(await loadLanguage()).toBeNull();
  });
});

describe('license storage', () => {
  it('round-trips, including an empty email', async () => {
    expect(await loadLicense()).toBeNull();
    await saveLicense({ key: 'SK-1', email: '', source: 'app_store', origin: 'store' });
    expect(await loadLicense()).toEqual({ key: 'SK-1', email: '', source: 'app_store', origin: 'store' });
    await clearLicense();
    expect(await loadLicense()).toBeNull();
  });

  it('normalizes unknown source to stripe', async () => {
    await SecureStore.setItemAsync('skrabble_pro_license', 'SK-2');
    await SecureStore.setItemAsync('skrabble_pro_email', 'a@b.c');
    await SecureStore.setItemAsync('skrabble_pro_source', 'weird');
    expect(await loadLicense()).toEqual({ key: 'SK-2', email: 'a@b.c', source: 'stripe', origin: 'manual' });
  });

  it('treats a missing origin as manual (keys saved before origin existed)', async () => {
    await SecureStore.setItemAsync('skrabble_pro_license', 'SK-3');
    await SecureStore.setItemAsync('skrabble_pro_email', '');
    await SecureStore.setItemAsync('skrabble_pro_source', 'app_store');
    expect(await loadLicense()).toEqual({ key: 'SK-3', email: '', source: 'app_store', origin: 'manual' });
  });
});
