import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { Player } from '@shared/types';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { alpha } from '@/theme';

interface Props {
  player: Player;
  isCurrentPlayer: boolean;
  rank: number;
  onEditWord: (wordId: string) => void;
}

export function PlayerScoreCard({ player, isCurrentPlayer, rank, onEditWord }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const { dispatch } = useGame();
  const { t } = useLanguage();
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(player.name);

  const save = () => {
    if (editName.trim() && editName !== player.name) {
      dispatch({ type: 'UPDATE_PLAYER_NAME', playerId: player.id, name: editName.trim() });
    }
    setIsEditing(false);
  };
  const cancel = () => {
    setEditName(player.name);
    setIsEditing(false);
  };

  // The current player's header is dark, so everything on it switches to light
  const onHeader = isCurrentPlayer ? theme.colors.onPrimary : theme.colors.primary;
  const rankFill =
    rank !== 1 ? theme.colors.background : isCurrentPlayer ? theme.colors.accent : theme.colors.primary;
  const rankColor = rank === 1 && !isCurrentPlayer ? theme.colors.onPrimary : theme.colors.primary;

  return (
    <View style={[styles.card, isCurrentPlayer && styles.current]}>
      <View style={[styles.header, isCurrentPlayer && { backgroundColor: theme.colors.primary }]}>
        <View style={styles.left}>
          <View style={[styles.rank, { backgroundColor: rankFill }]}>
            <Text style={[styles.rankText, { color: rankColor }]}>{rank}</Text>
          </View>
          {isEditing ? (
            <TextInput
              testID="edit-name-input"
              value={editName}
              onChangeText={setEditName}
              onSubmitEditing={save}
              autoFocus
              style={styles.input}
            />
          ) : (
            <>
              <Text style={[styles.name, { color: onHeader }]} numberOfLines={1}>{player.name}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Edit player" hitSlop={8} onPress={() => setIsEditing(true)}>
                <Ionicons name="create-outline" size={16} color={alpha(onHeader, 0.7)} />
              </Pressable>
              {isCurrentPlayer && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{t.scoreView.currentPlayer}</Text>
                </View>
              )}
            </>
          )}
        </View>
        <Text style={[styles.score, { color: onHeader }]}>{player.score}</Text>
      </View>

      {isEditing && (
        <View style={styles.editRow}>
          <Pressable accessibilityRole="button" style={[styles.editBtn, { backgroundColor: theme.colors.primary }]} onPress={save}>
            <Text style={[styles.editBtnText, { color: theme.colors.onPrimary }]}>{t.common.save}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={[styles.editBtn, { backgroundColor: theme.colors.surface }]} onPress={cancel}>
            <Text style={[styles.editBtnText, { color: theme.colors.primary }]}>{t.common.cancel}</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.history}>
        <Text style={styles.historyTitle}>
          {t.scoreView.words} ({player.words.length})
        </Text>
        {player.words.length === 0 ? (
          <Text style={styles.empty}>{t.scoreView.noWordsYet}</Text>
        ) : (
          player.words
            .slice()
            .reverse()
            .map((word, i) => {
              const hasBreakdown = !!word.breakdown && word.breakdown.length > 1;
              const isMulti = word.word.includes(' + ');
              const parts = isMulti ? word.word.split(' + ') : [word.word];
              return (
                <Pressable
                  key={word.id}
                  testID={`word-${word.word}`}
                  accessibilityRole="button"
                  accessibilityHint={t.app.editWord}
                  style={({ pressed }) => [styles.wordRow, i > 0 && styles.divider, pressed && { opacity: 0.6 }]}
                  onPress={() => onEditWord(word.id)}
                >
                  <View style={styles.wordTop}>
                    <Text style={styles.word}>{hasBreakdown ? word.breakdown![0].word : parts[0]}</Text>
                    <View style={styles.wordEnd}>
                      <Text style={styles.word}>+{word.score}</Text>
                      <Ionicons name="pencil" size={12} color={alpha(theme.colors.primary, 0.45)} />
                    </View>
                  </View>
                  {hasBreakdown && (
                    <View style={styles.chips}>
                      <Text style={styles.chipLabel}>breakdown:</Text>
                      {word.breakdown!.map((item, idx) => (
                        <View key={idx} style={styles.chip}>
                          <Text style={styles.chipText}>
                            {item.word} <Text style={styles.chipBold}>+{item.score}</Text>
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                  {!hasBreakdown && isMulti && parts.length > 1 && (
                    <Text style={styles.also}>also formed: {parts.slice(1).join(', ')}</Text>
                  )}
                </Pressable>
              );
            })
        )}
      </View>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  card: { borderRadius: 10, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: '#fff', overflow: 'hidden' },
  current: { borderWidth: 2, borderColor: theme.colors.primary },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: theme.colors.surface },
  left: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  rank: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rankText: { fontFamily: theme.fontFamily.bold, fontSize: 12 },
  name: { fontFamily: theme.fontFamily.bold, fontSize: 16, flexShrink: 1 },
  input: { fontFamily: theme.fontFamily.bold, fontSize: 14, color: theme.colors.primary, backgroundColor: '#fff', borderWidth: 1, borderColor: theme.colors.border, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4, minWidth: 112 },
  badge: { backgroundColor: theme.colors.surface, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: theme.colors.primary, opacity: 0.7 },
  score: { fontFamily: theme.fontFamily.bold, fontSize: 24 },
  editRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingTop: 10 },
  editBtn: { flex: 1, paddingVertical: 6, borderRadius: 4, alignItems: 'center' },
  editBtnText: { fontFamily: theme.fontFamily.medium, fontSize: 14 },
  history: { paddingHorizontal: 12, paddingVertical: 10 },
  historyTitle: { fontFamily: theme.fontFamily.medium, fontSize: 12, color: theme.colors.primary, opacity: 0.7, marginBottom: 4 },
  empty: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: theme.colors.primary, opacity: 0.5, fontStyle: 'italic' },
  wordRow: { minHeight: 40, justifyContent: 'center', paddingVertical: 8 },
  wordEnd: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  divider: { borderTopWidth: 1, borderTopColor: alpha(theme.colors.border, 0.6) },
  wordTop: { flexDirection: 'row', justifyContent: 'space-between' },
  word: { fontFamily: theme.fontFamily.bold, fontSize: 14, color: theme.colors.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, alignItems: 'center', marginTop: 4, paddingTop: 4, borderTopWidth: 1, borderTopColor: alpha(theme.colors.border, 0.5) },
  chipLabel: { fontFamily: theme.fontFamily.regular, fontSize: 10, color: alpha(theme.colors.primary, 0.5), fontStyle: 'italic' },
  chip: { backgroundColor: alpha(theme.colors.border, 0.6), borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  chipText: { fontFamily: theme.fontFamily.regular, fontSize: 10, color: alpha(theme.colors.primary, 0.8) },
  chipBold: { fontFamily: theme.fontFamily.bold },
  also: { marginTop: 4, fontFamily: theme.fontFamily.regular, fontSize: 10, color: alpha(theme.colors.primary, 0.6), fontStyle: 'italic' },
}));
