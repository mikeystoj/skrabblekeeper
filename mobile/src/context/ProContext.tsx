import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { statsGameCompleted } from '@/lib/api';
import { configurePurchases, hasProEntitlement, platformLicenseSource, syncLicense } from '@/lib/purchases';
import {
  clearLicense,
  loadLicense,
  normalizeLicenseSource,
  saveLicense,
  type LicenseSource,
} from '@/lib/storage';
import { getSupabase } from '@/lib/supabase';

export type { LicenseSource };

export interface ProSettings {
  wordChecker: boolean;
  dictionary: string; // 'en', 'de', 'fr', 'es'
  languages: string[]; // Multiple languages for mixed games
  customLetters: Record<string, { value: number; count: number }>;
  timerEnabled: boolean;
  timerMinutes: number; // Default turn timer in minutes
  savedPlayers: string[]; // List of saved player names for quick selection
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
  isPro: boolean;
  licenseKey: string | null;
  licenseEmail: string | null;
  licenseSource: LicenseSource;
  settings: ProSettings;
  gameHistory: GameHistoryEntry[];
  isLoadingHistory: boolean;
  activatePro: (key: string, email: string | null, source?: LicenseSource) => void;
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
  const [isPro, setIsPro] = useState(false);
  const [licenseKey, setLicenseKey] = useState<string | null>(null);
  const [licenseEmail, setLicenseEmail] = useState<string | null>(null);
  const [licenseSource, setLicenseSource] = useState<LicenseSource>('stripe');
  const [settings, setSettings] = useState<ProSettings>(defaultSettings);
  const [gameHistory, setGameHistory] = useState<GameHistoryEntry[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const loadSettings = useCallback(async (key: string) => {
    try {
      const supabase = getSupabase();
      if (!supabase) return;
      const { data, error } = await supabase
        .from('user_settings')
        .select('settings')
        .eq('license_key', key)
        .single();
      if (!error && data?.settings) {
        setSettings({ ...defaultSettings, ...data.settings });
      }
    } catch (error) {
      console.warn('Failed to load settings:', error);
    }
  }, []);

  // Set once a license is known (stored or activated), so the startup sync never overrides it.
  const hasLicenseRef = useRef(false);

  const activatePro = useCallback(
    (key: string, email: string | null, source: LicenseSource = 'stripe') => {
      const safeEmail = typeof email === 'string' ? email : '';
      const safeSource = normalizeLicenseSource(source);
      hasLicenseRef.current = true;
      void saveLicense({ key, email: safeEmail, source: safeSource });
      setIsPro(true);
      setLicenseKey(key);
      setLicenseEmail(safeEmail);
      setLicenseSource(safeSource);
      void loadSettings(key);
    },
    [loadSettings],
  );

  // On launch: restore Pro from secure storage. If no key is stored but the store
  // entitlement is active (e.g. reinstall + restore), fetch the key again (spec step 4).
  // Deps are stable, so this runs once per mount; `cancelled` stops a StrictMode re-run duplicating it.
  useEffect(() => {
    let cancelled = false;
    configurePurchases();
    (async () => {
      const stored = await loadLicense();
      if (cancelled) return;
      if (stored) {
        hasLicenseRef.current = true;
        setIsPro(true);
        setLicenseKey(stored.key);
        setLicenseEmail(stored.email);
        setLicenseSource(stored.source);
        void loadSettings(stored.key);
        return;
      }
      const { active, appUserId } = await hasProEntitlement();
      if (cancelled || !active || hasLicenseRef.current) return;
      const result = await syncLicense(appUserId);
      if (cancelled || hasLicenseRef.current) return;
      if ('licenseKey' in result) {
        activatePro(result.licenseKey, null, platformLicenseSource());
      } else {
        console.warn('Startup license sync failed:', result.error);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadSettings, activatePro]);

  const deactivatePro = () => {
    hasLicenseRef.current = false;
    void clearLicense();
    setIsPro(false);
    setLicenseKey(null);
    setLicenseEmail(null);
    setLicenseSource('stripe');
    setSettings(defaultSettings);
    setGameHistory([]);
  };

  const updateSettings = async (newSettings: Partial<ProSettings>) => {
    if (!licenseKey) return;
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    try {
      const supabase = getSupabase();
      if (!supabase) return;
      const { error } = await supabase.from('user_settings').upsert(
        { license_key: licenseKey, settings: updated, updated_at: new Date().toISOString() },
        { onConflict: 'license_key' },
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
        const { data, error } = await supabase
          .from('games')
          .select('*')
          .eq('license_key', licenseKey)
          .order('played_at', { ascending: false })
          .limit(50);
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
      const { error } = await supabase.from('games').insert({
        license_key: licenseKey,
        duration_minutes: gameData.durationMinutes,
        players: gameData.players,
        winner: gameData.winner,
        total_turns: gameData.totalTurns,
        settings: gameData.settings,
        board_state: gameData.boardState,
      });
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
        isPro,
        licenseKey,
        licenseEmail,
        licenseSource,
        settings,
        gameHistory,
        isLoadingHistory,
        activatePro,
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
