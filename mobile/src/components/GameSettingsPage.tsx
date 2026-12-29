import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { SlidePage } from './SlidePage';

// Mid-game changes: turn order, and whose go it is.
export function GameSettingsPage({ onBack }: { onBack: () => void }) {
  const theme = useTheme();
  const styles = useStyles();
  const { state, dispatch } = useGame();
  const { t } = useLanguage();
  const players = state.players;
  const move = (from: number, to: number) => dispatch({ type: 'REORDER_PLAYERS', fromIndex: from, toIndex: to });

  return (
    <SlidePage title={t.app.gameSettings} onBack={onBack}>
      <View style={styles.content}>
        <Text style={styles.heading}>{t.playerSetup.turnOrder}</Text>
        <Text style={styles.desc}>{t.app.gameSettingsDesc}</Text>
        {players.map((p, i) => {
          const current = p.id === state.currentPlayerId;
          return (
            <View key={p.id} style={[styles.row, current && styles.rowCurrent]}>
              <Pressable
                testID={`set-turn-${i}`}
                accessibilityRole="radio"
                accessibilityLabel={p.name}
                accessibilityState={{ checked: current }}
                style={styles.main}
                onPress={() => dispatch({ type: 'SET_CURRENT_PLAYER', playerId: p.id })}
              >
                <Ionicons name={current ? 'radio-button-on' : 'radio-button-off'} size={22} color={theme.colors.primary} />
                <View style={styles.flex}>
                  <Text style={styles.name} numberOfLines={1}>{i + 1}. {p.name}</Text>
                  {current && <Text style={styles.next}>{t.app.nextTurn}</Text>}
                </View>
                <Text style={styles.score}>{p.score}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Move ${p.name} up`}
                disabled={i === 0}
                style={[styles.arrow, i === 0 && styles.dim]}
                onPress={() => move(i, i - 1)}
              >
                <Ionicons name="chevron-up" size={22} color={theme.colors.primary} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Move ${p.name} down`}
                disabled={i === players.length - 1}
                style={[styles.arrow, i === players.length - 1 && styles.dim]}
                onPress={() => move(i, i + 1)}
              >
                <Ionicons name="chevron-down" size={22} color={theme.colors.primary} />
              </Pressable>
            </View>
          );
        })}
      </View>
    </SlidePage>
  );
}

const useStyles = makeStyles((theme) => ({
  flex: { flex: 1 },
  content: { padding: 20, gap: 8 },
  heading: { fontFamily: theme.fontFamily.bold, fontSize: 16, color: theme.colors.primary },
  desc: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: theme.colors.primary, opacity: 0.7, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', borderRadius: 8, borderWidth: 2, borderColor: 'transparent', backgroundColor: theme.colors.surface },
  rowCurrent: { borderColor: theme.colors.primary },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 12, minHeight: 56 },
  name: { fontFamily: theme.fontFamily.medium, fontSize: 16, color: theme.colors.primary },
  next: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: theme.colors.primary, opacity: 0.7 },
  score: { fontFamily: theme.fontFamily.bold, fontSize: 16, color: theme.colors.primary, marginRight: 4 },
  arrow: { width: 40, height: 48, alignItems: 'center', justifyContent: 'center' },
  dim: { opacity: 0.25 },
}));
