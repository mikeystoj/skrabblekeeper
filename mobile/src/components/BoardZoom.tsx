import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, View, type LayoutChangeEvent } from 'react-native';
import { BOARD, getZoomView, SQUARE } from '@shared/boardZoom';
import { BOARD_SIZE } from '@shared/constants';
import { getPreviewSquares, type Board } from '@shared/placement';
import type { Direction } from '@shared/types';
import { makeStyles } from '@/context/ThemeContext';
import { BoardSquare } from './BoardSquare';

// Zoomed-in board above the Place a Word sheet. It follows the word being typed, so the word is
// always in view whatever the page's scroll position, with the keyboard open or not.

const INDEXES = Array.from({ length: BOARD_SIZE }, (_, i) => i);

interface Props {
  board: Board;
  startRow: number;
  startCol: number;
  direction: Direction;
  word: string;
  getValue: (letter: string) => number;
  /** Tapping another empty square starts the word there instead. */
  onSelect: (row: number, col: number) => void;
}

export function BoardZoom({ board, startRow, startCol, direction, word, getValue, onSelect }: Props) {
  const styles = useStyles();
  const [area, setArea] = useState<{ width: number; height: number } | null>(null);
  const [anim] = useState(() => ({
    x: new Animated.Value(0),
    y: new Animated.Value(0),
    scale: new Animated.Value(1),
    opacity: new Animated.Value(0),
  }));

  const preview = useMemo(() => {
    const map = new Map<string, string | undefined>();
    for (const sq of getPreviewSquares(board, startRow, startCol, direction, word)) map.set(`${sq.row}-${sq.col}`, sq.letter);
    return map;
  }, [board, startRow, startCol, direction, word]);

  const length = word.length;
  useEffect(() => {
    if (!area) return;
    const view = getZoomView(area.width, area.height, startRow, startCol, direction, length);
    const to = (value: Animated.Value, toValue: number) =>
      Animated.timing(value, { toValue, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: true });
    const move = Animated.parallel([
      to(anim.x, view.x),
      to(anim.y, view.y),
      to(anim.scale, view.scale),
      to(anim.opacity, 1),
    ]);
    move.start();
    return () => move.stop();
  }, [area, startRow, startCol, direction, length, anim]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setArea((prev) => (prev && prev.width === width && prev.height === height ? prev : { width, height }));
  };

  return (
    <View testID="board-zoom" style={styles.area} onLayout={onLayout}>
      <Animated.View
        style={[styles.board, { opacity: anim.opacity, transform: [{ translateX: anim.x }, { translateY: anim.y }, { scale: anim.scale }] }]}
      >
        {INDEXES.map((row) => (
          <View key={row} style={styles.row}>
            {INDEXES.map((col) => {
              const key = `${row}-${col}`;
              return (
                <BoardSquare
                  key={key}
                  testIDPrefix="zoom"
                  row={row}
                  col={col}
                  size={SQUARE}
                  tile={board[row][col]}
                  pendingTile={null}
                  isPreview={preview.has(key)}
                  previewLetter={preview.get(key)}
                  isSelectable
                  getValue={getValue}
                  onPress={onSelect}
                />
              );
            })}
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  area: { flex: 1, minHeight: 130, overflow: 'hidden', backgroundColor: theme.colors.primary },
  board: { position: 'absolute', left: 0, top: 0, width: BOARD, height: BOARD },
  row: { flexDirection: 'row' },
}));
