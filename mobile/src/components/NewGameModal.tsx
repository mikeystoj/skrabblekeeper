import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLanguage } from '@/context/LanguageContext';
import { theme } from '@/theme';
import { modalStyles } from './ui';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onRestartSamePlayers: () => void;
  onNewGameNewPlayers: () => void;
}

export function NewGameModal({ isOpen, onClose, onRestartSamePlayers, onNewGameNewPlayers }: Props) {
  const { t } = useLanguage();
  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={modalStyles.backdrop} onPress={onClose}>
        <Pressable style={modalStyles.card} onPress={() => {}}>
          <View style={modalStyles.header}>
            <Text style={modalStyles.title}>{t.newGameModal.title}</Text>
          </View>
          <View style={styles.body}>
            <Pressable accessibilityRole="button" style={styles.option} onPress={onRestartSamePlayers}>
              <Text style={styles.optionTitle}>{t.newGameModal.restartSamePlayers}</Text>
              <Text style={styles.optionSub}>{t.newGameModal.keepScoresReset}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" style={styles.option} onPress={onNewGameNewPlayers}>
              <Text style={styles.optionTitle}>{t.newGameModal.newPlayers}</Text>
              <Text style={styles.optionSub}>{t.newGameModal.startFresh}</Text>
            </Pressable>
          </View>
          <View style={styles.footer}>
            <Pressable accessibilityRole="button" style={modalStyles.primaryBtn} onPress={onClose}>
              <Text style={modalStyles.primaryBtnText}>{t.common.cancel}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 8 },
  option: { backgroundColor: '#e8dfd2', borderRadius: 8, paddingVertical: 12, paddingHorizontal: 16 },
  optionTitle: { fontFamily: theme.fontFamily.semibold, fontSize: 16, color: theme.colors.navy },
  optionSub: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: theme.colors.navy, opacity: 0.7 },
  footer: { paddingHorizontal: 16, paddingBottom: 16 },
});
