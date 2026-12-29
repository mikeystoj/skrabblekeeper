import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { useLanguage } from '@/context/LanguageContext';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { alpha } from '@/theme';

interface Props {
  minutes: number;
  onPass: () => void;
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Remount with a new `key` to reset (per player / minutes change). No auto-pass at 0.
export function TurnTimer({ minutes, onPass }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const { t } = useLanguage();
  const [remaining, setRemaining] = useState(minutes * 60);
  const [running, setRunning] = useState(true);
  const expired = remaining <= 0;

  useEffect(() => {
    if (!running || remaining <= 0) return;
    const id = setInterval(() => {
      setRemaining((r) => Math.max(0, r - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [running, remaining]);

  useEffect(() => {
    if (remaining === 0) {
      setRunning(false);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)?.catch?.(() => {});
    }
  }, [remaining]);

  // Pulse the display while it is in the last 10 seconds and running.
  const pulse = useRef(new Animated.Value(1)).current;
  const urgent = running && remaining > 0 && remaining <= 10;
  useEffect(() => {
    if (!urgent) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.35, duration: 500, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [urgent, pulse]);

  const color = remaining <= 10 ? '#ef4444' : remaining <= 30 ? '#f97316' : theme.colors.primary;

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Ionicons name="time-outline" size={16} color={alpha(theme.colors.primary, 0.6)} />
        <Animated.Text style={[styles.time, { color, opacity: pulse }]} testID="timer-display">
          {formatTime(remaining)}
        </Animated.Text>
        {!expired && (
          <Pressable
            testID="timer-toggle"
            accessibilityRole="button"
            accessibilityLabel={running ? 'Pause timer' : 'Resume timer'}
            style={[styles.toggle, { backgroundColor: running ? theme.colors.primary : '#f59e0b' }]}
            onPress={() => setRunning((r) => !r)}
          >
            <Ionicons name={running ? 'pause' : 'play'} size={16} color="#fff" />
          </Pressable>
        )}
      </View>
      {!running && !expired && <Text style={styles.paused}>{t.gameControls.timerPaused}</Text>}
      {expired && (
        <View style={styles.expired}>
          <Text style={styles.expiredText}>Time&apos;s up!</Text>
          <Pressable accessibilityRole="button" style={styles.passBtn} onPress={onPass}>
            <Text style={styles.passText}>{t.gameControls.passTurn}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  wrap: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: theme.colors.border },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  time: { fontFamily: theme.fontFamily.bold, fontSize: 28, fontVariant: ['tabular-nums'] },
  toggle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  paused: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: '#d97706', textAlign: 'center', marginTop: 4 },
  expired: { marginTop: 8, backgroundColor: '#fee2e2', borderColor: '#fca5a5', borderWidth: 1, borderRadius: 6, padding: 8, alignItems: 'center' },
  expiredText: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: '#dc2626' },
  passBtn: { marginTop: 4, backgroundColor: '#ef4444', borderRadius: 4, paddingHorizontal: 12, paddingVertical: 4 },
  passText: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: '#fff' },
}));
