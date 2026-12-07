import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { usePro } from '@/context/ProContext';
import { theme } from '@/theme';
import { modalStyles } from './ui';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Game duration in minutes, measured from when the game screen opened. */
  getDurationMinutes: () => number;
}

export function EndGameModal({ isOpen, onClose, getDurationMinutes }: Props) {
  const { state, dispatch } = useGame();
  const { isPro, saveGame, settings } = usePro();
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);

  const sorted = [...state.players].sort((a, b) => b.score - a.score);
  const winner = sorted[0];

  const finish = (saveToHistory: boolean) => {
    if (busy) return;
    setBusy(true);
    if (saveToHistory) {
      const boardState: { letter: string; row: number; col: number }[] = [];
      state.board.forEach((row, r) =>
        row.forEach((tile, c) => {
          if (tile && typeof tile === 'object' && 'letter' in tile) boardState.push({ letter: tile.letter, row: r, col: c });
        }),
      );
      // Fire and forget: it never throws but can be slow, so don't hold the reset up.
      void saveGame({
        durationMinutes: getDurationMinutes(),
        players: state.players.map((p) => ({
          name: p.name,
          score: p.score,
          words: p.words.map((w, i) => ({ word: w.word, score: w.score, turn: i + 1 })),
        })),
        winner: winner?.name || null,
        totalTurns: state.players.reduce((sum, p) => sum + p.words.length, 0),
        settings: { ...settings, tileSet: state.tileSet ?? 'en' },
        boardState,
      });
    }
    setBusy(false);
    onClose();
    dispatch({ type: 'FULL_NEW_GAME' });
  };

  const rankLabel = (i: number) =>
    i === 0 ? <Ionicons name="trophy" size={16} color="#eab308" /> : (
      <Text style={styles.rank}>{i === 1 ? '2nd' : i === 2 ? '3rd' : i === 3 ? '4th' : `${i + 1}.`}</Text>
    );

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={modalStyles.backdrop} onPress={onClose}>
        <Pressable style={modalStyles.card} onPress={() => {}}>
          <View style={modalStyles.header}>
            <Text style={modalStyles.title}>{t.gameControls.endGame}</Text>
            <Text style={styles.sub}>{t.endGameModal.title}</Text>
          </View>
          <ScrollView contentContainerStyle={styles.body}>
            <View style={styles.winner}>
              <Ionicons name="trophy" size={40} color="#eab308" />
              <Text style={styles.winnerName}>{winner?.name || 'No winner'}</Text>
              <Text style={styles.winnerScore}>{winner?.score || 0} points</Text>
            </View>
            {sorted.map((p, i) => (
              <View key={p.id} style={[styles.row, { backgroundColor: i === 0 ? 'rgba(196,168,130,0.3)' : '#e8dfd2' }]}>
                <View style={styles.rowLeft}>
                  {rankLabel(i)}
                  <Text style={styles.name}>{p.name}</Text>
                </View>
                <Text style={styles.score}>{p.score}</Text>
              </View>
            ))}
            {isPro && (
              <View style={styles.proNote}>
                <Text style={styles.proNoteText}>Pro: This game will be saved to your history</Text>
              </View>
            )}
          </ScrollView>
          <View style={styles.footer}>
            <Pressable
              accessibilityRole="button"
              testID="end-game-confirm"
              disabled={busy}
              style={[modalStyles.primaryBtn, busy && { opacity: 0.5 }]}
              onPress={() => finish(true)}
            >
              <Text style={modalStyles.primaryBtnText}>
                {busy ? t.endGameModal.saving : isPro ? t.endGameModal.saveToHistory : t.gameControls.endGame}
              </Text>
            </Pressable>
            {isPro && (
              <Pressable accessibilityRole="button" style={styles.link} onPress={() => finish(false)}>
                <Text style={styles.linkText}>{t.endGameModal.dontSave}</Text>
              </Pressable>
            )}
            <Pressable accessibilityRole="button" style={styles.link} onPress={onClose}>
              <Text style={styles.linkText}>{t.common.cancel}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sub: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: 'rgba(245,240,232,0.7)' },
  body: { padding: 20, gap: 8 },
  winner: { alignItems: 'center', marginBottom: 8 },
  winnerName: { fontFamily: theme.fontFamily.bold, fontSize: 18, color: theme.colors.navy },
  winnerScore: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: 'rgba(30,58,95,0.6)' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 8, borderRadius: 4 },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  rank: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: '#9ca3af' },
  name: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: theme.colors.navy, flexShrink: 1 },
  score: { fontFamily: theme.fontFamily.bold, fontSize: 16, color: theme.colors.navy },
  proNote: { backgroundColor: theme.colors.cream2, borderRadius: 8, padding: 12, marginTop: 8 },
  proNoteText: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: 'rgba(30,58,95,0.7)', textAlign: 'center' },
  footer: { paddingHorizontal: 20, paddingBottom: 20, gap: 8 },
  link: { paddingVertical: 8, alignItems: 'center' },
  linkText: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: 'rgba(30,58,95,0.5)' },
});
