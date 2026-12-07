import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useState } from 'react';
import { AppHeader } from '@/components/AppHeader';
import { PlayerSetup } from '@/components/PlayerSetup';
import { useGame } from '@/context/GameContext';
import { GameScreen } from '@/screens/GameScreen';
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

  const openPro = () => setShowPro(true);
  const openSettings = () => setShowSettings(true);
  const openHistory = () => setShowHistory(true);

  if (state.gameStarted) {
    return <GameScreen onOpenPro={openPro} onOpenSettings={openSettings} onOpenHistory={openHistory} />;
  }

  return (
    <View style={styles.container}>
      <AppHeader onOpenPro={openPro} onOpenSettings={openSettings} onOpenHistory={openHistory} />
      <PlayerSetup onOpenPro={openPro} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.cream },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.cream },
});
