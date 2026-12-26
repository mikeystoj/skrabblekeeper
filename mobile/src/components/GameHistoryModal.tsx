import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLanguage } from '@/context/LanguageContext';
import { usePro, type GameHistoryEntry } from '@/context/ProContext';
import { theme } from '@/theme';
import { MiniBoard } from './MiniBoard';
import { modalStyles } from './ui';

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDuration(minutes: number | null): string {
  if (!minutes) return '-';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

function GameCard({ game }: { game: GameHistoryEntry }) {
  const sortedPlayers = [...game.players].sort((a, b) => b.score - a.score);
  const winner = sortedPlayers[0];
  const hasBoard = !!game.boardState && game.boardState.length > 0;
  const meta = [game.totalTurns ? `${game.totalTurns} turns` : '', game.durationMinutes ? formatDuration(game.durationMinutes) : '']
    .filter(Boolean)
    .join(' • ');
  const topWords = winner ? [...winner.words].sort((a, b) => b.score - a.score).slice(0, 5) : [];

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.flex}>
          <Text style={styles.date}>{formatDate(game.playedAt)}</Text>
          {!!meta && <Text style={styles.meta}>{meta}</Text>}
        </View>
        {!!game.settings?.languages?.length && (
          <View style={styles.tags}>
            {game.settings.languages.slice(0, 3).map((lang) => (
              <Text key={lang} style={styles.tag}>
                {lang.toUpperCase()}
              </Text>
            ))}
          </View>
        )}
      </View>

      <View style={styles.cardBody}>
        {sortedPlayers.map((player, index) => (
          <View key={index} style={[styles.playerRow, index === 0 && styles.winnerRow]}>
            <View style={styles.playerName}>
              {index === 0 && <Ionicons name="trophy-outline" size={16} color="#eab308" />}
              <Text style={[styles.text, index === 0 && styles.bold]} numberOfLines={1}>
                {player.name}
              </Text>
            </View>
            <View style={styles.playerStats}>
              <Text style={styles.meta}>{player.words.length} words</Text>
              <Text style={[styles.score, index !== 0 && { color: 'rgba(30,58,95,0.7)' }]}>{player.score}</Text>
            </View>
          </View>
        ))}

        {hasBoard && (
          <View style={styles.boardWrap}>
            <MiniBoard boardState={game.boardState} />
          </View>
        )}

        {topWords.length > 0 && (
          <View style={styles.topWords}>
            <Text style={[styles.meta, { marginBottom: 4 }]}>Top words by {winner.name}:</Text>
            <View style={styles.tags}>
              {topWords.map((word, i) => (
                <Text key={i} style={styles.tag}>
                  {word.word} ({word.score})
                </Text>
              ))}
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

// Port of the web GameHistory: last 50 games from Supabase, with stats and cards.
export function GameHistoryModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { isPro, gameHistory, isLoadingHistory, loadGameHistory } = usePro();
  const { t } = useLanguage();

  useEffect(() => {
    if (isOpen && isPro) void loadGameHistory();
  }, [isOpen, isPro, loadGameHistory]);

  if (!isPro) {
    return (
      <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
        <Pressable style={modalStyles.backdrop} onPress={onClose}>
          <Pressable style={[modalStyles.card, styles.lockedCard]} onPress={() => {}}>
            <Text style={styles.text}>Pro features require an active license.</Text>
            <Pressable accessibilityRole="button" style={[modalStyles.primaryBtn, styles.lockedBtn]} onPress={onClose}>
              <Text style={modalStyles.primaryBtnText}>{t.common.close}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    );
  }

  const totalGames = gameHistory.length;
  const avgScore =
    totalGames > 0
      ? Math.round(
          gameHistory.reduce((acc, game) => acc + Math.max(0, ...game.players.map((p) => p.score)), 0) / totalGames,
        )
      : 0;

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={modalStyles.backdrop} onPress={onClose}>
        <Pressable style={[modalStyles.card, styles.historyCard]} onPress={() => {}}>
          <View style={modalStyles.header}>
            <Text style={modalStyles.title}>{t.gameHistory.title}</Text>
            <Text style={styles.subtitle}>
              {t.gameHistory.noGames.split(' ')[0]} {t.gameHistory.players.toLowerCase()}
            </Text>
          </View>

          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{totalGames}</Text>
              <Text style={styles.meta}>{t.gameHistory.players}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{avgScore}</Text>
              <Text style={styles.meta}>Avg High Score</Text>
            </View>
          </View>

          {isLoadingHistory ? (
            <View style={styles.center}>
              <ActivityIndicator color={theme.colors.navy} />
              <Text style={styles.meta}>{t.common.loading}</Text>
            </View>
          ) : gameHistory.length === 0 ? (
            <View style={styles.center}>
              <Ionicons name="bar-chart-outline" size={48} color="rgba(30,58,95,0.3)" />
              <Text style={[styles.text, styles.medium]}>{t.gameHistory.noGames}</Text>
            </View>
          ) : (
            <FlatList
              style={styles.list}
              contentContainerStyle={styles.listContent}
              data={gameHistory}
              keyExtractor={(g) => g.id}
              renderItem={({ item }) => <GameCard game={item} />}
              initialNumToRender={5}
            />
          )}

          <View style={styles.footer}>
            <Pressable accessibilityRole="button" style={modalStyles.primaryBtn} onPress={onClose}>
              <Text style={modalStyles.primaryBtnText}>{t.common.close}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const navy = theme.colors.navy;
const styles = StyleSheet.create({
  flex: { flex: 1 },
  lockedCard: { padding: 24, alignItems: 'center' },
  lockedBtn: { marginTop: 16, paddingHorizontal: 16 },
  historyCard: { flexShrink: 1 },
  subtitle: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: 'rgba(245,240,232,0.7)' },
  stats: {
    flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 14, backgroundColor: theme.colors.cream2,
    borderBottomWidth: 1, borderBottomColor: '#e8dfd2',
  },
  stat: { alignItems: 'center' },
  statValue: { fontFamily: theme.fontFamily.bold, fontSize: 24, color: navy },
  center: { alignItems: 'center', paddingVertical: 32, gap: 8 },
  list: { flexGrow: 0, flexShrink: 1 },
  listContent: { padding: 16, gap: 12 },
  card: { backgroundColor: theme.colors.white, borderRadius: 8, borderWidth: 1, borderColor: '#e8dfd2', overflow: 'hidden' },
  cardHeader: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10,
    backgroundColor: theme.colors.cream2, borderBottomWidth: 1, borderBottomColor: '#e8dfd2', gap: 8,
  },
  date: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: navy },
  meta: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: 'rgba(30,58,95,0.5)' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  tag: {
    fontFamily: theme.fontFamily.regular, fontSize: 12, color: navy, backgroundColor: '#e8dfd2',
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, overflow: 'hidden',
  },
  cardBody: { padding: 14, gap: 6 },
  playerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 8, borderRadius: 4 },
  winnerRow: { backgroundColor: 'rgba(196,168,130,0.2)' },
  playerName: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  playerStats: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: navy },
  bold: { fontFamily: theme.fontFamily.bold },
  medium: { fontFamily: theme.fontFamily.medium },
  score: { fontFamily: theme.fontFamily.bold, fontSize: 15, color: navy },
  boardWrap: { alignItems: 'center', marginTop: 6 },
  topWords: { marginTop: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#e8dfd2' },
  footer: { paddingHorizontal: 20, paddingVertical: 14 },
});
