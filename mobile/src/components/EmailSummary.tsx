import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Keyboard, Pressable, Text, TextInput, View } from 'react-native';
import { buildGameSummary, isEmail } from '@shared/gameSummary';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { sendGameSummary } from '@/lib/api';
import { alpha } from '@/theme';

type Status = 'closed' | 'open' | 'invalid' | 'sending' | 'failed' | 'sent';

interface Props {
  getDurationMinutes: () => number;
  /** The form needs the room above the keyboard, so the screen hides its other content while it's open. */
  onFormToggle: (open: boolean) => void;
}

/** Optional extra on the End Game screen: email the board, scores and words to yourself. */
export function EmailSummary({ getDurationMinutes, onFormToggle }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const { state } = useGame();
  const { t, language } = useLanguage();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('closed');

  const deliver = async (address: string) => {
    const sent = await sendGameSummary(address, buildGameSummary(state, getDurationMinutes()), language);
    setStatus(sent ? 'sent' : 'failed');
    if (sent) onFormToggle(false);
  };

  const send = () => {
    const address = email.trim();
    if (!isEmail(address)) {
      setStatus('invalid');
      return;
    }
    Keyboard.dismiss();
    setStatus('sending');
    void deliver(address);
  };

  if (status === 'closed') {
    return (
      <Pressable accessibilityRole="button" style={styles.offer} onPress={() => { setStatus('open'); onFormToggle(true); }}>
        <Ionicons name="mail-outline" size={18} color={theme.colors.primary} />
        <Text style={styles.offerText}>{t.app.summaryOffer}</Text>
      </Pressable>
    );
  }

  if (status === 'sent') {
    return (
      <View style={styles.offer} accessibilityLiveRegion="polite">
        <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
        <Text style={styles.offerText}>{t.app.summarySent}</Text>
      </View>
    );
  }

  const sending = status === 'sending';
  return (
    <View style={styles.form}>
      <Text style={styles.hint}>{t.app.summaryHint}</Text>
      <TextInput
        testID="summary-email"
        accessibilityLabel={t.app.summaryEmail}
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          setStatus('open');
        }}
        onSubmitEditing={send}
        editable={!sending}
        autoFocus
        placeholder={t.app.summaryEmail}
        placeholderTextColor="#9ca3af"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={254}
        returnKeyType="send"
        style={styles.input}
      />
      {(status === 'invalid' || status === 'failed') && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {status === 'invalid' ? t.app.summaryInvalid : t.app.summaryFailed}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: sending }}
        disabled={sending}
        style={[styles.send, sending && { opacity: 0.5 }]}
        onPress={send}
      >
        <Text style={styles.offerText}>{sending ? t.app.summarySending : t.app.summarySend}</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  offer: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12,
    borderWidth: 1, borderColor: theme.colors.border, borderRadius: 8, marginTop: 8,
  },
  offerText: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: theme.colors.primary, flexShrink: 1 },
  form: { borderWidth: 1, borderColor: theme.colors.border, borderRadius: 8, padding: 12, gap: 10, marginTop: 8 },
  hint: { fontFamily: theme.fontFamily.regular, fontSize: 13, lineHeight: 18, color: alpha(theme.colors.primary, 0.7) },
  input: {
    borderWidth: 1, borderColor: theme.colors.border, borderRadius: 8, paddingHorizontal: 12, minHeight: 44, fontSize: 16,
    fontFamily: theme.fontFamily.regular, color: theme.colors.primary, backgroundColor: '#fff',
  },
  error: { fontFamily: theme.fontFamily.regular, fontSize: 13, color: '#b91c1c' },
  send: { backgroundColor: theme.colors.accent, borderRadius: 8, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
}));
