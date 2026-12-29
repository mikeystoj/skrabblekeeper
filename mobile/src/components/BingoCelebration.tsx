import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { BINGO_BONUS } from '@shared/constants';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { alpha, type Theme } from '@/theme';

// Bingo (all 7 tiles) celebration: falling confetti and "+50", closes after 4 seconds or on tap.
// Port of BingoConfetti in src/components/Board.tsx, with plain Animated views.

const confettiColors = (theme: Theme) => [theme.colors.primary, theme.colors.accent, theme.colors.onPrimary, theme.colors.primaryMid, theme.colors.surface, '#ffd700', '#ff6b6b', '#4ecdc4'];
const PIECES = 60;

interface Piece {
  id: number;
  left: number; // 0..1 of width
  delay: number;
  duration: number;
  color: string;
  size: number;
  rotation: number;
  round: boolean;
  progress: Animated.Value;
}

export interface BingoStrings {
  title: string;
  subtitle: string;
  bonusPoints: string;
  letsGo: string;
}

export function BingoCelebration({ onComplete, t }: { onComplete: () => void; t: BingoStrings }) {
  const styles = useStyles();
  const { width, height } = useWindowDimensions();
  const colors = confettiColors(useTheme());

  useEffect(() => {
    const timer = setTimeout(onComplete, 4000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  // Generate confetti pieces once (lazy initializer keeps render pure)
  const [pieces] = useState<Piece[]>(() =>
    Array.from({ length: PIECES }, (_, id) => ({
      id,
      left: Math.random(),
      delay: Math.random() * 500,
      duration: 2000 + Math.random() * 2000,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 6 + Math.random() * 8,
      rotation: Math.random() * 360,
      round: Math.random() > 0.5,
      progress: new Animated.Value(0),
    })),
  );
  const [pop] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const anim = Animated.parallel([
      Animated.spring(pop, { toValue: 1, friction: 5, useNativeDriver: true }),
      ...pieces.map((p) =>
        Animated.timing(p.progress, {
          toValue: 1,
          duration: p.duration,
          delay: p.delay,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ),
    ]);
    anim.start();
    return () => anim.stop();
  }, [pieces, pop]);

  return (
    <Pressable
      testID="bingo-overlay"
      style={styles.overlay}
      onPress={onComplete}
      accessibilityRole="button"
      accessibilityLabel={`${t.title} ${t.letsGo}`}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {pieces.map((p) => (
          <Animated.View
            key={p.id}
            style={{
              position: 'absolute',
              left: p.left * width,
              top: -20,
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              borderRadius: p.round ? p.size / 2 : 2,
              transform: [
                { translateY: p.progress.interpolate({ inputRange: [0, 1], outputRange: [0, height + 40] }) },
                {
                  rotate: p.progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [`${p.rotation}deg`, `${p.rotation + 720}deg`],
                  }),
                },
              ],
            }}
          />
        ))}
      </View>
      <Animated.View
        style={[
          styles.card,
          { opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] },
        ]}
      >
        <Text style={styles.emoji}>🎉</Text>
        <Text style={styles.title}>{t.title}</Text>
        <Text style={styles.subtitle}>{t.subtitle}</Text>
        <Text style={styles.bonus}>
          +{BINGO_BONUS} {t.bonusPoints}
        </Text>
        <Pressable style={styles.button} onPress={onComplete} accessibilityRole="button">
          <Text style={styles.buttonText}>{t.letsGo}</Text>
        </Pressable>
      </Animated.View>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 24,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  emoji: { fontSize: 36, marginBottom: 8 },
  title: { fontFamily: theme.fontFamily.bold, fontSize: 24, color: theme.colors.onPrimary, marginBottom: 4 },
  subtitle: { fontFamily: theme.fontFamily.medium, fontSize: 15, color: theme.colors.accent },
  bonus: { fontFamily: theme.fontFamily.regular, fontSize: 13, color: alpha(theme.colors.onPrimary, 0.7), marginTop: 8 },
  button: { marginTop: 16, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: theme.colors.accent, borderRadius: 8 },
  buttonText: { fontFamily: theme.fontFamily.bold, fontSize: 14, color: theme.colors.primary },
}));
