import { useRef, useState, type ComponentRef } from 'react';
import { Keyboard, KeyboardAvoidingView, Linking, Modal, Pressable, Text, TextInput, View } from 'react-native';
import type { WordDefinition } from '@shared/definitions';
import { checkWord, defineWord } from '@/lib/api';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { alpha } from '@/theme';
import { focusInput, useModalStyles } from './ui';

type Status = 'idle' | 'checking' | 'valid' | 'invalid';

// Standalone dictionary lookup, independent of the board. Hard-coded English as on the web.
export function WordCheckerModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const theme = useTheme();
  const styles = useStyles();
  const modalStyles = useModalStyles();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [word, setWord] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);

  // undefined: still looking; null: nothing to show
  const [definition, setDefinition] = useState<WordDefinition | null | undefined>(null);
  // Ignores answers for a word that has since been changed or closed
  const lookup = useRef(0);

  const close = () => {
    lookup.current++;
    setWord('');
    setStatus('idle');
    setError(null);
    onClose();
  };

  const showMeaning = async (id: number) => {
    setDefinition(undefined);
    const found = await defineWord(word.toUpperCase());
    if (id === lookup.current) setDefinition(found?.definition ?? null);
  };

  const handleCheck = async () => {
    if (word.length < 2) return;
    setStatus('checking');
    setError(null);
    const id = ++lookup.current;
    const result = await checkWord(word.toUpperCase());
    if (id !== lookup.current) return;
    if (result) {
      setStatus(result.isValid ? 'valid' : 'invalid');
      if (!result.isValid) return;
      Keyboard.dismiss(); // makes room for the meaning
      void showMeaning(id);
    } else {
      setError('Check failed');
      setStatus('idle');
    }
  };

  const borderColor = status === 'valid' ? '#22c55e' : status === 'invalid' ? '#f87171' : theme.colors.border;

  return (
    <Modal visible={isOpen} transparent animationType="fade" onShow={() => focusInput(inputRef)} onRequestClose={close}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Pressable accessible={false} style={modalStyles.backdrop} onPress={close}>
        <Pressable accessible={false} style={modalStyles.card} onPress={() => {}}>
          <View style={modalStyles.header}>
            <Text style={modalStyles.title}>Word Checker</Text>
            <Text style={styles.sub}>Check if a word is valid</Text>
          </View>
          <View style={styles.body}>
            <TextInput
              ref={inputRef}
              testID="checker-input"
              value={word}
              onChangeText={(v) => {
                setWord(v.toUpperCase().replace(/[^A-Z]/g, ''));
                setStatus('idle');
                lookup.current++;
              }}
              onSubmitEditing={handleCheck}
              placeholder="Type a word..."
              placeholderTextColor="#9ca3af"
              maxLength={15}
              autoCapitalize="characters"
              autoCorrect={false}
              style={[
                styles.input,
                { borderColor, backgroundColor: status === 'valid' ? '#f0fdf4' : status === 'invalid' ? '#fef2f2' : '#fff' },
              ]}
            />
            {status === 'valid' && (
              <View style={[styles.result, { backgroundColor: '#dcfce7', borderColor: '#86efac' }]}>
                <Text style={[styles.resultTitle, { color: '#15803d' }]}>✓ Valid Word!</Text>
                <Text style={[styles.resultSub, { color: '#16a34a' }]}>&quot;{word}&quot; is in the dictionary</Text>
                {definition === undefined && <Text style={styles.lookingUp}>Looking up the meaning...</Text>}
                {definition && (
                  <View testID="definition" style={styles.definition}>
                    {definition.meanings.map((m) => (
                      <Text key={m.partOfSpeech} style={styles.meaning} numberOfLines={5}>
                        <Text style={styles.part}>{m.partOfSpeech} </Text>
                        {m.text}
                      </Text>
                    ))}
                    {definition.base && (
                      <Text style={styles.meaning} numberOfLines={5}>
                        <Text style={styles.part}>{definition.base.word} </Text>
                        {definition.base.meaning.text}
                      </Text>
                    )}
                    <Text style={styles.source}>
                      <Text
                        accessibilityRole="link"
                        style={styles.sourceLink}
                        onPress={() => Linking.openURL(definition.sourceUrl)}
                      >
                        Wiktionary
                      </Text>
                      {' via FreeDictionaryAPI.com'}
                    </Text>
                  </View>
                )}
              </View>
            )}
            {status === 'invalid' && (
              <View style={[styles.result, { backgroundColor: '#fee2e2', borderColor: '#fca5a5' }]}>
                <Text style={[styles.resultTitle, { color: '#b91c1c' }]}>✗ Not Found</Text>
                <Text style={[styles.resultSub, { color: '#dc2626' }]}>&quot;{word}&quot; is not in the dictionary</Text>
              </View>
            )}
            {error && (
              <View style={[styles.result, { backgroundColor: '#fef3c7', borderColor: '#fcd34d' }]}>
                <Text style={[styles.resultSub, { color: '#b45309' }]}>{error}</Text>
              </View>
            )}
            <Text style={styles.hint}>This checker is independent of the board - use it to look up any word.</Text>
          </View>
          <View style={styles.footer}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: word.length < 2 || status === 'checking' }}
              disabled={word.length < 2 || status === 'checking'}
              style={[modalStyles.primaryBtn, (word.length < 2 || status === 'checking') && { opacity: 0.5 }]}
              onPress={handleCheck}
            >
              <Text style={modalStyles.primaryBtnText}>{status === 'checking' ? 'Checking...' : 'Check Word'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" style={styles.closeBtn} onPress={close}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles((theme) => ({
  sub: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: alpha(theme.colors.onPrimary, 0.7) },
  body: { padding: 20 },
  input: {
    borderWidth: 2, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12, fontSize: 20,
    fontFamily: theme.fontFamily.bold, letterSpacing: 3, textAlign: 'center', color: theme.colors.primary, marginBottom: 12,
  },
  result: { padding: 14, borderWidth: 1, borderRadius: 8, alignItems: 'center', marginBottom: 12 },
  resultTitle: { fontFamily: theme.fontFamily.bold, fontSize: 18 },
  resultSub: { fontFamily: theme.fontFamily.regular, fontSize: 14 },
  lookingUp: { fontFamily: theme.fontFamily.regular, fontSize: 13, color: '#166534', marginTop: 10 },
  definition: { alignSelf: 'stretch', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#86efac', gap: 6 },
  meaning: { fontFamily: theme.fontFamily.regular, fontSize: 15, lineHeight: 21, color: '#14532d' },
  part: { fontFamily: theme.fontFamily.bold },
  source: { fontFamily: theme.fontFamily.regular, fontSize: 11, color: '#166534' },
  sourceLink: { textDecorationLine: 'underline' },
  hint: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: alpha(theme.colors.primary, 0.5), textAlign: 'center' },
  footer: { paddingHorizontal: 20, paddingBottom: 20, gap: 8 },
  closeBtn: { paddingVertical: 8, alignItems: 'center' },
  closeText: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: alpha(theme.colors.primary, 0.5) },
}));
