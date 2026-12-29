import { memo } from 'react';
import { Text, View } from 'react-native';
import { BOARD_LAYOUT } from '@shared/constants';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { alpha } from '@/theme';

type Tile = { letter: string; row: number; col: number };

const SIZE = 15;
const GAP = 1;
const PAD = 6;

// Read-only 15×15 board for Game History, matching the main board palette.
export const MiniBoard = memo(function MiniBoard({ boardState, width = 180 }: { boardState: Tile[] | null; width?: number }) {
  const theme = useTheme();
  const styles = useStyles();
  if (!boardState || boardState.length === 0) {
    return <Text style={styles.empty}>No board data available</Text>;
  }

  const grid: (string | null)[][] = Array.from({ length: SIZE }, () => Array<string | null>(SIZE).fill(null));
  for (const tile of boardState) {
    if (tile.row >= 0 && tile.row < SIZE && tile.col >= 0 && tile.col < SIZE) {
      grid[tile.row][tile.col] = tile.letter;
    }
  }

  const cell = Math.floor((width - PAD * 2 - GAP * (SIZE - 1)) / SIZE);
  const boardWidth = cell * SIZE + GAP * (SIZE - 1) + PAD * 2;

  return (
    <View style={[styles.board, { width: boardWidth, padding: PAD }]} testID="mini-board">
      {grid.map((row, r) => (
        <View key={r} style={[styles.row, r > 0 && { marginTop: GAP }]}>
          {row.map((letter, c) => {
            const m = BOARD_LAYOUT[r]?.[c];
            const bg = letter ? theme.tile.placed.bg : (m ? theme.multiplier[m] : theme.multiplier.default).bg;
            return (
              <View key={c} style={[styles.cell, { width: cell, height: cell, backgroundColor: bg }, c > 0 && { marginLeft: GAP }]}>
                {letter ? (
                  <Text style={[styles.letter, { fontSize: Math.max(5, cell * 0.6) }]}>{letter.toUpperCase()}</Text>
                ) : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
});

const useStyles = makeStyles((theme) => ({
  board: { backgroundColor: theme.colors.primary, borderRadius: 6 },
  row: { flexDirection: 'row' },
  cell: { borderRadius: 1, alignItems: 'center', justifyContent: 'center' },
  letter: { fontFamily: theme.fontFamily.bold, color: theme.colors.primary, includeFontPadding: false },
  empty: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: alpha(theme.colors.primary, 0.4), textAlign: 'center', paddingVertical: 16 },
}));
