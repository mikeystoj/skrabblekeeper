import * as Haptics from 'expo-haptics';
import { useCallback, useMemo, useState } from 'react';
import { Modal, StyleSheet, View, useWindowDimensions } from 'react-native';
import { BOARD_SIZE } from '@shared/constants';
import { calculatePlacedWordScore, getPreviewSquares } from '@shared/placement';
import type { Direction } from '@shared/types';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLetterValues } from '@/hooks/useLetterValues';
import { theme } from '@/theme';
import { BingoCelebration } from './BingoCelebration';
import { BoardSquare } from './BoardSquare';
import { PlaceWordSheet } from './PlaceWordSheet';

// 15x15 board: port of src/components/Board.tsx. Tapping an empty square opens the
// Place a Word sheet; tapping a pending tile removes it.

const BOARD_PADDING = 4;

/** Square size on a phone: (screen width - 16) / 15, rounded down. */
export function getSquareSize(width: number): number {
  return Math.floor((width - 16) / BOARD_SIZE);
}

const ROWS = Array.from({ length: BOARD_SIZE }, (_, i) => i);

export function Board() {
  const { state, dispatch } = useGame();
  const { t } = useLanguage();
  const { getValue } = useLetterValues();
  const { width } = useWindowDimensions();
  const [selectedSquare, setSelectedSquare] = useState<{ row: number; col: number } | null>(null);
  const [previewWord, setPreviewWord] = useState('');
  const [previewDirection, setPreviewDirection] = useState<Direction>('horizontal');
  const [showBingo, setShowBingo] = useState(false);

  const size = getSquareSize(width);

  // Path squares with the letters typed so far
  const previewMap = useMemo(() => {
    const map = new Map<string, string | undefined>();
    if (!selectedSquare) return map;
    for (const sq of getPreviewSquares(
      state.board,
      selectedSquare.row,
      selectedSquare.col,
      previewDirection,
      previewWord,
      state.pendingTiles,
    )) {
      map.set(`${sq.row}-${sq.col}`, sq.letter);
    }
    return map;
  }, [selectedSquare, previewWord, previewDirection, state.board, state.pendingTiles]);

  const pendingMap = useMemo(() => {
    const map = new Map<string, (typeof state.pendingTiles)[number]>();
    for (const tile of state.pendingTiles) map.set(`${tile.row}-${tile.col}`, tile);
    return map;
  }, [state.pendingTiles]);

  const handleSquarePress = useCallback(
    (row: number, col: number) => {
      // With pending tiles, only allow removing them
      if (state.pendingTiles.length > 0) {
        if (state.pendingTiles.some((tile) => tile.row === row && tile.col === col)) {
          dispatch({ type: 'REMOVE_PENDING_TILE', row, col });
        }
        return;
      }
      if (state.board[row][col]) return;
      setSelectedSquare({ row, col });
      setPreviewWord('');
      setPreviewDirection('horizontal');
    },
    [state.pendingTiles, state.board, dispatch],
  );

  const handlePlaceWord = (word: string, direction: Direction) => {
    if (!selectedSquare) return;
    const { totalScore, wordDisplay, isBingo, breakdown } = calculatePlacedWordScore(
      state.board,
      word,
      selectedSquare.row,
      selectedSquare.col,
      direction,
      getValue,
    );

    // Same flow as the web: place as pending, then submit at once (the reducer
    // processes the two actions in order, so no setTimeout is needed here).
    dispatch({
      type: 'PLACE_WORD',
      startRow: selectedSquare.row,
      startCol: selectedSquare.col,
      word,
      direction,
    });
    dispatch({
      type: 'SUBMIT_WORD',
      word: wordDisplay,
      score: totalScore,
      breakdown: breakdown.length > 1 ? breakdown : undefined,
    });

    if (isBingo) {
      setShowBingo(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setSelectedSquare(null);
    setPreviewWord('');
  };

  const handleClose = () => {
    setSelectedSquare(null);
    setPreviewWord('');
  };

  const handlePreviewUpdate = useCallback((word: string, direction: Direction) => {
    setPreviewWord(word);
    setPreviewDirection(direction);
  }, []);

  const closeBingo = useCallback(() => setShowBingo(false), []);

  const isSelectable = !!state.currentPlayerId && state.gameStarted;

  return (
    <View>
      <View style={[styles.board, { width: size * BOARD_SIZE + BOARD_PADDING * 2 }]}>
        {ROWS.map((row) => (
          <View key={row} style={styles.row}>
            {ROWS.map((col) => {
              const key = `${row}-${col}`;
              return (
                <BoardSquare
                  key={key}
                  row={row}
                  col={col}
                  size={size}
                  tile={state.board[row][col]}
                  pendingTile={pendingMap.get(key) ?? null}
                  isPreview={previewMap.has(key)}
                  previewLetter={previewMap.get(key)}
                  isSelectable={isSelectable}
                  getValue={getValue}
                  onPress={handleSquarePress}
                />
              );
            })}
          </View>
        ))}
      </View>

      {/* One Modal hosts both the sheet and the bingo overlay, so iOS never has to
          present a second modal while the first is still dismissing. */}
      <Modal
        visible={!!selectedSquare || showBingo}
        transparent
        animationType="slide"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={selectedSquare ? handleClose : closeBingo}
      >
        {selectedSquare ? (
          <PlaceWordSheet
            startRow={selectedSquare.row}
            startCol={selectedSquare.col}
            board={state.board}
            onPlaceWord={handlePlaceWord}
            onClose={handleClose}
            onPreviewUpdate={handlePreviewUpdate}
          />
        ) : showBingo ? (
          <BingoCelebration onComplete={closeBingo} t={t.bingo} />
        ) : null}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    alignSelf: 'center',
    padding: BOARD_PADDING,
    backgroundColor: theme.colors.navy,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  row: { flexDirection: 'row' },
});
