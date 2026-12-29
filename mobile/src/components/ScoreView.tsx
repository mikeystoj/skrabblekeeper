import { useState } from 'react';
import { Text, View } from 'react-native';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { makeStyles } from '@/context/ThemeContext';
import { EditWordModal } from './EditWordModal';
import { PlayerScoreCard } from './PlayerScoreCard';

export function ScoreView() {
  const styles = useStyles();
  const { state } = useGame();
  const { t } = useLanguage();
  const [editingWord, setEditingWord] = useState<string | null>(null);
  const sorted = [...state.players].sort((a, b) => b.score - a.score);
  const rank = new Map(sorted.map((p, i) => [p.id, i + 1]));

  return (
    <View style={styles.wrap}>
      {state.players.length === 0 ? (
        <Text style={styles.empty}>{t.scoreView.noWordsYet}</Text>
      ) : (
        <View style={styles.cards}>
          {state.players.map((p) => (
            <PlayerScoreCard
              key={p.id}
              player={p}
              isCurrentPlayer={p.id === state.currentPlayerId}
              rank={rank.get(p.id) || 0}
              onEditWord={setEditingWord}
            />
          ))}
        </View>
      )}
      {state.players.length > 0 && (
        <View style={styles.summary}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{state.players.reduce((s, p) => s + p.score, 0)}</Text>
            <Text style={styles.statLabel}>{t.scoreView.totalScore}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{state.players.reduce((s, p) => s + p.words.length, 0)}</Text>
            <Text style={styles.statLabel}>{t.scoreView.words}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue} numberOfLines={1}>{sorted[0]?.name || '-'}</Text>
            <Text style={styles.statLabel}>Leader</Text>
          </View>
        </View>
      )}
      <EditWordModal wordId={editingWord} onClose={() => setEditingWord(null)} />
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  wrap: { padding: 12, backgroundColor: theme.colors.background, borderRadius: 6 },
  empty: { fontFamily: theme.fontFamily.regular, textAlign: 'center', color: theme.colors.primary, opacity: 0.6, paddingVertical: 32 },
  cards: { gap: 16 },
  summary: { flexDirection: 'row', marginTop: 16, padding: 12, backgroundColor: theme.colors.surface, borderRadius: 8 },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: theme.fontFamily.bold, fontSize: 20, color: theme.colors.primary },
  statLabel: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: theme.colors.primary, opacity: 0.7 },
}));
