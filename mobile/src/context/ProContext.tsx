import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { statsGameCompleted } from '@/lib/api';
import type { Translations } from '@shared/i18n';
import {
  configurePurchases,
  hasProEntitlement,
  onProEntitlement,
  platformLicenseSource,
  syncLicense,
} from '@/lib/purchases';
import {
  clearCachedSettings,
  clearLicense,
  loadCachedSettings,
  loadLicense,
  normalizeLicenseOrigin,
  normalizeLicenseSource,
  saveCachedSettings,
  saveLicense,
  type LicenseOrigin,
  type LicenseSource,
} from '@/lib/storage';
import { getSupabase } from '@/lib/supabase';

const SUPABASE_TIMEOUT_MS = 10000;

// Supabase builders are thenables; race them so a stalled request cannot hang the UI.
function withTimeout<T>(query: PromiseLike<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Request timed out')), SUPABASE_TIMEOUT_MS);
  });
  return Promise.race([Promise.resolve(query), timeout]).finally(() => clearTimeout(timer));
}

export type { LicenseOrigin, LicenseSource };

export interface ProSettings {
  wordChecker: boolean;
  dictionary: string; // 'en', 'de', 'fr', 'es'
  languages: string[]; // Multiple languages for mixed games
  customLetters: Record<string, { value: number; count: number }>;
  timerEnabled: boolean;
  timerMinutes: number; // Default turn timer in minutes
  savedPlayers: string[]; // List of saved player names for quick selection
  theme?: string; // App colour theme (see src/theme.ts); missing means Classic
  tileSet?: string; // Only on saved games: edition the game was scored with
}

export interface GameHistoryEntry {
  id: string;
  playedAt: string;
  durationMinutes: number | null;
  players: {
    name: string;
    score: number;
    words: { word: string; score: number; turn: number }[];
  }[];
  winner: string | null;
  totalTurns: number | null;
  settings: ProSettings | null;
  boardState: { letter: string; row: number; col: number }[] | null;
}

interface ProContextType {
  /** True once the stored license and its cached settings have been read. */
  isReady: boolean;
  isPro: boolean;
  licenseKey: string | null;
  licenseEmail: string | null;
  licenseSource: LicenseSource;
  /** 'manual' = typed in on this device (can be deactivated); 'store' = fetched after a store purchase. */
  licenseOrigin: LicenseOrigin;
  settings: ProSettings;
  gameHistory: GameHistoryEntry[];
  isLoadingHistory: boolean;
  activatePro: (key: string, email: string | null, source?: LicenseSource, origin?: LicenseOrigin) => void;
  /** Exchange a verified store purchase for a key and activate it (deduped while in flight). */
  syncStoreLicense: (
    appUserId: string,
    opts?: { force?: boolean; app?: Translations['app'] },
  ) => Promise<{ ok: true } | { error: string }>;
  deactivatePro: () => void;
  updateSettings: (settings: Partial<ProSettings>) => Promise<void>;
  saveGame: (gameData: Omit<GameHistoryEntry, 'id' | 'playedAt'>) => Promise<void>;
  loadGameHistory: () => Promise<void>;
}

export const defaultSettings: ProSettings = {
  wordChecker: false,
  dictionary: 'en',
  languages: ['en'],
  customLetters: {},
  timerEnabled: false,
  timerMinutes: 2,
  savedPlayers: [],
};

const ProContext = createContext<ProContextType | undefined>(undefined);

