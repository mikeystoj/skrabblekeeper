import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GameProvider, useGame } from '@/context/GameContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { ProProvider, usePro } from '@/context/ProContext';
import { ThemeProvider } from '@/context/ThemeContext';

export const ctx = {} as { game: ReturnType<typeof useGame>; pro: ReturnType<typeof usePro> };

function Probe() {
  ctx.game = useGame();
  ctx.pro = usePro();
  return null;
}

export function Wrapper({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider
      initialMetrics={{ frame: { x: 0, y: 0, width: 375, height: 667 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}
    >
      <LanguageProvider>
        <ProProvider>
          <ThemeProvider>
            <GameProvider>
              <Probe />
              {children}
            </GameProvider>
          </ThemeProvider>
        </ProProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
