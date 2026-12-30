import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { filterWordInput } from '@shared/placement';
import { getDependentWord, getWordPlacement, planWordEdit, type WordEditError } from '@shared/wordEdits';
import { BOARD_SIZE } from '@shared/constants';
import { showBlanksAsCapitals } from '@shared/scoring';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { makeStyles } from '@/context/ThemeContext';
import { useLetterValues } from '@/hooks/useLetterValues';
import { alpha } from '@/theme';
import { useModalStyles } from './ui';

/** Fix the spelling or score of any word already played, or delete it. */
export function EditWordModal({ wordId, onClose }: { wordId: string | null; onClose: () => void }) {
  return (
    <Modal visible={!!wordId} transparent animationType="fade" onRequestClose={onClose}>
      {wordId && <EditWordCard wordId={wordId} onClose={onClose} />}
    </Modal>
  );
}

function EditWordCard({ wordId, onClose }: { wordId: string; onClose: () => void }) {
  const styles = useStyles();
  const modalStyles = useModalStyles();
  const { state, dispatch } = useGame();
  const { t } = useLanguage();
  const { getValue, baseLetters, extraLetters } = useLetterValues();

  const placement = useMemo(() => getWordPlacement(state, wordId), [state, wordId]);
  const original = placement?.text ?? '';
  const [text, setText] = useState(original);
  // null: use the calculated score. The saved score may have been set by hand, so start with that.
  const [typedScore, setTypedScore] = useState<string | null>(placement ? String(placement.played.score) : null);
  const [confirming, setConfirming] = useState(false);

  const plan = useMemo(() => planWordEdit(state, wordId, text, getValue), [state, wordId, text, getValue]);
  if (!placement || !plan) return null;

  const { played, playerId } = placement;
  const player = state.players.find((p) => p.id === playerId);
  // The saved word always stands, whatever the rules say, so its score can still be corrected
  const changed = text !== original;
  const error = changed && 'error' in plan ? plan.error : null;
  const calculated = !changed ? played.score : 'error' in plan ? null : plan.score;
  const scoreText = typedScore ?? (calculated === null ? '' : String(calculated));
  const score = /^\d{1,4}$/.test(scoreText) ? Number(scoreText) : null;
  const canSave = !error && score !== null && (changed || score !== played.score);
  const dependent = confirming ? getDependentWord(state, wordId) : null;

  const describe = (e: WordEditError) => {
    if (e.type === 'shared') return t.app.editShared.replace('{letter}', e.letter).replace('{word}', e.word);
    if (e.type === 'edge') return t.app.editEdge;
    return t.app.editDisconnected;
  };

  const save = () => {
    if (!canSave || score === null) return;
    const next = changed && !('error' in plan) ? plan : played;
    dispatch({
      type: 'EDIT_WORD',
      wordId,
      word: next.word,
      score,
      // The breakdown only makes sense while it adds up to the score
      breakdown: score === next.score ? next.breakdown : undefined,
      tiles: next.tiles.map(({ letter, row, col }) => ({ letter, row, col })),
    });
    onClose();
  };

  const remove = () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    if (dependent) return;
    dispatch({ type: 'DELETE_WORD', wordId });
    onClose();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Pressable accessible={false} style={modalStyles.backdrop} onPress={onClose}>
        <Pressable accessible={false} style={modalStyles.card} onPress={() => {}}>
          <View style={modalStyles.header}>
            <Text style={modalStyles.title}>{t.app.editWord}</Text>
            <Text style={styles.sub} numberOfLines={1}>{player?.name}</Text>
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <View style={styles.fields}>
              <TextInput
                testID="edit-word-input"
                accessibilityLabel={t.app.editWord}
                value={showBlanksAsCapitals(text)}
                onChangeText={(v) => {
                  setText(filterWordInput(v, text, [...baseLetters, ...extraLetters], BOARD_SIZE));
                  setTypedScore(null);
                  setConfirming(false);
                }}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={BOARD_SIZE}
                style={[styles.input, styles.word, !!error && styles.inputError]}
              />
              <View style={styles.scoreField}>
                <Text style={styles.label}>{t.app.wordScore}</Text>
                <TextInput
                  testID="edit-score-input"
                  accessibilityLabel={t.app.wordScore}
                  value={scoreText}
                  onChangeText={(v) => setTypedScore(v.replace(/\D/g, ''))}
                  keyboardType="number-pad"
                  maxLength={4}
                  selectTextOnFocus
                  style={[styles.input, styles.score]}
                />
              </View>
            </View>
            {error && <Text style={styles.error} accessibilityLiveRegion="polite">{describe(error)}</Text>}
            {dependent && (
              <Text style={styles.error} accessibilityLiveRegion="polite">
                {t.app.deleteBlocked.replaceAll('{word}', dependent)}
              </Text>
            )}
          </ScrollView>
          <View style={styles.footer}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !canSave }}
              disabled={!canSave}
              style={[modalStyles.primaryBtn, !canSave && { opacity: 0.4 }]}
              onPress={save}
            >
              <Text style={modalStyles.primaryBtnText}>{t.common.save}</Text>
            </Pressable>
            <View style={styles.links}>
              <Pressable accessibilityRole="button" testID="delete-word" style={styles.link} onPress={remove}>
                <Text style={[styles.linkText, styles.delete]}>
                  {confirming && !dependent ? t.app.deleteConfirm : t.common.delete}
                </Text>
              </Pressable>
              <Pressable accessibilityRole="button" style={styles.link} onPress={onClose}>
                <Text style={styles.linkText}>{t.common.cancel}</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((theme) => ({
  sub: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: alpha(theme.colors.onPrimary, 0.7) },
  scroll: { flexGrow: 0, flexShrink: 1 },
  body: { padding: 20, gap: 10 },
  fields: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  input: {
    borderWidth: 2, borderColor: theme.colors.border, borderRadius: 8, minHeight: 48, paddingHorizontal: 10,
    fontFamily: theme.fontFamily.bold, fontSize: 18, color: theme.colors.primary, backgroundColor: '#fff',
  },
  inputError: { borderColor: '#f87171' },
  word: { flex: 1, minWidth: 0, letterSpacing: 2 },
  scoreField: { width: 76, gap: 4 },
  label: { fontFamily: theme.fontFamily.medium, fontSize: 12, color: alpha(theme.colors.primary, 0.7) },
  score: { textAlign: 'center' },
  error: { fontFamily: theme.fontFamily.regular, fontSize: 13, lineHeight: 18, color: '#b91c1c' },
  footer: { paddingHorizontal: 20, paddingBottom: 12, gap: 4 },
  links: { flexDirection: 'row', justifyContent: 'space-between' },
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  linkText: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: alpha(theme.colors.primary, 0.6) },
  delete: { color: '#b91c1c' },
}));
