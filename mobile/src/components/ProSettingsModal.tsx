import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LANGUAGE_CONFIGS } from '@shared/proLetters';
import { useLanguage } from '@/context/LanguageContext';
import { usePro, type ProSettings } from '@/context/ProContext';
import { theme } from '@/theme';
import { FlagIcon } from './FlagIcon';
import { modalStyles } from './ui';

// Port of the web ProSettings: edits a local copy, saved to Supabase on Save.
export function ProSettingsModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { settings, updateSettings, isPro } = usePro();
  const { t } = useLanguage();
  const [isSaving, setIsSaving] = useState(false);
  const [local, setLocal] = useState<ProSettings>(settings);
  const [newPlayerName, setNewPlayerName] = useState('');

  // Re-sync the local copy when the modal opens or settings change (adjust-state-during-render pattern)
  const [syncedFrom, setSyncedFrom] = useState<{ isOpen: boolean; settings: ProSettings | null }>({
    isOpen: false,
    settings: null,
  });
  if (syncedFrom.isOpen !== isOpen || syncedFrom.settings !== settings) {
    setSyncedFrom({ isOpen, settings });
    if (isOpen) setLocal(settings);
  }

  const handleAddPlayer = () => {
    const name = newPlayerName.trim();
    if (name && !local.savedPlayers?.includes(name)) {
      setLocal({ ...local, savedPlayers: [...(local.savedPlayers || []), name] });
      setNewPlayerName('');
    }
  };

  const handleRemovePlayer = (name: string) => {
    setLocal({ ...local, savedPlayers: (local.savedPlayers || []).filter((p) => p !== name) });
  };

  const handleSave = async () => {
    setIsSaving(true);
    const customLetters: Record<string, { value: number; count: number }> = {};
    local.languages.forEach((lang) => {
      const config = LANGUAGE_CONFIGS[lang];
      if (config?.customLetters) Object.assign(customLetters, config.customLetters);
    });
    await updateSettings({ ...local, customLetters });
    setIsSaving(false);
    onClose();
  };

  const toggleLanguage = (lang: string) => {
    const current = local.languages;
    if (current.includes(lang)) {
      if (current.length > 1) {
        const remaining = current.filter((l) => l !== lang);
        setLocal({ ...local, languages: remaining, dictionary: remaining[0] });
      }
    } else {
      setLocal({ ...local, languages: [...current, lang] });
    }
  };

  const timerMinutes = local.timerMinutes || 2;

  if (!isPro) {
    return (
      <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
        <Pressable style={modalStyles.backdrop} onPress={onClose}>
          <Pressable style={[modalStyles.card, styles.lockedCard]} onPress={() => {}}>
            <Text style={styles.text}>Pro features require an active license.</Text>
            <Pressable accessibilityRole="button" style={[modalStyles.primaryBtn, styles.lockedBtn]} onPress={onClose}>
              <Text style={modalStyles.primaryBtnText}>{t.common.close}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    );
  }

  const switchColors = { false: '#d4c4a8', true: theme.colors.navy };

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={modalStyles.backdrop} onPress={onClose}>
          <Pressable style={modalStyles.card} onPress={() => {}}>
            <View style={modalStyles.header}>
              <Text style={modalStyles.title}>{t.proSettings.title}</Text>
              <Text style={styles.subtitle}>{t.proSettings.languagesDesc}</Text>
            </View>

            <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
              {/* Turn timer */}
              <View>
                <View style={styles.toggleRow}>
                  <View style={styles.flex}>
                    <Text style={styles.h3}>{t.proSettings.turnTimer}</Text>
                    <Text style={styles.desc}>{t.proSettings.turnTimerDesc}</Text>
                  </View>
                  <Switch
                    accessibilityLabel={t.proSettings.turnTimer}
                    value={local.timerEnabled}
                    onValueChange={(v) => setLocal({ ...local, timerEnabled: v })}
                    trackColor={switchColors}
                    thumbColor={theme.colors.white}
                  />
                </View>
                {local.timerEnabled && (
                  <View style={[styles.panel, styles.stepper]}>
                    <Text style={styles.text}>{t.proSettings.minutes}:</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="-"
                      style={styles.stepBtn}
                      onPress={() => setLocal({ ...local, timerMinutes: Math.max(1, timerMinutes - 1) })}
                    >
                      <Ionicons name="remove" size={16} color={theme.colors.navy} />
                    </Pressable>
                    <Text style={styles.stepValue}>{timerMinutes}</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="+"
                      style={styles.stepBtn}
                      onPress={() => setLocal({ ...local, timerMinutes: Math.min(10, timerMinutes + 1) })}
                    >
                      <Ionicons name="add" size={16} color={theme.colors.navy} />
                    </Pressable>
                  </View>
                )}
              </View>

              {/* Word checker */}
              <View>
                <View style={styles.toggleRow}>
                  <View style={styles.flex}>
                    <Text style={styles.h3}>{t.proSettings.wordChecker}</Text>
                    <Text style={styles.desc}>{t.proSettings.wordCheckerDesc}</Text>
                  </View>
                  <Switch
                    accessibilityLabel={t.proSettings.wordChecker}
                    value={local.wordChecker}
                    onValueChange={(v) => setLocal({ ...local, wordChecker: v })}
                    trackColor={switchColors}
                    thumbColor={theme.colors.white}
                  />
                </View>
                {local.wordChecker && (
                  <View style={styles.panel}>
                    <Text style={styles.small}>
                      When enabled, a &quot;Check&quot; button appears in the letter picker to validate words before placing them.
                    </Text>
                  </View>
                )}
              </View>

              {/* Languages */}
              <View>
                <Text style={styles.h3}>{t.proSettings.languages}</Text>
                <Text style={[styles.desc, { marginBottom: 10 }]}>{t.proSettings.languagesDesc}</Text>
                <View style={{ gap: 8 }}>
                  {Object.entries(LANGUAGE_CONFIGS).map(([code, config]) => {
                    const selected = local.languages.includes(code);
                    const primary = local.dictionary === code;
                    return (
                      <View key={code} style={[styles.langRow, selected && styles.langRowSelected]}>
                        <Pressable
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: selected }}
                          style={styles.langMain}
                          onPress={() => toggleLanguage(code)}
                        >
                          <FlagIcon code={code} width={24} height={16} />
                          <View>
                            <Text style={styles.langName}>{config.name}</Text>
                            {config.customLetters && (
                              <Text style={styles.langLetters}>+{Object.keys(config.customLetters).join(', ')}</Text>
                            )}
                          </View>
                        </Pressable>
                        {selected && (
                          <Pressable
                            accessibilityRole="button"
                            style={[styles.primaryChip, primary && styles.primaryChipOn]}
                            onPress={() => setLocal({ ...local, dictionary: code })}
                          >
                            <Text style={[styles.primaryChipText, primary && styles.primaryChipTextOn]}>
                              {primary ? 'Primary' : 'Set Primary'}
                            </Text>
                          </Pressable>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>

              {/* Active custom letters */}
              {local.languages.some((l) => LANGUAGE_CONFIGS[l]?.customLetters) && (
                <View>
                  <Text style={[styles.h3, { marginBottom: 8 }]}>Active Custom Letters</Text>
                  <View style={styles.wrap}>
                    {local.languages.flatMap((lang) => {
                      const letters = LANGUAGE_CONFIGS[lang]?.customLetters;
                      if (!letters) return [];
                      return Object.entries(letters).map(([letter, data]) => (
                        <View key={`${lang}-${letter}`} style={styles.chip}>
                          <Text style={styles.chipLetter}>{letter}</Text>
                          <Text style={styles.chipPts}>({data.value}pts)</Text>
                        </View>
                      ));
                    })}
                  </View>
                </View>
              )}

              {/* Saved players */}
              <View>
                <Text style={styles.h3}>{t.proSettings.savedPlayers}</Text>
                <Text style={[styles.desc, { marginBottom: 10 }]}>{t.proSettings.savedPlayersDesc}</Text>
                <View style={styles.addRow}>
                  <TextInput
                    value={newPlayerName}
                    onChangeText={setNewPlayerName}
                    onSubmitEditing={handleAddPlayer}
                    placeholder={t.proSettings.addPlayerName}
                    placeholderTextColor="rgba(30,58,95,0.4)"
                    maxLength={20}
                    style={styles.input}
                  />
                  <Pressable
                    accessibilityRole="button"
                    disabled={!newPlayerName.trim()}
                    style={[styles.addBtn, !newPlayerName.trim() && { opacity: 0.4 }]}
                    onPress={handleAddPlayer}
                  >
                    <Text style={styles.addBtnText}>{t.common.add}</Text>
                  </Pressable>
                </View>
                {(local.savedPlayers?.length || 0) > 0 ? (
                  <View style={styles.wrap}>
                    {local.savedPlayers.map((name) => (
                      <View key={name} style={[styles.chip, styles.playerChip]}>
                        <Text style={styles.text}>{name}</Text>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`${t.common.remove} ${name}`}
                          hitSlop={8}
                          onPress={() => handleRemovePlayer(name)}
                        >
                          <Ionicons name="close" size={16} color="rgba(30,58,95,0.4)" />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.none}>{t.proSettings.noSavedPlayers}</Text>
                )}
              </View>
            </ScrollView>

            <View style={styles.footer}>
              <Pressable
                accessibilityRole="button"
                disabled={isSaving}
                style={[modalStyles.primaryBtn, isSaving && { opacity: 0.5 }]}
                onPress={handleSave}
              >
                <Text style={[modalStyles.primaryBtnText, { fontFamily: theme.fontFamily.bold }]}>
                  {isSaving ? t.common.loading : t.common.save}
                </Text>
              </Pressable>
              <Pressable accessibilityRole="button" style={styles.cancelBtn} onPress={onClose}>
                <Text style={styles.cancelText}>{t.common.cancel}</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const navy = theme.colors.navy;
const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  lockedCard: { padding: 24, alignItems: 'center' },
  lockedBtn: { marginTop: 16, paddingHorizontal: 16 },
  subtitle: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: 'rgba(245,240,232,0.7)' },
  content: { padding: 20, gap: 24 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  h3: { fontFamily: theme.fontFamily.medium, fontSize: 16, color: navy },
  desc: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: 'rgba(30,58,95,0.6)' },
  text: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: navy },
  small: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: 'rgba(30,58,95,0.7)' },
  panel: { backgroundColor: theme.colors.cream2, borderRadius: 8, padding: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#e8dfd2', alignItems: 'center', justifyContent: 'center' },
  stepValue: { width: 32, textAlign: 'center', fontFamily: theme.fontFamily.bold, fontSize: 16, color: navy },
  langRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12,
    borderRadius: 8, borderWidth: 2, borderColor: '#e8dfd2',
  },
  langRowSelected: { borderColor: navy, backgroundColor: 'rgba(30,58,95,0.05)' },
  langMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  langName: { fontFamily: theme.fontFamily.medium, fontSize: 15, color: navy },
  langLetters: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: 'rgba(30,58,95,0.5)' },
  primaryChip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, backgroundColor: '#e8dfd2' },
  primaryChipOn: { backgroundColor: navy },
  primaryChipText: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: navy },
  primaryChipTextOn: { color: theme.colors.cream2 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: '#e8dfd2', borderRadius: 4 },
  chipLetter: { fontFamily: theme.fontFamily.bold, fontSize: 14, color: navy },
  chipPts: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: 'rgba(30,58,95,0.5)' },
  playerChip: { gap: 8, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  addRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  input: {
    flex: 1, borderWidth: 2, borderColor: '#e8dfd2', borderRadius: 8, backgroundColor: theme.colors.white,
    paddingHorizontal: 12, paddingVertical: 8, fontSize: 14, fontFamily: theme.fontFamily.regular, color: navy,
  },
  addBtn: { backgroundColor: navy, borderRadius: 8, paddingHorizontal: 16, justifyContent: 'center' },
  addBtnText: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: theme.colors.cream2 },
  none: { fontFamily: theme.fontFamily.regular, fontSize: 14, fontStyle: 'italic', color: 'rgba(30,58,95,0.4)' },
  footer: { paddingHorizontal: 20, paddingVertical: 16, gap: 8, borderTopWidth: 1, borderTopColor: '#e8dfd2' },
  cancelBtn: { paddingVertical: 8, alignItems: 'center' },
  cancelText: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: 'rgba(30,58,95,0.5)' },
});
