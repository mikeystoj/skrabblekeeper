import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLanguage } from '@/context/LanguageContext';
import { usePro, type GameHistoryEntry } from '@/context/ProContext';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { alpha } from '@/theme';
import { MiniBoard } from './MiniBoard';
import { ShareScores } from './ShareScores';
import { SlidePage } from './SlidePage';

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

function GameCard({ game, onShare }: { game: GameHistoryEntry; onShare: () => void }) {
  const { t } = useLanguage();
  const theme = useTheme();
  const styles = useStyles();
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
              <Text style={[styles.score, index !== 0 && { color: alpha(theme.colors.primary, 0.7) }]}>{player.score}</Text>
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

        {hasBoard && (
          <Pressable accessibilityRole="button" style={styles.share} onPress={onShare}>
            <Ionicons name="share-social-outline" size={18} color={theme.colors.primary} />
            <Text style={styles.shareText}>{t.app.shareImage}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

// Port of the web GameHistory: last 50 games from our server, with stats and cards.
export function GameHistoryPage({ onClose }: { onClose: () => void }) {
  const theme = useTheme();
  const styles = useStyles();
  const { isPro, gameHistory, isLoadingHistory, loadGameHistory } = usePro();
  const { t } = useLanguage();
  const [sharing, setSharing] = useState<GameHistoryEntry | null>(null);

  useEffect(() => {
    if (isPro) void loadGameHistory();
  }, [isPro, loadGameHistory]);

  const totalGames = gameHistory.length;
  const avgScore =
    totalGames > 0
      ? Math.round(
          gameHistory.reduce((acc, game) => acc + Math.max(0, ...game.players.map((p) => p.score)), 0) / totalGames,
        )
      : 0;

  const history = (
    <SlidePage title={t.gameHistory.title} onBack={onClose} scroll={false}>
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
          <ActivityIndicator color={theme.colors.primary} />
          <Text style={styles.meta}>{t.common.loading}</Text>
        </View>
      ) : gameHistory.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="bar-chart-outline" size={48} color={alpha(theme.colors.primary, 0.3)} />
          <Text style={[styles.text, styles.medium]}>{t.gameHistory.noGames}</Text>
        </View>
      ) : (
        <FlatList
          style={styles.list}
          contentContainerStyle={styles.listContent}
          data={gameHistory}
          keyExtractor={(g) => g.id}
          renderItem={({ item }) => <GameCard game={item} onShare={() => setSharing(item)} />}
          initialNumToRender={5}
        />
      )}
    </SlidePage>
  );

  // Laid over the list, so the list keeps its place. Not a Modal: the menu already is one, and
  // iOS has trouble with two.
  return (
    <View style={styles.flex}>
      <View style={styles.flex} accessibilityElementsHidden={!!sharing} importantForAccessibility={sharing ? 'no-hide-descendants' : 'auto'}>
        {history}
      </View>
      {sharing && (
        <View style={StyleSheet.absoluteFill}>
          <SlidePage title={t.app.shareImage} subtitle={formatDate(sharing.playedAt)} onBack={() => setSharing(null)}>
            <ShareScores players={sharing.players} tiles={sharing.boardState ?? []} onBack={() => setSharing(null)} />
          </SlidePage>
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  flex: { flex: 1 },
  stats: {
    flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 14, backgroundColor: theme.colors.onPrimary,
    borderBottomWidth: 1, borderBottomColor: theme.colors.surface,
  },
  stat: { alignItems: 'center' },
  statValue: { fontFamily: theme.fontFamily.bold, fontSize: 24, color: theme.colors.primary },
  center: { alignItems: 'center', paddingVertical: 32, gap: 8 },
  list: { flex: 1 },
  listContent: { padding: 16, gap: 12 },
  card: { backgroundColor: theme.colors.white, borderRadius: 8, borderWidth: 1, borderColor: theme.colors.surface, overflow: 'hidden' },
  cardHeader: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10,
    backgroundColor: theme.colors.onPrimary, borderBottomWidth: 1, borderBottomColor: theme.colors.surface, gap: 8,
  },
  date: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: theme.colors.primary },
  meta: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: alpha(theme.colors.primary, 0.5) },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  tag: {
    fontFamily: theme.fontFamily.regular, fontSize: 12, color: theme.colors.primary, backgroundColor: theme.colors.surface,
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, overflow: 'hidden',
  },
  cardBody: { padding: 14, gap: 6 },
  playerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 8, borderRadius: 4 },
  winnerRow: { backgroundColor: alpha(theme.colors.accent, 0.2) },
  playerName: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  playerStats: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: theme.colors.primary },
  bold: { fontFamily: theme.fontFamily.bold },
  medium: { fontFamily: theme.fontFamily.medium },
  score: { fontFamily: theme.fontFamily.bold, fontSize: 15, color: theme.colors.primary },
  boardWrap: { alignItems: 'center', marginTop: 6 },
  share: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12,
    borderWidth: 1, borderColor: theme.colors.border, borderRadius: 8, marginTop: 8,
  },
  shareText: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: theme.colors.primary, flexShrink: 1 },
  topWords: { marginTop: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.colors.surface },
}));
