'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';

// Duplicated from lib/license.ts on purpose: that module pulls in the server-only admin client.
export type LicenseSource = 'stripe' | 'app_store' | 'play_store';

export interface ProSettings {
  wordChecker: boolean;
  dictionary: string; // 'en', 'de', 'fr', 'es'
  languages: string[]; // Multiple languages for mixed games
  customLetters: Record<string, { value: number; count: number }>;
  timerEnabled: boolean;
  timerMinutes: number; // Default turn timer in minutes
  savedPlayers: string[]; // List of saved player names for quick selection
  theme?: string; // Colour theme (see lib/themes.ts); missing means Classic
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
  // Actions
  activatePro: (key: string, email: string | null, source?: LicenseSource) => void;
  deactivatePro: () => void;
  updateSettings: (settings: Partial<ProSettings>) => Promise<void>;
  saveGame: (gameData: Omit<GameHistoryEntry, 'id' | 'playedAt'>) => Promise<void>;
  loadGameHistory: () => Promise<void>;
}

const defaultSettings: ProSettings = {
  wordChecker: false,
  dictionary: 'en',
  languages: ['en'],
  customLetters: {},
  timerEnabled: false,
  timerMinutes: 2, // Default 2 minutes per turn
  savedPlayers: [], // Empty by default
};

// Kept on the device too, so the page doesn't flash Classic while the settings load
const THEME_KEY = 'skrabble_pro_theme';

export function normalizeLicenseSource(value: unknown): LicenseSource {
  return value === 'app_store' || value === 'play_store' ? value : 'stripe';
}

// Settings and games are kept on our server under the license key
async function proRequest(path: 'settings' | 'games', licenseKey: string, method = 'GET', body?: unknown) {
  const response = await fetch(`/api/pro/${path}`, {
    method,
    headers: { Authorization: `Bearer ${licenseKey}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json();
}

const ProContext = createContext<ProContextType | undefined>(undefined);

export function ProProvider({ children }: { children: ReactNode }) {
  const [isPro, setIsPro] = useState(false);
  const [licenseKey, setLicenseKey] = useState<string | null>(null);
  const [licenseEmail, setLicenseEmail] = useState<string | null>(null);
  const [licenseSource, setLicenseSource] = useState<LicenseSource>('stripe');
  const [settings, setSettings] = useState<ProSettings>(defaultSettings);
  const [gameHistory, setGameHistory] = useState<GameHistoryEntry[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const loadSettings = async (key: string) => {
    try {
      const { settings: saved } = await proRequest('settings', key);
      if (saved) {
        setSettings({ ...defaultSettings, ...saved });
        localStorage.setItem(THEME_KEY, saved.theme ?? '');
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  // Load Pro status from localStorage on mount
  useEffect(() => {
    const storedKey = localStorage.getItem('skrabble_pro_license');
    const storedEmail = localStorage.getItem('skrabble_pro_email');
    
    const storedSource = localStorage.getItem('skrabble_pro_source');

    // Store-bought keys have no email: '' is stored, so compare against null (not falsiness)
    if (storedKey && storedEmail !== null) {
      // Runs after hydration on purpose: localStorage isn't available on the server
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsPro(true);
      setLicenseKey(storedKey);
      setLicenseEmail(storedEmail);
      setLicenseSource(normalizeLicenseSource(storedSource));
      
      const theme = localStorage.getItem(THEME_KEY);
      if (theme) setSettings((current) => ({ ...current, theme }));

      loadSettings(storedKey);
    }
  }, []);

  const activatePro = (key: string, email: string | null, source: LicenseSource = 'stripe') => {
    const safeEmail = typeof email === 'string' ? email : '';
    localStorage.setItem('skrabble_pro_license', key);
    localStorage.setItem('skrabble_pro_email', safeEmail);
    localStorage.setItem('skrabble_pro_source', normalizeLicenseSource(source));
    setIsPro(true);
    setLicenseKey(key);
    setLicenseEmail(safeEmail);
    setLicenseSource(normalizeLicenseSource(source));
    loadSettings(key);
  };

  const deactivatePro = () => {
    localStorage.removeItem('skrabble_pro_license');
    localStorage.removeItem('skrabble_pro_email');
    localStorage.removeItem('skrabble_pro_source');
    localStorage.removeItem(THEME_KEY);
    setIsPro(false);
    setLicenseKey(null);
    setLicenseEmail(null);
    setLicenseSource('stripe');
    setSettings(defaultSettings);
    setGameHistory([]);
  };

  const updateSettings = async (newSettings: Partial<ProSettings>) => {
    if (!licenseKey) return;

    const updatedSettings = { ...settings, ...newSettings };
    setSettings(updatedSettings);
    localStorage.setItem(THEME_KEY, updatedSettings.theme ?? '');

    try {
      await proRequest('settings', licenseKey, 'PUT', { settings: updatedSettings });
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
  };

  const loadGameHistory = useCallback(async () => {
    if (!licenseKey) return;

    setIsLoadingHistory(true);
    try {
      const { games } = await proRequest('games', licenseKey);
      setGameHistory(games);
    } catch (error) {
      console.error('Failed to load game history:', error);
    }
    setIsLoadingHistory(false);
  }, [licenseKey]);

  const saveGame = async (gameData: Omit<GameHistoryEntry, 'id' | 'playedAt'>) => {
    // Always update global stats, even for non-Pro users
    try {
      await fetch('/api/stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(gameData),
      });
    } catch (statsError) {
      console.error('Failed to update global stats:', statsError);
      // Don't block game save if stats fail
    }

    // Only save to personal history if Pro
    if (!licenseKey) return;

    try {
      await proRequest('games', licenseKey, 'POST', gameData);
      // Refresh history
      loadGameHistory();
    } catch (error) {
      console.error('Failed to save game:', error);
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
  if (context === undefined) {
    throw new Error('usePro must be used within a ProProvider');
  }
  return context;
}

