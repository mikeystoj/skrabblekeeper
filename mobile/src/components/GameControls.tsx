import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { usePro } from '@/context/ProContext';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { alpha } from '@/theme';
import { EndGameModal } from './EndGameModal';
import { ProBanner } from './ProBanner';
import { TurnTimer } from './TurnTimer';
import { WordCheckerModal } from './WordCheckerModal';

interface Props {
  onOpenPro: () => void;
  onOpenGameSettings: () => void;
  getDurationMinutes: () => number;
  /** Turn, undo/pass and ranking. Off on the Scores tab, which has its own scores. */
  showTurn?: boolean;
}

export function GameControls({ onOpenPro, onOpenGameSettings, getDurationMinutes, showTurn = true }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const { state, dispatch } = useGame();
  const { isPro, settings } = usePro();
  const { t } = useLanguage();
  const [showEnd, setShowEnd] = useState(false);
  const [showChecker, setShowChecker] = useState(false);

  const currentPlayer = state.players.find((p) => p.id === state.currentPlayerId);
  const canUndo = state.players.some((p) => p.words.length > 0);

  const lastWord = useMemo(() => {
    let last: { word: string; score: number; timestamp: number } | null = null;
    for (const p of state.players) {
      const w = p.words[p.words.length - 1];
      if (w && (!last || w.timestamp > last.timestamp)) last = { word: w.word, score: w.score, timestamp: w.timestamp };
    }
    return last;
  }, [state.players]);

  const pass = () => {
    if (state.players.length > 1 && state.currentPlayerId) {
      const i = state.players.findIndex((p) => p.id === state.currentPlayerId);
      dispatch({ type: 'SET_CURRENT_PLAYER', playerId: state.players[(i + 1) % state.players.length].id });
    }
  };

  const sorted = [...state.players].sort((a, b) => b.score - a.score);
  const timerOn = isPro && settings.timerEnabled && settings.timerMinutes > 0;

  return (
    <View style={styles.wrap}>
      {/* Hidden, not removed: unmounting would restart the turn timer */}
      <View testID="turn-controls" style={[styles.turnControls, !showTurn && styles.hidden]}>
        {currentPlayer && (
          <View style={styles.panel}>
            <View style={styles.turnRow}>
              <Text style={styles.turn}>
                {t.gameControls.turn}: <Text style={styles.bold}>{currentPlayer.name}</Text>
              </Text>
              <Text style={styles.turn}>
                {t.gameControls.score}: <Text style={styles.bold}>{currentPlayer.score}</Text>
              </Text>
            </View>
            {timerOn && (
              <TurnTimer key={`${state.currentPlayerId}|${settings.timerMinutes}|${canUndo}`} minutes={settings.timerMinutes} onPass={pass} />
            )}
          </View>
        )}

        <View style={styles.row}>
          <Pressable
            testID="undo"
            accessibilityRole="button"
            accessibilityState={{ disabled: !canUndo }}
            disabled={!canUndo}
            style={[styles.btn, styles.undo, !canUndo && styles.disabled]}
            onPress={() => dispatch({ type: 'UNDO_LAST_WORD' })}
          >
            <Text style={styles.btnText}>{t.gameControls.undoLast}</Text>
            {lastWord && <Text style={styles.lastWord} numberOfLines={1}>{lastWord.word} (+{lastWord.score})</Text>}
          </Pressable>
          <Pressable
            testID="pass"
            accessibilityRole="button"
            accessibilityState={{ disabled: state.players.length < 2 }}
            disabled={state.players.length < 2}
            style={[styles.btn, styles.pass, state.players.length < 2 && styles.disabled]}
            onPress={pass}
          >
            <Text style={styles.btnText}>{t.gameControls.passTurn}</Text>
          </Pressable>
        </View>

        {state.players.length > 0 && (
          <View style={styles.panel}>
            {sorted.map((p, i) => {
              const cur = p.id === state.currentPlayerId;
              return (
                <View key={p.id} style={[styles.scoreRow, cur && { backgroundColor: theme.colors.primary }]}>
                  <View style={styles.scoreLeft}>
                    <Text style={[styles.place, { color: cur ? theme.colors.accent : alpha(theme.colors.primary, 0.5) }]}>
                      {i === 0 ? '1st' : i === 1 ? '2nd' : i === 2 ? '3rd' : `${i + 1}th`}
                    </Text>
                    <Text style={[styles.scoreName, { color: cur ? theme.colors.onPrimary : theme.colors.primary }]} numberOfLines={1}>
                      {p.name}
                    </Text>
                  </View>
                  <Text style={[styles.scoreVal, { color: cur ? theme.colors.onPrimary : theme.colors.primary }]}>{p.score}</Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {isPro && settings.wordChecker && (
        <Pressable accessibilityRole="button" style={[styles.btn, styles.undo, styles.wide]} onPress={() => setShowChecker(true)}>
          <Ionicons name="search" size={16} color={theme.colors.primary} />
          <Text style={styles.btnText}>Word Checker</Text>
        </Pressable>
      )}

      <View style={styles.row}>
        <Pressable testID="game-settings" accessibilityRole="button" style={[styles.btn, styles.undo, styles.inline]} onPress={onOpenGameSettings}>
          <Ionicons name="people-outline" size={16} color={theme.colors.primary} />
          <Text style={styles.btnText} numberOfLines={1}>{t.app.gameSettings}</Text>
        </Pressable>
        {canUndo && (
          <Pressable accessibilityRole="button" style={[styles.btn, styles.pass, styles.inline]} onPress={() => setShowEnd(true)}>
            <Ionicons name="flag-outline" size={16} color={theme.colors.primary} />
            <Text style={styles.btnText}>{t.gameControls.endGame}</Text>
          </Pressable>
        )}
      </View>

      {!isPro && <ProBanner onPress={onOpenPro} />}

      <EndGameModal isOpen={showEnd} onClose={() => setShowEnd(false)} getDurationMinutes={getDurationMinutes} />
      <WordCheckerModal isOpen={showChecker} onClose={() => setShowChecker(false)} />
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  wrap: { gap: 12, paddingHorizontal: 12 },
  turnControls: { gap: 12 },
  hidden: { display: 'none' },
  panel: { backgroundColor: theme.colors.surface, borderRadius: 6, padding: 8, gap: 4 },
  turnRow: { flexDirection: 'row', justifyContent: 'space-between' },
  turn: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: theme.colors.primary },
  bold: { fontFamily: theme.fontFamily.bold },
  row: { flexDirection: 'row', gap: 8 },
  btn: { flex: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 6, alignItems: 'center', justifyContent: 'center', gap: 4 },
  inline: { flexDirection: 'row', gap: 8, minHeight: 44 },
  wide: { flexDirection: 'row', flexGrow: 0, flexShrink: 0, flexBasis: 'auto', alignSelf: 'stretch', gap: 8, minHeight: 44 },
  undo: { backgroundColor: theme.colors.surface },
  pass: { backgroundColor: theme.colors.accent },
  disabled: { opacity: 0.4 },
  btnText: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: theme.colors.primary },
  lastWord: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: theme.colors.primary, opacity: 0.7 },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  scoreLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  place: { fontFamily: theme.fontFamily.medium, fontSize: 12, width: 28 },
  scoreName: { fontFamily: theme.fontFamily.medium, fontSize: 14, maxWidth: 160 },
  scoreVal: { fontFamily: theme.fontFamily.bold, fontSize: 14 },
}));