export function ProProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [licenseKey, setLicenseKey] = useState<string | null>(null);
  const [licenseEmail, setLicenseEmail] = useState<string | null>(null);
  const [licenseSource, setLicenseSource] = useState<LicenseSource>('stripe');
  const [licenseOrigin, setLicenseOrigin] = useState<LicenseOrigin>('manual');
  const [settings, setSettings] = useState<ProSettings>(defaultSettings);
  const [gameHistory, setGameHistory] = useState<GameHistoryEntry[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // Counts local changes, so a slow load can't undo one made while it was in flight
  const settingsEdits = useRef(0);

  const loadSettings = useCallback(async (key: string) => {
    const edits = settingsEdits.current;
    try {
      const supabase = getSupabase();
      if (!supabase) return;
      const { data, error } = await withTimeout(
        supabase.from('user_settings').select('settings').eq('license_key', key).single(),
      );
      if (!error && data?.settings && edits === settingsEdits.current) {
        setSettings({ ...defaultSettings, ...data.settings });
        void saveCachedSettings(key, data.settings);
      }
    } catch (error) {
      console.warn('Failed to load settings:', error);
    }
  }, []);

  // Set once a license is known (stored or activated), so automatic syncs never override it.
  const hasLicenseRef = useRef(false);
  // True once the stored license has been read; the entitlement listener waits for it.
  const storedLoadedRef = useRef(false);
  // The in-flight store sync, shared by startup, the listener and the Pro modal.
  const syncRef = useRef<Promise<{ ok: true } | { error: string }> | null>(null);

  const activatePro = useCallback(
    (key: string, email: string | null, source: LicenseSource = 'stripe', origin: LicenseOrigin = 'manual') => {
      const safeEmail = typeof email === 'string' ? email : '';
      const safeSource = normalizeLicenseSource(source);
      const safeOrigin = normalizeLicenseOrigin(origin);
      hasLicenseRef.current = true;
      void saveLicense({ key, email: safeEmail, source: safeSource, origin: safeOrigin });
      setIsPro(true);
      setLicenseKey(key);
      setLicenseEmail(safeEmail);
      setLicenseSource(safeSource);
      setLicenseOrigin(safeOrigin);
      void loadSettings(key);
    },
    [loadSettings],
  );

  const syncStoreLicense = useCallback(
    (appUserId: string, opts: { force?: boolean; app?: Translations['app'] } = {}) => {
      if (syncRef.current) return syncRef.current;
      if (!opts.force && hasLicenseRef.current) return Promise.resolve({ ok: true as const });
      const run = (async (): Promise<{ ok: true } | { error: string }> => {
        try {
          const result = await syncLicense(appUserId, opts.app);
          if (!('licenseKey' in result)) return { error: result.error };
          // An automatic sync must not replace a key activated meanwhile
          if (opts.force || !hasLicenseRef.current) {
            activatePro(result.licenseKey, null, platformLicenseSource(), 'store');
          }
          return { ok: true };
        } finally {
          syncRef.current = null;
        }
      })();
      syncRef.current = run;
      return run;
    },
    [activatePro],
  );

  // On launch: restore Pro from secure storage. If no key is stored but the store
  // entitlement is active (e.g. reinstall + restore), fetch the key again (spec step 4).
  // A listener does the same when the entitlement turns active while running (Ask to Buy approved).
  // Deps are stable, so this runs once per mount; `cancelled` stops a StrictMode re-run duplicating it.
  useEffect(() => {
    let cancelled = false;
    configurePurchases();
    const unsubscribe = onProEntitlement((appUserId) => {
      if (cancelled || !storedLoadedRef.current || hasLicenseRef.current) return;
      void syncStoreLicense(appUserId).then((r) => {
        if ('error' in r) console.warn('License sync failed:', r.error);
      });
    });
    (async () => {
      const stored = await loadLicense();
      const cached = stored ? await loadCachedSettings(stored.key) : null;
      if (cancelled) return;
      setIsReady(true);
      storedLoadedRef.current = true;
      if (stored) {
        hasLicenseRef.current = true;
        setIsPro(true);
        setLicenseKey(stored.key);
        setLicenseEmail(stored.email);
        setLicenseSource(stored.source);
        setLicenseOrigin(normalizeLicenseOrigin(stored.origin));
        if (cached) setSettings({ ...defaultSettings, ...cached });
        void loadSettings(stored.key);
        return;
      }
      const { active, appUserId } = await hasProEntitlement();
      if (cancelled || !active || hasLicenseRef.current) return;
      const result = await syncStoreLicense(appUserId);
      if ('error' in result) console.warn('Startup license sync failed:', result.error);
    })();
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [loadSettings, syncStoreLicense]);

  const deactivatePro = () => {
    hasLicenseRef.current = false;
    settingsEdits.current++;
    void clearLicense();
    void clearCachedSettings();
    setIsPro(false);
    setLicenseKey(null);
    setLicenseEmail(null);
    setLicenseSource('stripe');
    setLicenseOrigin('manual');
    setSettings(defaultSettings);
    setGameHistory([]);
  };

  const updateSettings = async (newSettings: Partial<ProSettings>) => {
    if (!licenseKey) return;
    const updated = { ...settings, ...newSettings };
    settingsEdits.current++;
    setSettings(updated);
    void saveCachedSettings(licenseKey, updated);
    try {
      const supabase = getSupabase();
      if (!supabase) return;
      const { error } = await withTimeout(
        supabase.from('user_settings').upsert(
          { license_key: licenseKey, settings: updated, updated_at: new Date().toISOString() },
          { onConflict: 'license_key' },
        ),
      );
      if (error) console.warn('Failed to save settings:', error);
    } catch (error) {
      console.warn('Failed to save settings:', error);
    }
  };

  const loadGameHistory = useCallback(async () => {
    if (!licenseKey) return;
    setIsLoadingHistory(true);
    try {
      const supabase = getSupabase();
      if (supabase) {
        const { data, error } = await withTimeout(
          supabase
            .from('games')
            .select('*')
            .eq('license_key', licenseKey)
            .order('played_at', { ascending: false })
            .limit(50),
        );
        if (!error && data) {
          setGameHistory(
            data.map((game: Record<string, unknown>) => ({
              id: game.id as string,
              playedAt: game.played_at as string,
              durationMinutes: game.duration_minutes as number | null,
              players: game.players as GameHistoryEntry['players'],
              winner: game.winner as string | null,
              totalTurns: game.total_turns as number | null,
              settings: game.settings as ProSettings | null,
              boardState: game.board_state as GameHistoryEntry['boardState'],
            })),
          );
        }
      }
    } catch (error) {
      console.warn('Failed to load game history:', error);
    }
    setIsLoadingHistory(false);
  }, [licenseKey]);

  const saveGame = async (gameData: Omit<GameHistoryEntry, 'id' | 'playedAt'>) => {
    // Always update global stats, even for non-Pro users (never throws)
    await statsGameCompleted(gameData);

    // Only save to personal history if Pro
    if (!licenseKey) return;
    try {
      const supabase = getSupabase();
      if (!supabase) return;
      const { error } = await withTimeout(
        supabase.from('games').insert({
          license_key: licenseKey,
          duration_minutes: gameData.durationMinutes,
          players: gameData.players,
          winner: gameData.winner,
          total_turns: gameData.totalTurns,
          settings: gameData.settings,
          board_state: gameData.boardState,
        }),
      );
      if (error) {
        console.warn('Failed to save game:', error);
      } else {
        void loadGameHistory();
      }
    } catch (error) {
      console.warn('Failed to save game:', error);
    }
  };

  return (
    <ProContext.Provider
      value={{
        isReady,
        isPro,
        licenseKey,
        licenseEmail,
        licenseSource,
        licenseOrigin,
        settings,
        gameHistory,
        isLoadingHistory,
        activatePro,
        syncStoreLicense,
        deactivatePro,
        updateSettings,
        saveGame,
        loadGameHistory,
      }}
    >
      {children}
    </ProContext.Provider>
  );
}

export function usePro() {
  const context = useContext(ProContext);
  if (context === undefined) throw new Error('usePro must be used within a ProProvider');
  return context;
}
