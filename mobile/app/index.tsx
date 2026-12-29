import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { MenuDrawer, type DrawerPage } from '@/components/MenuDrawer';
import { PlayerSetup } from '@/components/PlayerSetup';
import { TopBar } from '@/components/TopBar';
import { useGame } from '@/context/GameContext';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { GameScreen } from '@/screens/GameScreen';

export default function Index() {
  const theme = useTheme();
  const styles = useStyles();
  const { state, isLoaded } = useGame();
  const [openPage, setOpenPage] = useState<DrawerPage | null>(null);

  if (!isLoaded) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {state.gameStarted ? (
        <GameScreen onOpen={setOpenPage} />
      ) : (
        <>
          <TopBar onOpenMenu={() => setOpenPage('menu')} />
          <PlayerSetup onOpenPro={() => setOpenPage('pro')} />
        </>
      )}
      <MenuDrawer openPage={openPage} onClose={() => setOpenPage(null)} />
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.background },
}));
