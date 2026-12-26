import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Player } from '@shared/types';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { theme } from '@/theme';

interface Props {
  player: Player;
  isCurrentPlayer: boolean;
  rank: number;
}

export function PlayerScoreCard({ player, isCurrentPlayer, rank }: Props) {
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

  return (
    <View style={[styles.card, isCurrentPlayer ? styles.current : { backgroundColor: theme.colors.cream }]}>
      <View style={styles.header}>
        <View style={styles.left}>
          <View style={[styles.rank, { backgroundColor: rank === 1 ? theme.colors.navy : '#e8dfd2' }]}>
            <Text style={[styles.rankText, { color: rank === 1 ? theme.colors.cream2 : theme.colors.navy }]}>{rank}</Text>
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
              <Text style={styles.name} numberOfLines={1}>{player.name}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Edit player" hitSlop={8} onPress={() => setIsEditing(true)}>
                <Ionicons name="create-outline" size={16} color="rgba(30,58,95,0.6)" />
              </Pressable>
              {isCurrentPlayer && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{t.scoreView.currentPlayer}</Text>
                </View>
              )}
            </>
          )}
        </View>
        <Text style={styles.score}>{player.score}</Text>
      </View>

      {isEditing && (
        <View style={styles.editRow}>
          <Pressable accessibilityRole="button" style={[styles.editBtn, { backgroundColor: theme.colors.navy }]} onPress={save}>
            <Text style={[styles.editBtnText, { color: theme.colors.cream2 }]}>{t.common.save}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={[styles.editBtn, { backgroundColor: '#e8dfd2' }]} onPress={cancel}>
            <Text style={[styles.editBtnText, { color: theme.colors.navy }]}>{t.common.cancel}</Text>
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
            .map((word) => {
              const hasBreakdown = !!word.breakdown && word.breakdown.length > 1;
              const isMulti = word.word.includes(' + ');
              const parts = isMulti ? word.word.split(' + ') : [word.word];
              return (
                <View key={word.id} style={styles.wordRow}>
                  <View style={styles.wordTop}>
                    <Text style={styles.word}>{hasBreakdown ? word.breakdown![0].word : parts[0]}</Text>
                    <Text style={styles.word}>+{word.score}</Text>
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
                </View>
              );
            })
        )}
      </View>
    </View>
  );
}

const navy = theme.colors.navy;
const styles = StyleSheet.create({
  card: { borderRadius: 8, padding: 12 },
  current: { backgroundColor: '#d4c4a8', borderWidth: 2, borderColor: navy },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  left: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  rank: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rankText: { fontFamily: theme.fontFamily.bold, fontSize: 12 },
  name: { fontFamily: theme.fontFamily.bold, fontSize: 16, color: navy, flexShrink: 1 },
  input: { fontFamily: theme.fontFamily.bold, fontSize: 14, color: navy, backgroundColor: '#fff', borderWidth: 1, borderColor: '#d4c4a8', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4, minWidth: 112 },
  badge: { backgroundColor: '#e8dfd2', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: navy, opacity: 0.7 },
  score: { fontFamily: theme.fontFamily.bold, fontSize: 24, color: navy },
  editRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  editBtn: { flex: 1, paddingVertical: 6, borderRadius: 4, alignItems: 'center' },
  editBtnText: { fontFamily: theme.fontFamily.medium, fontSize: 14 },
  history: { borderTopWidth: 1, borderTopColor: '#d4c4a8', paddingTop: 8, gap: 4 },
  historyTitle: { fontFamily: theme.fontFamily.medium, fontSize: 12, color: navy, opacity: 0.7, marginBottom: 4 },
  empty: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: navy, opacity: 0.5, fontStyle: 'italic' },
  wordRow: { backgroundColor: '#e8dfd2', borderRadius: 4, paddingVertical: 6, paddingHorizontal: 8 },
  wordTop: { flexDirection: 'row', justifyContent: 'space-between' },
  word: { fontFamily: theme.fontFamily.bold, fontSize: 12, color: navy },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, alignItems: 'center', marginTop: 4, paddingTop: 4, borderTopWidth: 1, borderTopColor: 'rgba(212,196,168,0.5)' },
  chipLabel: { fontFamily: theme.fontFamily.regular, fontSize: 10, color: 'rgba(30,58,95,0.5)', fontStyle: 'italic' },
  chip: { backgroundColor: 'rgba(212,196,168,0.6)', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  chipText: { fontFamily: theme.fontFamily.regular, fontSize: 10, color: 'rgba(30,58,95,0.8)' },
  chipBold: { fontFamily: theme.fontFamily.bold },
  also: { marginTop: 4, fontFamily: theme.fontFamily.regular, fontSize: 10, color: 'rgba(30,58,95,0.6)', fontStyle: 'italic' },
});
