import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import type { ShareableGame } from '@shared/shareableGame';
import { useLanguage } from '@/context/LanguageContext';
import { makeStyles } from '@/context/ThemeContext';
import { shareImage } from '@/lib/shareImage';
import { ScoreImage, SCORE_IMAGE_SCALE, SCORE_IMAGE_SIZE, type ScoreImageFormat } from './ScoreImage';
import { useModalStyles } from './ui';

/** Pick a shape, see the picture, share it. Shown at the end of a game and from the history. */
export function ShareScores({ players, tiles, onBack }: ShareableGame & { onBack: () => void }) {
  const styles = useStyles();
  const modalStyles = useModalStyles();
  const { t } = useLanguage();
  const { height: screen } = useWindowDimensions();
  const [format, setFormat] = useState<ScoreImageFormat>('story');
  const [status, setStatus] = useState<'idle' | 'working' | 'failed'>('idle');
  const image = useRef<ComponentRef<typeof View>>(null);

  const { width, height } = SCORE_IMAGE_SIZE[format];
  // Same height for both shapes, so the buttons below don't jump
  const previewHeight = Math.min(400, Math.max(200, screen * 0.9 - 290));
  const scale = Math.min(previewHeight / height, 260 / width);

  const share = async () => {
    setStatus('working');
    try {
      await shareImage(image, width * SCORE_IMAGE_SCALE, height * SCORE_IMAGE_SCALE);
      setStatus('idle');
    } catch (error) {
      console.warn('Failed to share scores:', error);
      setStatus('failed');
    }
  };

  const tab = (value: ScoreImageFormat, label: string) => (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: format === value }}
      style={[styles.tab, format === value && styles.tabActive]}
      onPress={() => setFormat(value)}
    >
      <Text style={[styles.tabText, format === value && styles.tabTextActive]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.body}>
      <View style={styles.tabs}>
        {tab('story', t.app.shareStory)}
        {tab('grid', t.app.shareGrid)}
      </View>
      <View style={[styles.stage, { height: previewHeight }]}>
        <View style={{ width: width * scale, height: height * scale }}>
          {/* Drawn at full size and only shown smaller, so the shared picture stays sharp */}
          <View style={{ width, height, transform: [{ scale }], transformOrigin: 'top left' }}>
            <ScoreImage ref={image} players={players} tiles={tiles} format={format} />
          </View>
        </View>
      </View>
      {status === 'failed' && <Text style={styles.error} accessibilityLiveRegion="polite">{t.app.shareFailed}</Text>}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: status === 'working' }}
        disabled={status === 'working'}
        style={[modalStyles.primaryBtn, status === 'working' && { opacity: 0.5 }]}
        onPress={() => void share()}
      >
        <Text style={modalStyles.primaryBtnText}>{status === 'working' ? t.app.shareSaving : t.app.share}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" style={styles.back} onPress={onBack}>
        <Text style={styles.backText}>{t.common.back}</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  body: { padding: 20, paddingBottom: 8, gap: 12 },
  tabs: { flexDirection: 'row', backgroundColor: theme.colors.surface, borderRadius: 8, padding: 4 },
  tab: { flex: 1, minHeight: 40, borderRadius: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  tabActive: { backgroundColor: theme.colors.primary },
  tabText: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: theme.colors.primary },
  tabTextActive: { color: theme.colors.onPrimary },
  stage: { alignItems: 'center', justifyContent: 'center' },
  error: { fontFamily: theme.fontFamily.regular, fontSize: 13, color: '#b91c1c', textAlign: 'center' },
  back: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  backText: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: theme.colors.primary, opacity: 0.6 },
}));
