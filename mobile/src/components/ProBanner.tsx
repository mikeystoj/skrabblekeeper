import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';
import { useLanguage } from '@/context/LanguageContext';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { alpha } from '@/theme';

// Store-safe Pro promo: app copy only, never the web price promo.
export function ProBanner({ onPress }: { onPress: () => void }) {
  const theme = useTheme();
  const styles = useStyles();
  const { t } = useLanguage();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.banner}>
      <View style={styles.icon}>
        <Ionicons name="sparkles-outline" size={16} color={theme.colors.accent} />
      </View>
      <Text style={styles.text}>{t.app.proBanner}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  banner: {
    marginTop: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: alpha(theme.colors.accent, 0.2),
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, fontFamily: theme.fontFamily.semibold, fontSize: 13, color: theme.colors.onPrimary },
}));
