import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Pressable,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LANGUAGE_CONFIGS } from '@shared/proLetters';
import { useLanguage } from '@/context/LanguageContext';
import { usePro, type ProSettings } from '@/context/ProContext';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { alpha } from '@/theme';
import { FlagIcon } from './FlagIcon';
import { SlidePage } from './SlidePage';
import { useModalStyles } from './ui';

// Port of the web ProSettings: edits a local copy, saved to our server on Save.
export function ProSettingsPage({ onClose }: { onClose: () => void }) {
  const theme = useTheme();
  const styles = useStyles();
  const modalStyles = useModalStyles();
  const { settings, updateSettings } = usePro();
  const { t } = useLanguage();
  const [isSaving, setIsSaving] = useState(false);
  const [local, setLocal] = useState<ProSettings>(settings);
  const [newPlayerName, setNewPlayerName] = useState('');

  // Pick up settings that arrive after the page opened
  const [syncedFrom, setSyncedFrom] = useState(settings);
  if (syncedFrom !== settings) {
    setSyncedFrom(settings);
    setLocal(settings);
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

  const switchColors = { false: theme.colors.border, true: theme.colors.primary };

  return (
    <SlidePage
      title={t.proSettings.title}
      onBack={onClose}
      footer={
        <>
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
        </>
      }
    >
      <View style={styles.content}>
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
                <Ionicons name="remove" size={16} color={theme.colors.primary} />
              </Pressable>
              <Text style={styles.stepValue}>{timerMinutes}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="+"
                style={styles.stepBtn}
                onPress={() => setLocal({ ...local, timerMinutes: Math.min(10, timerMinutes + 1) })}
              >
                <Ionicons name="add" size={16} color={theme.colors.primary} />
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
              placeholderTextColor={alpha(theme.colors.primary, 0.4)}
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
                    <Ionicons name="close" size={16} color={alpha(theme.colors.primary, 0.4)} />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.none}>{t.proSettings.noSavedPlayers}</Text>
          )}
        </View>
      </View>
    </SlidePage>
  );
}

const useStyles = makeStyles((theme) => ({
  flex: { flex: 1 },
  content: { padding: 20, gap: 24 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  h3: { fontFamily: theme.fontFamily.medium, fontSize: 16, color: theme.colors.primary },
  desc: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: alpha(theme.colors.primary, 0.6) },
  text: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: theme.colors.primary },
  small: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: alpha(theme.colors.primary, 0.7) },
  panel: { backgroundColor: theme.colors.onPrimary, borderRadius: 8, padding: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: theme.colors.surface, alignItems: 'center', justifyContent: 'center' },
  stepValue: { width: 32, textAlign: 'center', fontFamily: theme.fontFamily.bold, fontSize: 16, color: theme.colors.primary },
  langRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12,
    borderRadius: 8, borderWidth: 2, borderColor: theme.colors.surface,
  },
  langRowSelected: { borderColor: theme.colors.primary, backgroundColor: alpha(theme.colors.primary, 0.05) },
  langMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  langName: { fontFamily: theme.fontFamily.medium, fontSize: 15, color: theme.colors.primary },
  langLetters: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: alpha(theme.colors.primary, 0.5) },
  primaryChip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, backgroundColor: theme.colors.surface },
  primaryChipOn: { backgroundColor: theme.colors.primary },
  primaryChipText: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: theme.colors.primary },
  primaryChipTextOn: { color: theme.colors.onPrimary },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: theme.colors.surface, borderRadius: 4 },
  chipLetter: { fontFamily: theme.fontFamily.bold, fontSize: 14, color: theme.colors.primary },
  chipPts: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: alpha(theme.colors.primary, 0.5) },
  playerChip: { gap: 8, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  addRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  input: {
    flex: 1, borderWidth: 2, borderColor: theme.colors.surface, borderRadius: 8, backgroundColor: theme.colors.white,
    paddingHorizontal: 12, paddingVertical: 8, fontSize: 14, fontFamily: theme.fontFamily.regular, color: theme.colors.primary,
  },
  addBtn: { backgroundColor: theme.colors.primary, borderRadius: 8, paddingHorizontal: 16, justifyContent: 'center' },
  addBtnText: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: theme.colors.onPrimary },
  none: { fontFamily: theme.fontFamily.regular, fontSize: 14, fontStyle: 'italic', color: alpha(theme.colors.primary, 0.4) },
  cancelBtn: { paddingVertical: 8, alignItems: 'center' },
  cancelText: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: alpha(theme.colors.primary, 0.5) },
}));
