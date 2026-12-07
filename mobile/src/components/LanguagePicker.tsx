import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SUPPORTED_LANGUAGES, type Language } from '@shared/i18n';
import { useLanguage } from '@/context/LanguageContext';
import { theme } from '@/theme';
import { FlagIcon } from './FlagIcon';
import { modalStyles } from './ui';

export function LanguagePicker({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { language, setLanguage } = useLanguage();
  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={modalStyles.backdrop} onPress={onClose}>
        <Pressable style={modalStyles.card} onPress={() => {}}>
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
                  onClose();
                }}
              >
                <FlagIcon code={lang.code} />
                <Text style={[styles.label, selected && styles.labelSelected]}>{lang.nativeName}</Text>
              </Pressable>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e8dfd2',
  },
  rowSelected: { backgroundColor: '#e8dfd2' },
  label: { fontFamily: theme.fontFamily.regular, fontSize: 16, color: theme.colors.navy },
  labelSelected: { fontFamily: theme.fontFamily.semibold },
});
