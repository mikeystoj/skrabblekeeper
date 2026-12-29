import * as Haptics from 'expo-haptics';
import { useCallback, useMemo, useState } from 'react';
import { Modal, View, useWindowDimensions } from 'react-native';
import { BOARD_SIZE } from '@shared/constants';
import { calculatePlacedWordScore } from '@shared/placement';
import type { Direction } from '@shared/types';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLetterValues } from '@/hooks/useLetterValues';
import { makeStyles } from '@/context/ThemeContext';
import { BingoCelebration } from './BingoCelebration';
import { BoardSquare } from './BoardSquare';
import { PlaceWordSheet } from './PlaceWordSheet';

// 15x15 board: port of src/components/Board.tsx. Tapping an empty square opens the
// Place a Word sheet, which shows its own zoomed-in board; tapping a pending tile removes it.
// GamePanel draws the frame around it.

/** Square size on a phone: (screen width - 16) / 15, rounded down. */
export function getSquareSize(width: number): number {
  return Math.floor((width - 16) / BOARD_SIZE);
}

const ROWS = Array.from({ length: BOARD_SIZE }, (_, i) => i);

export function Board() {
  const styles = useStyles();
  const { state, dispatch } = useGame();
  const { t } = useLanguage();
  const { getValue } = useLetterValues();
  const { width } = useWindowDimensions();
  const [selectedSquare, setSelectedSquare] = useState<{ row: number; col: number } | null>(null);
  const [showBingo, setShowBingo] = useState(false);

  const size = getSquareSize(width);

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
  };

  const handleClose = () => {
    setSelectedSquare(null);
  };

  const closeBingo = useCallback(() => setShowBingo(false), []);

  const isSelectable = !!state.currentPlayerId && state.gameStarted;

  return (
    <View>
      <View>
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
            onMoveStart={(row, col) => setSelectedSquare({ row, col })}
          />
        ) : showBingo ? (
          <BingoCelebration onComplete={closeBingo} t={t.bingo} />
        ) : null}
      </Modal>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: { flexDirection: 'row' },
}));
