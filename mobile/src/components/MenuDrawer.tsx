import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SUPPORTED_LANGUAGES } from '@shared/i18n';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { usePro } from '@/context/ProContext';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { AboutPage } from './AboutPage';
import { FlagIcon } from './FlagIcon';
import { GameHistoryPage } from './GameHistoryPage';
import { GameSettingsPage } from './GameSettingsPage';
import { LanguagePage } from './LanguagePage';
import { Logo } from './Logo';
import { NewGamePage } from './NewGamePage';
import { ProPage } from './ProPage';
import { ProSettingsPage } from './ProSettingsPage';
import { ThemePage } from './ThemePage';

export type DrawerPage =
  | 'menu' | 'newGame' | 'gameSettings' | 'pro' | 'proSettings' | 'theme' | 'history' | 'language' | 'about';

interface Props {
  /** Page to open on, or null when closed. Back from this page closes the drawer. */
  openPage: DrawerPage | null;
  onClose: () => void;
}

// Slide-over menu. Every page lives in this one Modal: iOS can't present a second modal
// while another is still being dismissed.
export function MenuDrawer({ openPage, onClose }: Props) {
  return (
    <Modal
      visible={openPage !== null}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      {openPage !== null && <DrawerPanel root={openPage} onClose={onClose} />}
    </Modal>
  );
}

function DrawerPanel({ root, onClose }: { root: DrawerPage; onClose: () => void }) {
  const styles = useStyles();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const [page, setPage] = useState<DrawerPage>(root);
  const panelWidth = Math.min(width * 0.9, 440);
  const [slide] = useState(() => new Animated.Value(panelWidth));

  useEffect(() => {
    const anim = Animated.timing(slide, {
      toValue: 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [slide]);

  const back = () => (page === root ? onClose() : setPage(root));

  return (
    // Android is edge-to-edge, so the window isn't resized for the keyboard: pad on both platforms
    <KeyboardAvoidingView style={styles.row} behavior="padding">
      <Pressable
        testID="drawer-backdrop"
        style={styles.backdrop}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t.common.close}
      />
      <Animated.View style={[styles.panel, { width: panelWidth, transform: [{ translateX: slide }] }]}>
        {page === 'menu' && <Menu onOpen={setPage} onClose={onClose} />}
        {page === 'newGame' && <NewGamePage onBack={back} onDone={onClose} />}
        {page === 'gameSettings' && <GameSettingsPage onBack={back} />}
        {page === 'pro' && <ProPage onClose={back} />}
        {page === 'proSettings' && <ProSettingsPage onClose={back} />}
        {page === 'theme' && <ThemePage onBack={back} onOpenPro={() => setPage('pro')} />}
        {page === 'history' && <GameHistoryPage onClose={back} />}
        {page === 'language' && <LanguagePage onBack={back} />}
        {page === 'about' && <AboutPage onBack={back} />}
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

type IconName = keyof typeof Ionicons.glyphMap;

function Menu({ onOpen, onClose }: { onOpen: (page: DrawerPage) => void; onClose: () => void }) {
  const theme = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { state } = useGame();
  const { isPro } = usePro();
  const { t, language } = useLanguage();
  const current = SUPPORTED_LANGUAGES.find((l) => l.code === language);

  // Pro pages open the Pro page until Pro is unlocked
  const item = (label: string, icon: IconName, page: DrawerPage, opts: { pro?: boolean; flag?: boolean } = {}) => {
    const locked = !!opts.pro && !isPro;
    return (
      <Pressable
        testID={`menu-${page}`}
        accessibilityRole="button"
        style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
        onPress={() => onOpen(locked ? 'pro' : page)}
      >
        <Ionicons name={icon} size={21} color={theme.colors.primary} />
        <Text style={styles.itemText}>{label}</Text>
        {opts.flag && current && <FlagIcon code={current.code} />}
        {locked ? (
          <View style={styles.badge}>
            <Ionicons name="lock-closed" size={10} color={theme.colors.primary} />
            <Text style={styles.badgeText}>Pro</Text>
          </View>
        ) : (
          <Ionicons name="chevron-forward" size={16} color={theme.colors.border} />
        )}
      </Pressable>
    );
  };

  return (
    <View style={styles.menu}>
      <View style={[styles.menuHeader, { paddingTop: insets.top + 12 }]}>
        <Logo width={170} />
        <Pressable accessibilityRole="button" accessibilityLabel={t.common.close} hitSlop={8} style={styles.close} onPress={onClose}>
          <Ionicons name="close" size={26} color={theme.colors.primary} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) }}>
        {state.gameStarted && (
          <View style={styles.group}>
            {item(t.header.newGame, 'refresh', 'newGame')}
            {item(t.app.gameSettings, 'people-outline', 'gameSettings')}
          </View>
        )}
        <View style={styles.group}>
          {item(isPro ? t.header.manageLicense : t.header.keeperPro, isPro ? 'key-outline' : 'star-outline', 'pro')}
          {item(t.header.proSettings, 'settings-outline', 'proSettings', { pro: true })}
          {item(t.app.theme, 'color-palette-outline', 'theme', { pro: true })}
          {item(t.header.gameHistory, 'bar-chart-outline', 'history', { pro: true })}
        </View>
        <View style={styles.group}>
          {item(t.app.language, 'language-outline', 'language', { flag: true })}
          {item(t.app.aboutApp, 'information-circle-outline', 'about')}
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  row: { flex: 1, flexDirection: 'row' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  panel: { height: '100%', backgroundColor: theme.colors.background, overflow: 'hidden' },
  menu: { flex: 1 },
  menuHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12 },
  close: { padding: 6 },
  group: { borderTopWidth: 1, borderTopColor: theme.colors.surface, paddingVertical: 6 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, minHeight: 50 },
  itemPressed: { backgroundColor: theme.colors.surface },
  itemText: { flex: 1, fontFamily: theme.fontFamily.medium, fontSize: 16, color: theme.colors.primary },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: theme.colors.accent, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontFamily: theme.fontFamily.bold, fontSize: 11, color: theme.colors.primary },
}));
