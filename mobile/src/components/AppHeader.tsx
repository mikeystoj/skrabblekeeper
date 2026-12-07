import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SUPPORTED_LANGUAGES } from '@shared/i18n';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { usePro } from '@/context/ProContext';
import { theme } from '@/theme';
import { FlagIcon } from './FlagIcon';
import { InfoModal } from './InfoModal';
import { LanguagePicker } from './LanguagePicker';
import { NewGameModal } from './NewGameModal';

interface Props {
  onOpenPro: () => void;
  onOpenSettings: () => void;
  onOpenHistory: () => void;
}

const navy = theme.colors.navy;

export function AppHeader({ onOpenPro, onOpenSettings, onOpenHistory }: Props) {
  const { state, dispatch } = useGame();
  const { isPro } = usePro();
  const { t, language } = useLanguage();
  const insets = useSafeAreaInsets();
  const [showInfo, setShowInfo] = useState(false);
  const [showLanguage, setShowLanguage] = useState(false);
  const [showNewGame, setShowNewGame] = useState(false);
  const [showProMenu, setShowProMenu] = useState(false);

  const current = SUPPORTED_LANGUAGES.find((l) => l.code === language);

  const newGame = (type: 'NEW_GAME' | 'FULL_NEW_GAME') => {
    dispatch({ type });
    setShowNewGame(false);
  };

  const menuItem = (label: string, icon: keyof typeof Ionicons.glyphMap, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      style={styles.menuItem}
      onPress={() => {
        setShowProMenu(false);
        onPress();
      }}
    >
      <Ionicons name={icon} size={20} color={navy} />
      <Text style={styles.menuText}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 8, paddingLeft: 16 + insets.left, paddingRight: 16 + insets.right }]}>
      <View style={styles.bar}>
        <Text style={styles.logo} numberOfLines={1} accessibilityRole="header">
          Skrabble Keeper
        </Text>
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" accessibilityLabel={t.header.about} style={styles.iconBtn} onPress={() => setShowInfo(true)}>
            <Ionicons name="information-circle-outline" size={24} color={navy} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Language" style={styles.iconBtn} onPress={() => setShowLanguage(true)}>
            {current && <FlagIcon code={current.code} />}
          </Pressable>
          {isPro ? (
            <Pressable accessibilityRole="button" style={styles.proBtn} onPress={() => setShowProMenu((v) => !v)}>
              <Ionicons name="star-outline" size={16} color={theme.colors.tan} />
              <Text style={styles.proText}>Pro</Text>
              <Ionicons name={showProMenu ? 'chevron-up' : 'chevron-down'} size={14} color={theme.colors.cream2} />
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" style={[styles.proBtn, styles.keeperPro]} onPress={onOpenPro}>
              <Text style={[styles.proText, { color: navy }]}>{t.header.keeperPro}</Text>
            </Pressable>
          )}
          {state.gameStarted && (
            <Pressable accessibilityRole="button" accessibilityLabel={t.header.newGame} style={styles.iconBtn} onPress={() => setShowNewGame(true)}>
              <Ionicons name="refresh" size={22} color={navy} />
            </Pressable>
          )}
        </View>
      </View>

      {isPro && showProMenu && (
        <View style={styles.menu}>
          {menuItem(t.header.gameHistory, 'bar-chart-outline', onOpenHistory)}
          {menuItem(t.header.proSettings, 'settings-outline', onOpenSettings)}
          {menuItem(t.header.manageLicense, 'key-outline', onOpenPro)}
        </View>
      )}

      <InfoModal isOpen={showInfo} onClose={() => setShowInfo(false)} />
      <LanguagePicker isOpen={showLanguage} onClose={() => setShowLanguage(false)} />
      <NewGameModal
        isOpen={showNewGame}
        onClose={() => setShowNewGame(false)}
        onRestartSamePlayers={() => newGame('NEW_GAME')}
        onNewGameNewPlayers={() => newGame('FULL_NEW_GAME')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingBottom: 8, backgroundColor: theme.colors.cream },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  logo: { flexShrink: 1, fontFamily: theme.fontFamily.bold, fontSize: 20, color: navy },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  iconBtn: { padding: 8, minWidth: 40, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  proBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: navy, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 10 },
  keeperPro: { backgroundColor: theme.colors.tan },
  proText: { fontFamily: theme.fontFamily.bold, fontSize: 14, color: theme.colors.cream2 },
  menu: { marginTop: 8, backgroundColor: theme.colors.cream, borderRadius: 8, borderWidth: 1, borderColor: '#e8dfd2', overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e8dfd2' },
  menuText: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: navy },
});
