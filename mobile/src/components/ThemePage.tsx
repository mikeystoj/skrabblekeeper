import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';
import { useLanguage } from '@/context/LanguageContext';
import { usePro } from '@/context/ProContext';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { THEME_IDS, themes, type ThemeId } from '@/theme';
import { SlidePage } from './SlidePage';

// Colour themes (Pro). Applied and saved as soon as one is tapped.
export function ThemePage({ onBack, onOpenPro }: { onBack: () => void; onOpenPro: () => void }) {
  const theme = useTheme();
  const styles = useStyles();
  const { isPro, updateSettings } = usePro();
  const { t } = useLanguage();
  const names: Record<ThemeId, string> = {
    classic: t.app.themeClassic,
    forest: t.app.themeForest,
    berry: t.app.themeBerry,
    slate: t.app.themeSlate,
  };

  return (
    <SlidePage title={t.app.theme} subtitle={t.app.themeDesc} onBack={onBack}>
      <View style={styles.content} accessibilityRole="radiogroup">
        {THEME_IDS.map((id) => {
          const option = themes[id];
          const selected = theme.id === id;
          const swatches = [option.multiplier.TW, option.multiplier.DW, option.multiplier.TL, option.multiplier.DL];
          return (
            <Pressable
              key={id}
              testID={`theme-${id}`}
              accessibilityRole="radio"
              accessibilityLabel={names[id]}
              accessibilityState={{ checked: selected }}
              style={[styles.option, { backgroundColor: option.colors.background }, selected && { borderColor: option.colors.primary }]}
              onPress={() => (isPro ? void updateSettings({ theme: id }) : onOpenPro())}
            >
              <View style={[styles.preview, { backgroundColor: option.colors.primary }]}>
                {swatches.map((s) => (
                  <View key={s.label} style={[styles.square, { backgroundColor: s.bg }]}>
                    <Text style={[styles.squareText, { color: s.text }]}>{s.label}</Text>
                  </View>
                ))}
                <View style={[styles.square, { backgroundColor: option.tile.placed.bg }]}>
                  <Text style={[styles.tileText, { color: option.tile.placed.text }]}>K</Text>
                </View>
              </View>
              <Text style={[styles.name, { color: option.colors.primary }]}>{names[id]}</Text>
              {selected && <Ionicons name="checkmark-circle" size={22} color={option.colors.primary} />}
            </Pressable>
          );
        })}
      </View>
    </SlidePage>
  );
}

const useStyles = makeStyles((theme) => ({
  content: { padding: 20, gap: 12 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 10, borderWidth: 2, borderColor: theme.colors.surface },
  preview: { flexDirection: 'row', gap: 2, padding: 4, borderRadius: 6 },
  square: { width: 24, height: 24, borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
  squareText: { fontFamily: theme.fontFamily.medium, fontSize: 9 },
  tileText: { fontFamily: theme.fontFamily.bold, fontSize: 14 },
  name: { flex: 1, fontFamily: theme.fontFamily.semibold, fontSize: 16 },
}));
