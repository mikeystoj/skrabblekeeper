import { memo } from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';
import { BOARD_LAYOUT } from '@shared/constants';
import { isBlankTile } from '@shared/scoring';
import type { PlacedTile } from '@shared/types';
import { makeStyles, useTheme } from '@/context/ThemeContext';

// Port of src/components/BoardSquare.tsx. The letter value function is passed in
// (instead of calling useLetterValues in each of the 225 squares).
interface BoardSquareProps {
  row: number;
  col: number;
  size: number;
  tile: PlacedTile | null;
  pendingTile: PlacedTile | null;
  previewLetter?: string;
  isPreview?: boolean;
  isSelectable: boolean;
  getValue: (letter: string) => number;
  onPress: (row: number, col: number) => void;
  testIDPrefix?: string;
}

function BoardSquareInner({
  row,
  col,
  size,
  tile,
  pendingTile,
  previewLetter,
  isPreview = false,
  isSelectable,
  getValue,
  onPress,
  testIDPrefix = 'sq',
}: BoardSquareProps) {
  const theme = useTheme();
  const styles = useStyles();
  const multiplier = BOARD_LAYOUT[row][col];
  const colors = (multiplier && theme.multiplier[multiplier]) || theme.multiplier.default;

  const displayTile = tile || pendingTile;
  const isPending = !!pendingTile;
  const tileIsBlank = displayTile ? isBlankTile(displayTile.letter) : false;
  const previewIsBlank = previewLetter ? isBlankTile(previewLetter) : false;

  // Blank tiles are worth 0
  const letterValue = displayTile
    ? tileIsBlank
      ? 0
      : getValue(displayTile.letter)
    : previewLetter
      ? previewIsBlank
        ? 0
        : getValue(previewLetter)
      : 0;

  let face: ViewStyle;
  let textColor: string;
  if (displayTile) {
    if (tileIsBlank) {
      face = { backgroundColor: isPending ? theme.tile.blankPending.bg : theme.tile.blank.bg };
      textColor = isPending ? theme.tile.blankPending.text : theme.tile.blank.text;
    } else if (isPending) {
      face = { backgroundColor: theme.tile.pending.bg, borderWidth: 2, borderColor: theme.tile.pending.ring };
      textColor = theme.tile.pending.text;
    } else {
      face = { backgroundColor: theme.tile.placed.bg };
      textColor = theme.tile.placed.text;
    }
  } else if (isPreview && previewLetter) {
    if (previewIsBlank) {
      face = { backgroundColor: theme.tile.blankPreview.bg };
      textColor = theme.tile.blankPreview.text;
    } else {
      face = { backgroundColor: theme.tile.preview.bg, borderColor: theme.tile.preview.ring };
      textColor = theme.tile.preview.text;
    }
  } else if (isPreview) {
    face = { backgroundColor: theme.tile.previewEmpty.bg, borderColor: theme.tile.previewEmpty.ring };
    textColor = theme.colors.primary;
  } else {
    face = { backgroundColor: colors.bg };
    textColor = colors.text;
  }

  // Blank tiles get a dashed border
  const border: ViewStyle =
    tileIsBlank || previewIsBlank
      ? { borderWidth: 2, borderStyle: 'dashed', borderColor: theme.tile.blankBorder }
      : { borderWidth: face.borderWidth ?? 1, borderColor: face.borderColor ?? theme.tile.border };

  const disabled = !isSelectable || !!tile;
  const dimmed = !isSelectable && !tile;
  const letterSize = Math.max(9, Math.round(size * 0.5));
  const valueSize = Math.max(6, Math.round(size * 0.28));
  const labelSize = Math.max(6, Math.round(size * 0.3));
  const shownLetter = displayTile?.letter ?? previewLetter;

  return (
    <Pressable
      testID={`${testIDPrefix}-${row}-${col}`}
      accessibilityRole="button"
      accessibilityLabel={shownLetter ? `${shownLetter.toUpperCase()} ${row + 1},${col + 1}` : `Square ${row + 1},${col + 1}`}
      onPress={() => onPress(row, col)}
      disabled={disabled}
      style={[styles.cell, { width: size, height: size }]}
    >
      <View style={[styles.face, face, border, dimmed && styles.dimmed]}>
        {shownLetter ? (
          <>
            <Text
              style={[
                styles.letter,
                { color: textColor, fontSize: letterSize, lineHeight: letterSize + 2 },
                !displayTile && styles.previewLetter,
              ]}
            >
              {shownLetter.toUpperCase()}
            </Text>
            <Text
              style={[
                styles.value,
                { color: textColor, fontSize: valueSize, lineHeight: valueSize + 1 },
                !displayTile && styles.previewValue,
              ]}
            >
              {letterValue}
            </Text>
          </>
        ) : (
          <Text style={[styles.label, { color: textColor, fontSize: labelSize }]}>{colors.label}</Text>
        )}
      </View>
    </Pressable>
  );
}

export const BoardSquare = memo(BoardSquareInner);

const useStyles = makeStyles((theme) => ({
  cell: { padding: 1 },
  face: { flex: 1, borderRadius: 2, alignItems: 'center', justifyContent: 'center' },
  dimmed: { opacity: 0.7 },
  letter: { fontFamily: theme.fontFamily.bold, includeFontPadding: false },
  previewLetter: { opacity: 0.9 },
  value: { position: 'absolute', bottom: 0, right: 1, fontFamily: theme.fontFamily.medium, opacity: 0.7 },
  previewValue: { opacity: 0.5 },
  label: { fontFamily: theme.fontFamily.medium, opacity: 0.6 },
}));
