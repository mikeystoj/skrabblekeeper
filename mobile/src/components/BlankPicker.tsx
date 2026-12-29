import { Pressable, StyleSheet, Text, View } from 'react-native';
import { makeStyles } from '@/context/ThemeContext';

// "Choose letter for blank tile" overlay shown over the Place a Word sheet.
// The chosen letter is stored lowercase by the caller (lowercase = blank, worth 0).
interface BlankPickerProps {
  baseLetters: string[];
  extraLetters: string[];
  buttonSize: number;
  onSelect: (letter: string) => void;
  onClose: () => void;
}

export function BlankPicker({ baseLetters, extraLetters, buttonSize, onSelect, onClose }: BlankPickerProps) {
  const styles = useStyles();
  const btn = { width: buttonSize, height: buttonSize };
  return (
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.title}>Choose letter for blank tile</Text>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10}>
            <Text style={styles.close}>×</Text>
          </Pressable>
        </View>
        <Text style={styles.help}>Blank tiles are worth 0 points but can represent any letter.</Text>
        <View style={styles.grid}>
          {baseLetters.map((letter) => (
            <Pressable
              key={letter}
              testID={`blank-letter-${letter}`}
              accessibilityRole="button"
              onPress={() => onSelect(letter)}
              style={[styles.letterBtn, btn]}
            >
              <Text style={styles.letterText}>{letter}</Text>
            </Pressable>
          ))}
          {extraLetters.map((letter) => (
            <Pressable
              key={letter}
              testID={`blank-letter-${letter}`}
              accessibilityRole="button"
              onPress={() => onSelect(letter)}
              style={[styles.letterBtn, styles.extraBtn, btn]}
            >
              <Text style={[styles.letterText, styles.extraText]}>{letter}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 16,
  },
  card: { backgroundColor: theme.colors.background, borderRadius: 10, padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  title: { fontFamily: theme.fontFamily.bold, fontSize: 15, color: theme.colors.primary, flexShrink: 1 },
  close: { fontSize: 22, lineHeight: 24, color: theme.colors.primary },
  help: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: theme.colors.primary, opacity: 0.6, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  letterBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f5f4', // stone-100
    borderWidth: 1,
    borderColor: '#d6d3d1', // stone-300
    borderRadius: 4,
  },
  letterText: { fontFamily: theme.fontFamily.bold, fontSize: 14, color: '#44403c' }, // stone-700
  extraBtn: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  extraText: { color: theme.colors.onPrimary },
}));
