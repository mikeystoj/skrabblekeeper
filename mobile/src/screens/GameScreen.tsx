import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppHeader } from '@/components/AppHeader';
import { Board } from '@/components/Board';
import { Footer } from '@/components/Footer';
import { GameControls } from '@/components/GameControls';
import { ScoreView } from '@/components/ScoreView';
import { useLanguage } from '@/context/LanguageContext';
import { theme } from '@/theme';

interface Props {
  onOpenPro: () => void;
  onOpenSettings: () => void;
  onOpenHistory: () => void;
}

export function GameScreen({ onOpenPro, onOpenSettings, onOpenHistory }: Props) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [view, setView] = useState<'board' | 'scores'>('board');
  // Game duration is measured from when the game screen opened (as the web's GameControls mount).
  const startedAt = useRef(Date.now());

  const tab = (mode: 'board' | 'scores', label: string) => (
    <Pressable
      testID={`tab-${mode}`}
      accessibilityRole="tab"
      accessibilityState={{ selected: view === mode }}
      style={[styles.tab, view === mode && styles.tabActive]}
      onPress={() => setView(mode)}
    >
      <Text style={[styles.tabText, view === mode && { color: theme.colors.cream2 }]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <AppHeader onOpenPro={onOpenPro} onOpenSettings={onOpenSettings} onOpenHistory={onOpenHistory} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 12 + insets.bottom }]}>
        <View style={styles.toggle}>
          {tab('board', t.gameControls.boardTab)}
          {tab('scores', t.gameControls.scoresTab)}
        </View>
        {view === 'board' ? <Board /> : <ScoreView />}
        <GameControls
          onOpenPro={onOpenPro}
          getDurationMinutes={() => Math.round((Date.now() - startedAt.current) / 60000)}
        />
        <Footer />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.cream },
  content: { paddingVertical: 12, gap: 12 },
  toggle: { flexDirection: 'row', marginHorizontal: 12, backgroundColor: '#e8dfd2', borderRadius: 6, padding: 4 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 4, alignItems: 'center' },
  tabActive: { backgroundColor: theme.colors.navy },
  tabText: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: theme.colors.navy },
});
