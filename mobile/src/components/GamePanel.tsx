import type { ReactNode } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { BOARD_SIZE } from '@shared/constants';
import type { ViewMode } from '@shared/types';
import { useLanguage } from '@/context/LanguageContext';
import { makeStyles } from '@/context/ThemeContext';
import { alpha } from '@/theme';
import { getSquareSize } from './Board';
import { MenuButton } from './MenuButton';

const PADDING = 4;

interface GamePanelProps {
  view: ViewMode;
  onChangeView: (view: ViewMode) => void;
  onOpenMenu: () => void;
  children: ReactNode;
}

/** The board's frame, with the Board / Scores switch along its top edge. Both views share it. */
export function GamePanel({ view, onChangeView, onOpenMenu, children }: GamePanelProps) {
  const styles = useStyles();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();

  const tab = (mode: ViewMode, label: string) => (
    <Pressable
      testID={`tab-${mode}`}
      accessibilityRole="tab"
      accessibilityState={{ selected: view === mode }}
      style={[styles.tab, view === mode && styles.tabActive]}
      onPress={() => onChangeView(mode)}
    >
      <Text style={[styles.tabText, view === mode && styles.tabTextActive]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={[styles.panel, { width: getSquareSize(width) * BOARD_SIZE + PADDING * 2 }]}>
      <View style={styles.top}>
        <View style={styles.toggle}>
          {tab('board', t.gameControls.boardTab)}
          {tab('scores', t.gameControls.scoresTab)}
        </View>
        <MenuButton onPress={onOpenMenu} onBoard />
      </View>
      {children}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  panel: {
    alignSelf: 'center',
    padding: PADDING,
    backgroundColor: theme.colors.primary,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 2, paddingBottom: 6 },
  toggle: { flex: 1, flexDirection: 'row', gap: 4, borderRadius: 6, padding: 4, backgroundColor: alpha(theme.colors.onPrimary, 0.1) },
  tab: { flex: 1, height: 36, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  tabActive: { backgroundColor: theme.colors.background },
  tabText: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: theme.colors.onPrimary },
  tabTextActive: { color: theme.colors.primary },
}));
