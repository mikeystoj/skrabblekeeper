import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ALPHABET, BOARD_SIZE } from '@shared/constants';
import {
  type Board as BoardGrid,
  calculatePlacedWordScore,
  checkFirstWordCoversCenter,
  checkWordConnectsToBoard,
  filterWordInput,
  getAvailableSpaces,
  getIntersections,
  guessDirection,
  isBoardEmpty,
  refineDirection,
} from '@shared/placement';
import { isBlankTile, showBlanksAsCapitals } from '@shared/scoring';
import type { Direction } from '@shared/types';
import { useLanguage } from '@/context/LanguageContext';
import { usePro } from '@/context/ProContext';
import { useKeyboardOpen } from '@/hooks/useKeyboardOpen';
import { useLetterValues } from '@/hooks/useLetterValues';
import { checkWord } from '@/lib/api';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { alpha } from '@/theme';
import { BlankPicker } from './BlankPicker';
import { BoardZoom } from './BoardZoom';

// "Place a Word" bottom sheet: port of LetterPickerEnhanced in src/components/Board.tsx.
// Strings are hard-coded English, as on the web.

interface PlaceWordSheetProps {
  startRow: number;
  startCol: number;
  board: BoardGrid;
  onPlaceWord: (word: string, direction: Direction) => void;
  onClose: () => void;
  /** Start the word on a different square (tapped on the zoomed board). */
  onMoveStart: (row: number, col: number) => void;
}

type CheckStatus = 'idle' | 'checking' | 'valid' | 'invalid';

const SHEET_PADDING = 16;
const GRID_GAP = 4;
const GRID_COLS = 10;

const STONE = {
  s50: '#fafaf9',
  s100: '#f5f5f4',
  s200: '#e7e5e4',
  s300: '#d6d3d1',
  s400: '#a8a29e',
  s500: '#78716c',
  s700: '#44403c',
};

