import { Pressable, Text, View } from 'react-native';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { makeStyles } from '@/context/ThemeContext';
import { SlidePage } from './SlidePage';

export function NewGamePage({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const styles = useStyles();
  const { dispatch } = useGame();
  const { t } = useLanguage();
  const start = (type: 'NEW_GAME' | 'FULL_NEW_GAME') => {
    dispatch({ type });
    onDone();
  };
  return (
    <SlidePage title={t.newGameModal.title} onBack={onBack}>
      <View style={styles.body}>
        <Pressable accessibilityRole="button" style={styles.option} onPress={() => start('NEW_GAME')}>
          <Text style={styles.optionTitle}>{t.newGameModal.restartSamePlayers}</Text>
          <Text style={styles.optionSub}>{t.newGameModal.keepScoresReset}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.option} onPress={() => start('FULL_NEW_GAME')}>
          <Text style={styles.optionTitle}>{t.newGameModal.newPlayers}</Text>
          <Text style={styles.optionSub}>{t.newGameModal.startFresh}</Text>
        </Pressable>
      </View>
    </SlidePage>
  );
}

const useStyles = makeStyles((theme) => ({
  body: { padding: 20, gap: 10 },
  option: { backgroundColor: theme.colors.surface, borderRadius: 8, paddingVertical: 14, paddingHorizontal: 16 },
  optionTitle: { fontFamily: theme.fontFamily.semibold, fontSize: 16, color: theme.colors.primary },
  optionSub: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: theme.colors.primary, opacity: 0.7 },
}));
