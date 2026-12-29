import { createContext, useContext, type ReactNode } from 'react';
import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native';
import { usePro } from '@/context/ProContext';
import { defaultTheme, isThemeId, themes, type Theme } from '@/theme';

const ThemeContext = createContext<Theme>(defaultTheme);

/** Themes are a Pro feature: without an active license the app is always Classic. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const { isPro, settings } = usePro();
  const theme = isPro && isThemeId(settings.theme) ? themes[settings.theme] : defaultTheme;
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

type AnyStyles = Record<string, ViewStyle | TextStyle>;

/** Like StyleSheet.create, but built once per theme. Returns a hook. */
export function makeStyles<T extends AnyStyles>(factory: (theme: Theme) => T): () => T {
  const cache = new Map<string, T>();
  return function useStyles() {
    const theme = useTheme();
    let styles = cache.get(theme.id);
    if (!styles) {
      styles = StyleSheet.create(factory(theme)) as T;
      cache.set(theme.id, styles);
    }
    return styles;
  };
}
