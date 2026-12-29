import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { usePro } from '@/context/ProContext';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { alpha } from '@/theme';
import { EmailSummary } from './EmailSummary';
import { ShareScores } from './ShareScores';
import { useModalStyles } from './ui';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Game duration in minutes, measured from when the game screen opened. */
  getDurationMinutes: () => number;
}

export function EndGameModal({ isOpen, onClose, getDurationMinutes }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const modalStyles = useModalStyles();
  const { state, dispatch } = useGame();
  const { isPro, saveGame, settings } = usePro();
  const { t } = useLanguage();
  const [emailing, setEmailing] = useState(false);
  const [sharing, setSharing] = useState(false);

  const close = () => {
    setEmailing(false);
    setSharing(false);
    onClose();
  };

  const sorted = [...state.players].sort((a, b) => b.score - a.score);
  const winner = sorted[0];

  const finish = (saveToHistory: boolean, next: 'FULL_NEW_GAME' | 'NEW_GAME' = 'FULL_NEW_GAME') => {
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
    close();
    dispatch({ type: next });
  };

  const rankLabel = (i: number) =>
    i === 0 ? <Ionicons name="trophy" size={16} color="#eab308" /> : (
      <Text style={styles.rank}>{i === 1 ? '2nd' : i === 2 ? '3rd' : i === 3 ? '4th' : `${i + 1}.`}</Text>
    );

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Pressable style={modalStyles.backdrop} onPress={close}>
        <Pressable style={modalStyles.card} onPress={() => {}}>
          <View style={modalStyles.header}>
            <Text style={modalStyles.title}>{t.gameControls.endGame}</Text>
            <Text style={styles.sub}>{t.endGameModal.title}</Text>
          </View>
          {sharing ? (
            <ShareScores onBack={() => setSharing(false)} />
          ) : (
            <>
              <ScrollView style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
                {!emailing && (
                  <>
                    <View style={styles.winner}>
                      <Ionicons name="trophy" size={40} color="#eab308" />
                      <Text style={styles.winnerName}>{winner?.name || 'No winner'}</Text>
                      <Text style={styles.winnerScore}>{winner?.score || 0} points</Text>
                    </View>
                    {sorted.map((p, i) => (
                      <View key={p.id} style={[styles.row, { backgroundColor: i === 0 ? alpha(theme.colors.accent, 0.3) : theme.colors.surface }]}>
                        <View style={styles.rowLeft}>
                          {rankLabel(i)}
                          <Text style={styles.name}>{p.name}</Text>
                        </View>
                        <Text style={styles.score}>{p.score}</Text>
                      </View>
                    ))}
                  </>
                )}
                {!emailing && (
                  <Pressable accessibilityRole="button" style={styles.share} onPress={() => setSharing(true)}>
                    <Ionicons name="share-social-outline" size={18} color={theme.colors.primary} />
                    <Text style={styles.shareText}>{t.app.shareImage}</Text>
                  </Pressable>
                )}
                {!isPro && <EmailSummary getDurationMinutes={getDurationMinutes} onFormToggle={setEmailing} />}
                {isPro && (
                  <View style={styles.proNote}>
                    <Text style={styles.proNoteText}>Pro: This game will be saved to your history</Text>
                  </View>
                )}
              </ScrollView>
              <View style={styles.footer}>
                <Pressable
                  accessibilityRole="button"
                  testID="rematch"
                  style={[modalStyles.primaryBtn, styles.rematch]}
                  onPress={() => finish(true, 'NEW_GAME')}
                >
                  <Ionicons name="refresh" size={18} color={theme.colors.primary} />
                  <Text style={[modalStyles.primaryBtnText, { color: theme.colors.primary }]}>{t.app.rematch}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  testID="end-game-confirm"
                  style={modalStyles.primaryBtn}
                  onPress={() => finish(true)}
                >
                  <Text style={modalStyles.primaryBtnText}>
                    {isPro ? t.endGameModal.saveToHistory : t.gameControls.endGame}
                  </Text>
                </Pressable>
                {isPro && (
                  <Pressable accessibilityRole="button" style={styles.link} onPress={() => finish(false)}>
                    <Text style={styles.linkText}>{t.endGameModal.dontSave}</Text>
                  </Pressable>
                )}
                <Pressable accessibilityRole="button" style={styles.link} onPress={close}>
                  <Text style={styles.linkText}>{t.common.cancel}</Text>
                </Pressable>
              </View>
            </>
          )}
        </Pressable>
      </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles((theme) => ({
  sub: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: alpha(theme.colors.onPrimary, 0.7) },
  scroll: { flexGrow: 0, flexShrink: 1 },
  body: { padding: 20, gap: 8 },
  winner: { alignItems: 'center', marginBottom: 8 },
  winnerName: { fontFamily: theme.fontFamily.bold, fontSize: 18, color: theme.colors.primary },
  winnerScore: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: alpha(theme.colors.primary, 0.6) },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 8, borderRadius: 4 },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  rank: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: '#9ca3af' },
  name: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: theme.colors.primary, flexShrink: 1 },
  score: { fontFamily: theme.fontFamily.bold, fontSize: 16, color: theme.colors.primary },
  proNote: { backgroundColor: theme.colors.onPrimary, borderRadius: 8, padding: 12, marginTop: 8 },
  proNoteText: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: alpha(theme.colors.primary, 0.7), textAlign: 'center' },
  footer: { paddingHorizontal: 20, paddingBottom: 20, gap: 8 },
  rematch: { flexDirection: 'row', justifyContent: 'center', gap: 8, backgroundColor: theme.colors.accent },
  share: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12,
    borderWidth: 1, borderColor: theme.colors.border, borderRadius: 8, marginTop: 8,
  },
  shareText: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: theme.colors.primary, flexShrink: 1 },
  link: { paddingVertical: 8, alignItems: 'center' },
  linkText: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: alpha(theme.colors.primary, 0.5) },
}));
