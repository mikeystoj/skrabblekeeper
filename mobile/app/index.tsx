import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useState } from 'react';
import { AppHeader } from '@/components/AppHeader';
import { PlayerSetup } from '@/components/PlayerSetup';
import { useGame } from '@/context/GameContext';
import { GameScreenPlaceholder } from '@/screens/GameScreenPlaceholder';
import { theme } from '@/theme';

export default function Index() {
  const { state, isLoaded } = useGame();
  // Task 11: render ProModal / ProSettings / GameHistory from these.
  const [, setShowPro] = useState(false);
  const [, setShowSettings] = useState(false);
  const [, setShowHistory] = useState(false);

  if (!isLoaded) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={theme.colors.navy} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AppHeader
        onOpenPro={() => setShowPro(true)}
        onOpenSettings={() => setShowSettings(true)}
        onOpenHistory={() => setShowHistory(true)}
      />
      {state.gameStarted ? <GameScreenPlaceholder /> : <PlayerSetup onOpenPro={() => setShowPro(true)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.cream },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.cream },
});