export function PlaceWordSheet({
  startRow,
  startCol,
  board,
  onPlaceWord,
  onClose,
  onMoveStart,
}: PlaceWordSheetProps) {
  const theme = useTheme();
  const styles = useStyles();
  const { isPro, settings } = usePro();
  const { t } = useLanguage();
  const { baseLetters, extraLetters, getValue } = useLetterValues();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [word, setWord] = useState('');
  const [direction, setDirection] = useState<Direction>(() => guessDirection(board, startRow, startCol));
  // Once the player picks a direction themselves, stop guessing
  const [directionLocked, setDirectionLocked] = useState(false);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const keyboardOpen = useKeyboardOpen();
  const [showBlankPicker, setShowBlankPicker] = useState(false);
  const [checkStatus, setCheckStatus] = useState<CheckStatus>('idle');
  const [checkError, setCheckError] = useState<string | null>(null);
  // Ignore word-check results for a word that has since changed (or after close)
  const checkSeq = useRef(0);

  const wordCheckerEnabled = isPro && settings.wordChecker;

  const boardIsEmpty = useMemo(() => isBoardEmpty(board), [board]);
  const horizontalSpaces = getAvailableSpaces(board, startRow, startCol, 'horizontal');
  const verticalSpaces = getAvailableSpaces(board, startRow, startCol, 'vertical');
  const maxLength = direction === 'horizontal' ? horizontalSpaces : verticalSpaces;

  const intersections = useMemo(
    () => getIntersections(board, word, startRow, startCol, direction),
    [board, word, startRow, startCol, direction],
  );
  const hasConflicts = intersections.some((i) => !i.matches);

  const connectsToBoard = useMemo(() => {
    if (word.length === 0) return true;
    return checkWordConnectsToBoard(board, word, startRow, startCol, direction);
  }, [board, word, startRow, startCol, direction]);

  const coversCenter = useMemo(() => {
    if (word.length === 0) return true;
    if (!boardIsEmpty) return true; // Only applies to the first word
    return checkFirstWordCoversCenter(word, startRow, startCol, direction);
  }, [boardIsEmpty, word, startRow, startCol, direction]);

  const hasPlacementError = !connectsToBoard || !coversCenter;
  const canSubmit = word.length > 0 && !hasConflicts && !hasPlacementError;

  // Open the keyboard once the sheet is on screen (see focusInput)
  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 150);
    return () => clearTimeout(timer);
  }, []);

  // Invalidate any in-flight check on unmount
  useEffect(
    () => () => {
      checkSeq.current++;
    },
    [],
  );

  const changeWord = (next: string) => {
    if (next !== word) {
      checkSeq.current++;
      setCheckStatus('idle');
      setCheckError(null);
    }
    setWord(next);
    if (!directionLocked) {
      setDirection(
        next
          ? refineDirection(board, next, startRow, startCol, direction)
          : guessDirection(board, startRow, startCol),
      );
    }
  };

  // Start the word on another square, keeping the letters typed so far
  const handleMoveStart = (row: number, col: number) => {
    if (row === startRow && col === startCol) return;
    const next = refineDirection(board, word, row, col, guessDirection(board, row, col));
    setDirectionLocked(false);
    setDirection(next);
    checkSeq.current++;
    setCheckStatus('idle');
    setCheckError(null);
    setWord(word.slice(0, getAvailableSpaces(board, row, col, next)));
    onMoveStart(row, col);
  };

  const handleChangeText = (raw: string) => {
    changeWord(filterWordInput(raw, word, [...ALPHABET, ...baseLetters, ...extraLetters], maxLength));
  };

  const handleLetterPress = (letter: string) => {
    if (word.length < maxLength) changeWord(word + letter);
  };

  const handleBlankPress = () => {
    if (word.length < maxLength) setShowBlankPicker(true);
  };

  const handleBlankSelect = (letter: string) => {
    // Lowercase marks a blank tile
    changeWord(word + letter.toLowerCase());
    setShowBlankPicker(false);
  };

  const handleBackspace = () => changeWord(word.slice(0, -1));

  const handleDirectionChange = (next: Direction) => {
    setDirectionLocked(true);
    setDirection(next);
    checkSeq.current++;
    setCheckStatus('idle');
    setCheckError(null);
    // Trim the word if it exceeds the new direction's squares
    setWord(word.slice(0, next === 'horizontal' ? horizontalSpaces : verticalSpaces));
  };

  // Full word including prefix and suffix tiles already on the board
  const getFullWordForCheck = useCallback((): string => {
    let prefix = '';
    let r = startRow;
    let c = startCol;
    if (direction === 'horizontal') {
      c--;
      while (c >= 0 && board[r][c]) {
        prefix = board[r][c]!.letter + prefix;
        c--;
      }
    } else {
      r--;
      while (r >= 0 && board[r][c]) {
        prefix = board[r][c]!.letter + prefix;
        r--;
      }
    }

    let endRow = direction === 'vertical' ? startRow + word.length : startRow;
    let endCol = direction === 'horizontal' ? startCol + word.length : startCol;
    let suffix = '';
    if (direction === 'horizontal') {
      while (endCol < BOARD_SIZE && board[endRow][endCol]) {
        suffix += board[endRow][endCol]!.letter;
        endCol++;
      }
    } else {
      while (endRow < BOARD_SIZE && board[endRow][endCol]) {
        suffix += board[endRow][endCol]!.letter;
        endRow++;
      }
    }
    return prefix + word.toUpperCase() + suffix;
  }, [board, startRow, startCol, direction, word]);

  const fullWord = getFullWordForCheck();

  const handleCheckWord = async () => {
    if (fullWord.length < 2) return;
    const seq = ++checkSeq.current;
    setCheckStatus('checking');
    setCheckError(null);
    // checkWord never throws; null means offline or a server error
    const result = await checkWord(fullWord);
    if (seq !== checkSeq.current) return;
    if (result) {
      setCheckStatus(result.isValid ? 'valid' : 'invalid');
    } else {
      setCheckError('Check failed');
      setCheckStatus('idle');
    }
  };

  const handleSubmit = () => {
    if (canSubmit) onPlaceWord(word, direction);
  };

  // The score this move will get: multipliers, crossing words and the 7-tile bonus included
  const previewScore = word
    ? calculatePlacedWordScore(board, word, startRow, startCol, direction, getValue).totalScore
    : 0;

  const buttonSize = Math.floor((width - SHEET_PADDING * 2 - GRID_GAP * (GRID_COLS - 1)) / GRID_COLS);
  const blankButtonSize = Math.floor((width - 64 - GRID_GAP * (GRID_COLS - 1)) / GRID_COLS);
  const letterBtn = { width: buttonSize, height: buttonSize };

  return (
    // Android is edge-to-edge (SDK 54+), so the Modal window is not resized for the
    // keyboard there either: pad on both platforms.
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <View style={[styles.zoom, { paddingTop: insets.top }]}>
        <BoardZoom
          board={board}
          startRow={startRow}
          startCol={startCol}
          direction={direction}
          word={word}
          getValue={getValue}
          onSelect={handleMoveStart}
        />
      </View>

      <View style={[styles.sheet, { paddingBottom: keyboardOpen ? 8 : Math.max(insets.bottom, 12) }]}>
        <View style={styles.headerRow}>
          <View style={styles.toggle}>
            {(['horizontal', 'vertical'] as const).map((d) => {
              const active = direction === d;
              return (
                <Pressable
                  key={d}
                  testID={`direction-${d}`}
                  onPress={() => handleDirectionChange(d)}
                  accessibilityRole="button"
                  accessibilityLabel={d === 'horizontal' ? t.board.horizontal : t.board.vertical}
                  accessibilityState={{ selected: active }}
                  style={[styles.toggleBtn, active && styles.toggleBtnActive]}
                >
                  <Text style={[styles.toggleArrow, active && styles.toggleTextActive]}>
                    {d === 'horizontal' ? '→' : '↓'}
                  </Text>
                  <Text style={[styles.toggleCount, active && styles.toggleTextActive]}>
                    {d === 'horizontal' ? t.board.horizontal : t.board.vertical}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable testID="close-sheet" onPress={onClose} accessibilityRole="button" accessibilityLabel={t.common.cancel} hitSlop={8} style={styles.closeBtn}>
            <Text style={styles.close}>×</Text>
          </Pressable>
        </View>

        {/* Word input */}
        <View style={styles.inputRow}>
          <TextInput
            ref={inputRef}
            testID="word-input"
            value={showBlanksAsCapitals(word)}
            onChangeText={handleChangeText}
            onSubmitEditing={handleSubmit}
            placeholder="Type letters..."
            placeholderTextColor={alpha(theme.colors.primary, 0.4)}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            spellCheck={false}
            returnKeyType="done"
            submitBehavior="blurAndSubmit"
            maxLength={maxLength}
            style={[
              styles.input,
              checkStatus === 'valid' && styles.inputValid,
              checkStatus === 'invalid' && styles.inputInvalid,
            ]}
          />
          {wordCheckerEnabled && word.length >= 2 && (
            <Pressable
              onPress={handleCheckWord}
              disabled={checkStatus === 'checking'}
              accessibilityRole="button"
              style={[
                styles.checkBtn,
                checkStatus === 'checking' && styles.checkBtnChecking,
                checkStatus === 'valid' && styles.checkBtnValid,
                checkStatus === 'invalid' && styles.checkBtnInvalid,
              ]}
            >
              <Text
                style={[
                  styles.checkText,
                  (checkStatus === 'valid' || checkStatus === 'invalid') && styles.checkTextLight,
                ]}
              >
                {checkStatus === 'checking'
                  ? '...'
                  : checkStatus === 'valid'
                    ? '✓'
                    : checkStatus === 'invalid'
                      ? '✗'
                      : 'Check'}
              </Text>
            </Pressable>
          )}
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.meta}>
            {word.length}/{maxLength} letters
            {wordCheckerEnabled && word.length > 0 && fullWord !== word.toUpperCase() && (
              <Text style={styles.metaStrong}>
                {'  '}(checking: <Text style={styles.bold}>{fullWord}</Text>)
              </Text>
            )}
          </Text>
          {wordCheckerEnabled && checkStatus === 'valid' && <Text style={styles.valid}>✓ Valid: {fullWord}</Text>}
          {wordCheckerEnabled && checkStatus === 'invalid' && (
            <Text style={styles.invalid}>✗ Not found: {fullWord}</Text>
          )}
          {checkError && <Text style={styles.checkError}>{checkError}</Text>}
        </View>

        <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled" bounces={false}>
          {/* Word preview */}
          {word.length > 0 && (!keyboardOpen || hasConflicts || hasPlacementError) && (
            <View style={[styles.preview, hasConflicts && styles.previewConflict]}>
              {!keyboardOpen && <View style={styles.previewRow}>
                <View style={styles.previewTiles}>
                  {word.split('').map((letter, i) => {
                    const intersection = intersections.find((int) => int.wordIndex === i);
                    const isConflict = !!intersection && !intersection.matches;
                    const isExisting = !!intersection && intersection.matches;
                    const isBlank = isBlankTile(letter);
                    const tileStyle = isConflict
                      ? styles.ptConflict
                      : isExisting
                        ? styles.ptExisting
                        : isBlank
                          ? styles.ptBlank
                          : styles.ptNew;
                    const textStyle = isConflict
                      ? styles.ptTextLight
                      : isExisting
                        ? styles.ptTextNavy
                        : isBlank
                          ? styles.ptTextStone
                          : styles.ptTextLight;
                    return (
                      <View key={i} testID={`preview-tile-${i}`} style={[styles.pt, tileStyle]}>
                        <Text style={[styles.ptText, textStyle]}>{letter.toUpperCase()}</Text>
                        {!isExisting && (
                          <Text style={[styles.ptValue, textStyle]}>{isBlank ? '0' : getValue(letter)}</Text>
                        )}
                      </View>
                    );
                  })}
                </View>
                <Text style={[styles.previewScore, hasConflicts && styles.previewScoreConflict]}>
                  +{previewScore}
                </Text>
              </View>}

              {hasConflicts && (
                <Text style={[styles.warning, styles.warningRed]}>
                  ⚠️ Letter conflict - change word to match existing tiles
                </Text>
              )}
              {!coversCenter && (
                <Text style={[styles.warning, styles.warningAmber]}>⚠️ First word must cover the center star (★)</Text>
              )}
              {!connectsToBoard && coversCenter && (
                <Text style={[styles.warning, styles.warningAmber]}>
                  ⚠️ Word must connect to existing tiles on the board
                </Text>
              )}
            </View>
          )}

          {/* Letter grid */}
          <View style={styles.grid}>
            {/* The phone keyboard already has these */}
            {!keyboardOpen && baseLetters.map((letter) => (
              <Pressable
                key={letter}
                testID={`letter-${letter}`}
                accessibilityRole="button"
                onPress={() => handleLetterPress(letter)}
                disabled={word.length >= maxLength}
                style={({ pressed }) => [
                  styles.letterBtn,
                  letterBtn,
                  pressed && styles.letterBtnPressed,
                  word.length >= maxLength && styles.disabled,
                ]}
              >
                <Text style={styles.letterText}>{letter}</Text>
                <Text style={styles.letterValue}>{getValue(letter)}</Text>
              </Pressable>
            ))}
            {extraLetters.map((letter) => (
              <Pressable
                key={letter}
                testID={`letter-${letter}`}
                accessibilityRole="button"
                onPress={() => handleLetterPress(letter)}
                disabled={word.length >= maxLength}
                style={[styles.letterBtn, styles.extraBtn, letterBtn, word.length >= maxLength && styles.disabled]}
              >
                <Text style={[styles.letterText, styles.extraText]}>{letter}</Text>
                <Text style={[styles.letterValue, styles.extraText, styles.extraValue]}>{getValue(letter)}</Text>
              </Pressable>
            ))}
            {/* Blank tile */}
            <Pressable
              testID="blank-tile"
              accessibilityRole="button"
              accessibilityLabel="Blank tile (0 points)"
              onPress={handleBlankPress}
              disabled={word.length >= maxLength}
              style={[styles.letterBtn, styles.blankBtn, letterBtn, word.length >= maxLength && styles.blankBtnDisabled]}
            >
              <Text style={[styles.blankText, word.length >= maxLength && styles.blankTextDisabled]}>?</Text>
              <Text style={styles.letterValue}>0</Text>
            </Pressable>
            {/* Backspace */}
            <Pressable
              testID="backspace"
              accessibilityRole="button"
              accessibilityLabel="Backspace"
              onPress={handleBackspace}
              disabled={word.length === 0}
              style={[styles.letterBtn, styles.backspaceBtn, letterBtn, word.length === 0 && styles.disabled]}
            >
              <Text style={styles.backspaceText}>←</Text>
            </Pressable>
          </View>
        </ScrollView>

        {/* Actions */}
        <View style={styles.actions}>
          <Pressable
            testID="place-word"
            onPress={handleSubmit}
            disabled={!canSubmit}
            accessibilityRole="button"
            style={[
              styles.actionBtn,
              hasConflicts || hasPlacementError ? styles.submitError : styles.submitBtn,
              !canSubmit && !hasConflicts && !hasPlacementError && styles.disabled,
            ]}
          >
            <Text style={hasConflicts || hasPlacementError ? styles.submitErrorText : styles.submitText}>
              {hasConflicts ? 'Fix Conflicts' : hasPlacementError ? 'Invalid Placement' : `Place Word${word ? `  +${previewScore}` : ''}`}
            </Text>
          </Pressable>
        </View>
      </View>

      {showBlankPicker && (
        <BlankPicker
          baseLetters={baseLetters}
          extraLetters={extraLetters}
          buttonSize={blankButtonSize}
          onSelect={handleBlankSelect}
          onClose={() => setShowBlankPicker(false)}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((theme) => ({
  flex: { flex: 1 },
  sheet: {
    backgroundColor: theme.colors.background,
    paddingHorizontal: SHEET_PADDING,
    paddingTop: 12,
    flexShrink: 1,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
    elevation: 16,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  zoom: { flex: 1, minHeight: 130, backgroundColor: theme.colors.primary },
  closeBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  close: { fontSize: 28, lineHeight: 30, color: theme.colors.primary },
  toggle: { flex: 1, flexDirection: 'row', backgroundColor: theme.colors.surface, borderRadius: 6, padding: 4 },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 7,
    borderRadius: 4,
  },
  toggleBtnActive: { backgroundColor: theme.colors.primary },
  toggleArrow: { fontFamily: theme.fontFamily.medium, fontSize: 15, color: theme.colors.primary },
  toggleCount: { fontFamily: theme.fontFamily.medium, fontSize: 12, color: theme.colors.primary },
  toggleTextActive: { color: theme.colors.onPrimary },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontFamily: theme.fontFamily.bold,
    fontSize: 18,
    letterSpacing: 3,
    textAlign: 'center',
    color: theme.colors.primary,
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 6,
  },
  inputValid: { borderColor: '#22c55e', backgroundColor: '#f0fdf4' },
  inputInvalid: { borderColor: '#f87171', backgroundColor: '#fef2f2' },
  checkBtn: {
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderRadius: 6,
    backgroundColor: theme.colors.accent,
  },
  checkBtnChecking: { backgroundColor: theme.colors.surface },
  checkBtnValid: { backgroundColor: '#22c55e' },
  checkBtnInvalid: { backgroundColor: '#f87171' },
  checkText: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: theme.colors.primary },
  checkTextLight: { color: theme.colors.white },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 4, marginBottom: 8, gap: 4 },
  meta: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: alpha(theme.colors.primary, 0.6), flexShrink: 1 },
  metaStrong: { color: alpha(theme.colors.primary, 0.8) },
  bold: { fontFamily: theme.fontFamily.bold },
  valid: { fontFamily: theme.fontFamily.medium, fontSize: 12, color: '#16a34a' },
  invalid: { fontFamily: theme.fontFamily.medium, fontSize: 12, color: '#ef4444' },
  checkError: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: '#d97706' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  preview: {
    marginBottom: 8,
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
  },
  previewConflict: { backgroundColor: '#fef2f2', borderColor: '#fca5a5' },
  previewRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  previewTiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, flex: 1 },
  pt: { width: 28, height: 28, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  ptNew: { backgroundColor: theme.colors.primary },
  ptExisting: { backgroundColor: theme.colors.border, opacity: 0.6 },
  ptBlank: { backgroundColor: STONE.s200, borderWidth: 2, borderStyle: 'dashed', borderColor: STONE.s400 },
  ptConflict: { backgroundColor: '#ef4444' },
  ptText: { fontFamily: theme.fontFamily.bold, fontSize: 14 },
  ptTextLight: { color: theme.colors.onPrimary },
  ptTextNavy: { color: theme.colors.primary },
  ptTextStone: { color: STONE.s700 },
  ptValue: { position: 'absolute', bottom: 0, right: 2, fontSize: 7, opacity: 0.6 },
  previewScore: { fontFamily: theme.fontFamily.bold, fontSize: 20, color: theme.colors.primary, marginLeft: 8 },
  previewScoreConflict: { color: '#dc2626' },
  warning: { marginTop: 8, padding: 8, borderRadius: 4, fontFamily: theme.fontFamily.regular, fontSize: 12 },
  warningRed: { backgroundColor: '#fee2e2', color: '#b91c1c' },
  warningAmber: { backgroundColor: '#fef3c7', color: '#b45309' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP, marginBottom: 8 },
  letterBtn: { alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.surface, borderRadius: 4 },
  letterBtnPressed: { backgroundColor: theme.colors.border },
  letterText: { fontFamily: theme.fontFamily.bold, fontSize: 15, color: theme.colors.primary },
  letterValue: {
    position: 'absolute',
    bottom: 1,
    right: 3,
    fontSize: 8,
    color: theme.colors.primary,
    opacity: 0.5,
  },
  extraBtn: { backgroundColor: theme.colors.primary },
  extraText: { color: theme.colors.onPrimary },
  extraValue: { opacity: 0.8 },
  blankBtn: { backgroundColor: STONE.s100, borderWidth: 2, borderStyle: 'dashed', borderColor: STONE.s400 },
  blankBtnDisabled: { backgroundColor: STONE.s50, borderColor: STONE.s200 },
  blankText: { fontFamily: theme.fontFamily.bold, fontSize: 13, color: STONE.s500 },
  blankTextDisabled: { color: STONE.s300 },
  backspaceBtn: { backgroundColor: theme.colors.accent },
  backspaceText: { fontFamily: theme.fontFamily.bold, fontSize: 18, color: theme.colors.primary },
  disabled: { opacity: 0.4 },
  actions: { flexDirection: 'row', gap: 8, paddingTop: 4 },
  actionBtn: { flex: 1, paddingVertical: 11, borderRadius: 6, alignItems: 'center' },
  submitBtn: { backgroundColor: theme.colors.primary },
  submitText: { fontFamily: theme.fontFamily.bold, fontSize: 15, color: theme.colors.onPrimary },
  submitError: { backgroundColor: '#fecaca' },
  submitErrorText: { fontFamily: theme.fontFamily.bold, fontSize: 15, color: '#f87171' },
}));
