import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '@/context/LanguageContext';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { alpha } from '@/theme';

interface Props {
  title: string;
  subtitle?: string;
  onBack: () => void;
  /** Fixed below the content, e.g. a Save button. */
  footer?: ReactNode;
  /** Set false when the content scrolls itself (a FlatList). */
  scroll?: boolean;
  children: ReactNode;
}

// One full-height page inside the slide-over menu. The ScrollView fills the page and is not
// nested in a Pressable, so long pages always scroll to the end.
export function SlidePage({ title, subtitle, onBack, footer, scroll = true, children }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 16);

  return (
    <View style={styles.page}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={t.common.back} hitSlop={10} style={styles.back} onPress={onBack}>
          <Ionicons name="arrow-back" size={22} color={theme.colors.onPrimary} />
        </Pressable>
        <View style={styles.flex}>
          <Text style={styles.title} accessibilityRole="header">{title}</Text>
          {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
      </View>
      {scroll ? (
        <ScrollView
          testID="page-scroll"
          style={styles.flex}
          contentContainerStyle={{ paddingBottom: footer ? 16 : bottom }}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={styles.flex}>{children}</View>
      )}
      {footer && <View style={[styles.footer, { paddingBottom: bottom }]}>{footer}</View>}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  flex: { flex: 1 },
  page: { flex: 1, backgroundColor: theme.colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingBottom: 14, backgroundColor: theme.colors.primary },
  back: { padding: 6 },
  title: { fontFamily: theme.fontFamily.bold, fontSize: 18, color: theme.colors.onPrimary },
  subtitle: { fontFamily: theme.fontFamily.regular, fontSize: 13, color: alpha(theme.colors.onPrimary, 0.75), marginTop: 2 },
  footer: { paddingHorizontal: 20, paddingTop: 12, gap: 4, borderTopWidth: 1, borderTopColor: theme.colors.surface },
}));
