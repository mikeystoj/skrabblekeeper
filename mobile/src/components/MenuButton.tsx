import { Ionicons } from '@expo/vector-icons';
import { Pressable } from 'react-native';
import { useLanguage } from '@/context/LanguageContext';
import { makeStyles, useTheme } from '@/context/ThemeContext';

/** `onBoard`: sits in the board's dark frame rather than on the page. */
export function MenuButton({ onPress, onBoard = false }: { onPress: () => void; onBoard?: boolean }) {
  const theme = useTheme();
  const styles = useStyles();
  const { t } = useLanguage();
  return (
    <Pressable
      testID="open-menu"
      accessibilityRole="button"
      accessibilityLabel={t.app.menu}
      style={[styles.button, !onBoard && styles.onPage]}
      onPress={onPress}
    >
      <Ionicons name="menu" size={26} color={onBoard ? theme.colors.onPrimary : theme.colors.primary} />
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  button: { width: 44, height: 44, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  onPage: { backgroundColor: theme.colors.surface },
}));
