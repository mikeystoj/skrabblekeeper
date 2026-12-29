// Per-weight imports so only the four weights we use are bundled.
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GameProvider, useGame } from '@/context/GameContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { ProProvider, usePro } from '@/context/ProContext';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';

SplashScreen.preventAutoHideAsync();

// Holds the splash screen (and renders nothing) until fonts, the saved game and Pro status are ready.
function SplashGate({ fontsReady, children }: { fontsReady: boolean; children: ReactNode }) {
  const { isLoaded } = useGame();
  const { isReady } = usePro(); // so the saved theme is applied before the first frame
  const ready = fontsReady && isLoaded && isReady;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  return ready ? <>{children}</> : null;
}

function Screens() {
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    />
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
  });

  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <ProProvider>
          <ThemeProvider>
            <GameProvider>
              <SplashGate fontsReady={fontsLoaded || !!fontError}>
                <StatusBar style="dark" />
                <Screens />
              </SplashGate>
            </GameProvider>
          </ThemeProvider>
        </ProProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
