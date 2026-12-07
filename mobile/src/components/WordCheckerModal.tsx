import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { checkWord } from '@/lib/api';
import { theme } from '@/theme';
import { modalStyles } from './ui';

type Status = 'idle' | 'checking' | 'valid' | 'invalid';

// Standalone dictionary lookup, independent of the board. Hard-coded English as on the web.
export function WordCheckerModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [word, setWord] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setWord('');
    setStatus('idle');
    setError(null);
    onClose();
  };

  const handleCheck = async () => {
    if (word.length < 2) return;
    setStatus('checking');
    setError(null);
    const result = await checkWord(word.toUpperCase());
    if (result) {
      setStatus(result.isValid ? 'valid' : 'invalid');
    } else {
      setError('Check failed');
      setStatus('idle');
    }
  };

  const borderColor = status === 'valid' ? '#22c55e' : status === 'invalid' ? '#f87171' : '#d4c4a8';

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Pressable style={modalStyles.backdrop} onPress={close}>
        <Pressable style={modalStyles.card} onPress={() => {}}>
          <View style={modalStyles.header}>
            <Text style={modalStyles.title}>Word Checker</Text>
            <Text style={styles.sub}>Check if a word is valid</Text>
          </View>
          <View style={styles.body}>
            <TextInput
              testID="checker-input"
              value={word}
              onChangeText={(v) => {
                setWord(v.toUpperCase().replace(/[^A-Z]/g, ''));
                setStatus('idle');
              }}
              onSubmitEditing={handleCheck}
              placeholder="Type a word..."
              placeholderTextColor="#9ca3af"
              maxLength={15}
              autoFocus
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

const styles = StyleSheet.create({
  sub: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: 'rgba(245,240,232,0.7)' },
  body: { padding: 20 },
  input: {
    borderWidth: 2, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12, fontSize: 20,
    fontFamily: theme.fontFamily.bold, letterSpacing: 3, textAlign: 'center', color: theme.colors.navy, marginBottom: 12,
  },
  result: { padding: 14, borderWidth: 1, borderRadius: 8, alignItems: 'center', marginBottom: 12 },
  resultTitle: { fontFamily: theme.fontFamily.bold, fontSize: 18 },
  resultSub: { fontFamily: theme.fontFamily.regular, fontSize: 14 },
  hint: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: 'rgba(30,58,95,0.5)', textAlign: 'center' },
  footer: { paddingHorizontal: 20, paddingBottom: 20, gap: 8 },
  closeBtn: { paddingVertical: 8, alignItems: 'center' },
  closeText: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: 'rgba(30,58,95,0.5)' },
});
