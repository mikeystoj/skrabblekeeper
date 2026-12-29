import { forwardRef, type ComponentRef } from 'react';
import { Text, View } from 'react-native';
import type { GameState } from '@shared/types';
import { useLanguage } from '@/context/LanguageContext';
import { makeStyles } from '@/context/ThemeContext';
import { alpha } from '@/theme';
import { Logo } from './Logo';
import { MiniBoard } from './MiniBoard';

export type ScoreImageFormat = 'story' | 'grid';

// Laid out at a third of the final size, which is about how many pixels a phone draws per point.
// The grid is 3:4 because that is the shape of Instagram's profile grid, so nothing is cropped.
export const SCORE_IMAGE_SIZE: Record<ScoreImageFormat, { width: number; height: number }> = {
  story: { width: 360, height: 640 },
  grid: { width: 360, height: 480 },
};
export const SCORE_IMAGE_SCALE = 3;

/** The picture people share at the end of a game. */
export const ScoreImage = forwardRef<ComponentRef<typeof View>, { state: GameState; format: ScoreImageFormat }>(function ScoreImage(
  { state, format },
  ref,
) {
  const styles = useStyles();
  const { t } = useLanguage();
  const ranked = [...state.players].sort((a, b) => b.score - a.score);
  const top = ranked[0]?.score ?? 0;
  const tie = ranked.filter((p) => p.score === top).length > 1;
  const tiles = state.board.flatMap((row, r) => row.flatMap((tile, c) => (tile ? [{ letter: tile.letter, row: r, col: c }] : [])));
  const story = format === 'story';

  const title = (
    <Text style={[styles.title, !story && styles.titleGrid]} numberOfLines={2} adjustsFontSizeToFit>
      {tie ? t.app.shareTie : t.app.shareWins.replace('{name}', ranked[0]?.name ?? '')}
    </Text>
  );

  return (
    // collapsable: Android drops views it thinks do nothing, and then there is nothing to capture.
    // Instagram covers the top and bottom of a story with its own buttons, so that space stays clear.
    <View ref={ref} collapsable={false} style={[styles.image, SCORE_IMAGE_SIZE[format], story ? styles.story : styles.grid]}>
      {story ? (
        <>
          <Logo width={150} light />
          {title}
        </>
      ) : (
        <View style={styles.gridTop}>
          <Logo width={112} light />
          {title}
        </View>
      )}
      <View style={styles.boardFrame}>
        <MiniBoard boardState={tiles} width={story ? 288 : 280} />
      </View>
      <View style={styles.scores}>
        {ranked.map((p) => (
          <View key={p.id} style={[styles.score, p.score === top && styles.winner]}>
            <Text style={[styles.name, p.score === top && styles.winnerText]} numberOfLines={1}>{p.name}</Text>
            <Text style={[styles.points, p.score === top && styles.winnerText]}>{p.score}</Text>
          </View>
        ))}
      </View>
      {story && <Text style={styles.site}>skrabblekeeper.com</Text>}
    </View>
  );
});

const useStyles = makeStyles((theme) => ({
  image: { backgroundColor: theme.colors.primary, alignItems: 'center', overflow: 'hidden' },
  story: { justifyContent: 'center', gap: 12, paddingBottom: 24 },
  grid: { justifyContent: 'center', gap: 12 },
  gridTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: 300, gap: 12 },
  title: { fontFamily: theme.fontFamily.bold, fontSize: 26, color: theme.colors.onPrimary, textAlign: 'center', maxWidth: 310 },
  titleGrid: { fontSize: 22, flex: 1, textAlign: 'right' },
  boardFrame: { borderWidth: 2, borderColor: theme.colors.accent, borderRadius: 9, padding: 2 },
  scores: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, width: 300 },
  score: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6, width: 147, height: 34,
    paddingHorizontal: 10, borderRadius: 6, backgroundColor: alpha(theme.colors.onPrimary, 0.14),
  },
  winner: { backgroundColor: theme.colors.accent },
  name: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: theme.colors.onPrimary, flexShrink: 1 },
  points: { fontFamily: theme.fontFamily.bold, fontSize: 18, color: theme.colors.onPrimary },
  winnerText: { color: theme.colors.primary },
  site: { fontFamily: theme.fontFamily.medium, fontSize: 13, color: alpha(theme.colors.onPrimary, 0.75) },
}));
