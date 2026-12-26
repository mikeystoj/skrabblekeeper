import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useState } from 'react';
import { AppHeader } from '@/components/AppHeader';
import { GameHistoryModal } from '@/components/GameHistoryModal';
import { PlayerSetup } from '@/components/PlayerSetup';
import { ProModal } from '@/components/ProModal';
import { ProSettingsModal } from '@/components/ProSettingsModal';
import { useGame } from '@/context/GameContext';
import { GameScreen } from '@/screens/GameScreen';
import { theme } from '@/theme';

export default function Index() {
  const { state, isLoaded } = useGame();
  const [showPro, setShowPro] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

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

  // ProModal doubles as "Manage License" once Pro is active.
  const modals = (
    <>
      <ProModal isOpen={showPro} onClose={() => setShowPro(false)} />
      <ProSettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} />
      <GameHistoryModal isOpen={showHistory} onClose={() => setShowHistory(false)} />
    </>
  );

  if (state.gameStarted) {
    return (
      <>
        <GameScreen onOpenPro={openPro} onOpenSettings={openSettings} onOpenHistory={openHistory} />
        {modals}
      </>
    );
  }

  return (
    <View style={styles.container}>
      <AppHeader onOpenPro={openPro} onOpenSettings={openSettings} onOpenHistory={openHistory} />
      <PlayerSetup onOpenPro={openPro} />
      {modals}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.cream },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.cream },
});
