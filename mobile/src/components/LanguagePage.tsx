import { Pressable, StyleSheet, Text } from 'react-native';
import { SUPPORTED_LANGUAGES, type Language } from '@shared/i18n';
import { useLanguage } from '@/context/LanguageContext';
import { makeStyles } from '@/context/ThemeContext';
import { FlagIcon } from './FlagIcon';
import { SlidePage } from './SlidePage';

export function LanguagePage({ onBack }: { onBack: () => void }) {
  const styles = useStyles();
  const { language, setLanguage, t } = useLanguage();
  return (
    <SlidePage title={t.app.language} onBack={onBack}>
      {SUPPORTED_LANGUAGES.map((lang) => {
        const selected = lang.code === language;
        return (
          <Pressable
            key={lang.code}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[styles.row, selected && styles.rowSelected]}
            onPress={() => {
              setLanguage(lang.code as Language);
              onBack();
            }}
          >
            <FlagIcon code={lang.code} />
            <Text style={[styles.label, selected && styles.labelSelected]}>{lang.nativeName}</Text>
          </Pressable>
        );
      })}
    </SlidePage>
  );
}

const useStyles = makeStyles((theme) => ({
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.surface,
  },
  rowSelected: { backgroundColor: theme.colors.surface },
  label: { fontFamily: theme.fontFamily.regular, fontSize: 16, color: theme.colors.primary },
  labelSelected: { fontFamily: theme.fontFamily.semibold },
}));
