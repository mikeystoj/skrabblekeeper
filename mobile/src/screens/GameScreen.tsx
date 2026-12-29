import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ViewMode } from '@shared/types';
import { Board } from '@/components/Board';
import { GameControls } from '@/components/GameControls';
import { GamePanel } from '@/components/GamePanel';
import type { DrawerPage } from '@/components/MenuDrawer';
import { ScoreView } from '@/components/ScoreView';
import { useGame } from '@/context/GameContext';
import { makeStyles } from '@/context/ThemeContext';

export function GameScreen({ onOpen }: { onOpen: (page: DrawerPage) => void }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [view, setView] = useState<ViewMode>('board');
  const { state } = useGame();
  // Game duration is measured from when the game screen opened (as the web's GameControls mount),
  // and starts again when the words are cleared for a rematch.
  const startedAt = useRef(Date.now());
  const isFresh = state.players.every((p) => p.words.length === 0);
  useEffect(() => {
    if (!isFresh) return;
    startedAt.current = Date.now();
    setView('board');
  }, [isFresh]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 16 + insets.bottom }]}>
        <GamePanel view={view} onChangeView={setView} onOpenMenu={() => onOpen('menu')}>
          {view === 'board' ? <Board /> : <ScoreView />}
        </GamePanel>
        <GameControls
          showTurn={view === 'board'}
          onOpenPro={() => onOpen('pro')}
          onOpenGameSettings={() => onOpen('gameSettings')}
          getDurationMinutes={() => Math.round((Date.now() - startedAt.current) / 60000)}
        />
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { paddingTop: 8, gap: 12 },
}));
