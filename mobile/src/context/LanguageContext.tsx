import { getLocales } from 'expo-localization';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getTranslations, SUPPORTED_LANGUAGES, type Language, type Translations } from '@shared/i18n';
import { loadLanguage, saveLanguage } from '@/lib/storage';

interface LanguageContextType {
  language: Language;
  t: Translations;
  setLanguage: (l: Language) => void;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

function deviceLanguage(): Language {
  try {
    const code = getLocales()[0]?.languageCode?.toLowerCase();
    const match = SUPPORTED_LANGUAGES.find((l) => l.code === code);
    if (match) return match.code as Language;
  } catch {
    // fall through
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');

  // Saved choice, then device language, then English
  useEffect(() => {
    let cancelled = false;
    loadLanguage().then((saved) => {
      if (!cancelled) setLanguageState(saved ?? deviceLanguage());
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const setLanguage = useCallback((l: Language) => {
    setLanguageState(l);
    void saveLanguage(l);
  }, []);

  const t = useMemo(() => getTranslations(language), [language]);
  const value = useMemo(() => ({ language, t, setLanguage }), [language, t, setLanguage]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within a LanguageProvider');
  return context;
}
