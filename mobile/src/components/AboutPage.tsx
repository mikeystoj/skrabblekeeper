import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SITE_URL } from '@shared/site';
import { useLanguage } from '@/context/LanguageContext';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { alpha } from '@/theme';
import { Logo } from './Logo';
import { SlidePage } from './SlidePage';

type Tab = 'about' | 'faq';

export const X_URL = 'https://x.com/skrabblekeeper';

const LEGEND = [
  { square: 'TW', key: 'tripleWord' },
  { square: 'DW', key: 'doubleWord' },
  { square: 'TL', key: 'tripleLetter' },
  { square: 'DL', key: 'doubleLetter' },
] as const;

export function AboutPage({ onBack }: { onBack: () => void }) {
  const theme = useTheme();
  const styles = useStyles();
  const { t } = useLanguage();
  const [tab, setTab] = useState<Tab>('about');
  const info = t.infoModal;
  // One random phrase per visit
  const [seed] = useState(() => Math.random());
  const phrase = t.footer.funnyPhrases[Math.floor(seed * t.footer.funnyPhrases.length)];
  const [bugBefore, bugAfter = ''] = info.faq.bugA.split('@skrabblekeeper');

  // Web-license framing (refund, device limit) is omitted in the app; the app answer replaces the web-app one.
  const faqItems = [
    { q: info.faq.licenseQ, a: info.faq.licenseA },
    { q: info.faq.dataQ, a: t.app.dataA },
    { q: info.faq.mobileAppQ, a: t.app.mobileAppA },
    { q: info.faq.whyKQ, a: info.faq.whyKA },
  ];

  return (
    <SlidePage title={t.app.aboutApp} onBack={onBack}>
      <View style={styles.tabs}>
        {(['about', 'faq'] as const).map((id) => (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === id }}
            style={[styles.tab, tab === id && styles.tabActive]}
            onPress={() => setTab(id)}
          >
            <Text style={[styles.tabText, tab === id && styles.tabTextActive]}>
              {id === 'about' ? info.aboutTab : info.faqTab}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.content}>
        {tab === 'about' ? (
          <>
            <View style={styles.logo}>
              <Logo width={190} />
            </View>
            <Text style={styles.body}>{info.aboutDescription}</Text>
            <View style={styles.features}>
              {[info.features.trackScores, info.features.calculateScores, info.features.keepHistory, info.features.visualizeTiles].map((f) => (
                <Text key={f} style={styles.body}>• {f}</Text>
              ))}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{info.boardSquares}</Text>
              <View style={styles.legend}>
                {LEGEND.map((item) => (
                  <View key={item.square} style={styles.legendItem}>
                    <View style={[styles.swatch, { backgroundColor: theme.multiplier[item.square].bg }]}>
                      <Text style={[styles.swatchText, { color: theme.multiplier[item.square].text }]}>{item.square}</Text>
                    </View>
                    <Text style={styles.small}>{info[item.key]}</Text>
                  </View>
                ))}
                <View style={styles.legendItem}>
                  <View style={[styles.swatch, styles.blank]}>
                    <Text style={[styles.swatchText, { color: '#57534e' }]}>A</Text>
                  </View>
                  <Text style={styles.small}>{info.blankTile}</Text>
                </View>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.muted}>
                Word validation powered by{' '}
                <Text
                  style={styles.underline}
                  accessibilityRole="link"
                  onPress={() =>
                    Linking.openURL('https://rapidapi.com/xview0/api/english-word-finder-anagram-api-poocoo-app')
                  }
                >
                  English Word Finder API
                </Text>{' '}
                (Poocoo.App via RapidAPI)
              </Text>
              <Text style={[styles.muted, { marginTop: 8 }]}>
                Word meanings from Wiktionary (CC BY-SA 4.0) via{' '}
                <Text
                  style={styles.underline}
                  accessibilityRole="link"
                  onPress={() => Linking.openURL('https://freedictionaryapi.com')}
                >
                  FreeDictionaryAPI.com
                </Text>
              </Text>
              <Text style={[styles.muted, { marginTop: 8 }]}>{info.trademark}</Text>
            </View>

            <View style={styles.links}>
              {[
                { label: t.app.privacyPolicy, url: `${SITE_URL}/privacy` },
                { label: t.app.support, url: `${SITE_URL}/support` },
                { label: '@skrabblekeeper', url: X_URL },
              ].map((link) => (
                <Pressable key={link.url} accessibilityRole="link" style={styles.linkRow} onPress={() => Linking.openURL(link.url)}>
                  <Text style={styles.linkText}>{link.label}</Text>
                  <Ionicons name="open-outline" size={16} color={theme.colors.primary} />
                </Pressable>
              ))}
            </View>

            <View style={styles.madeBy}>
              <Text style={[styles.muted, styles.phrase]}>{phrase}</Text>
              <Text style={styles.muted}>
                {t.footer.madeBy} <Text style={styles.strong}>Mayke</Text> • © {new Date().getFullYear()} Skrabble Keeper
              </Text>
              {!!Constants.expoConfig?.version && <Text style={styles.muted}>v{Constants.expoConfig.version}</Text>}
            </View>
          </>
        ) : (
          <View style={{ gap: 14 }}>
            {faqItems.map((item) => (
              <View key={item.q} style={styles.faqItem}>
                <Text style={styles.faqQ}>{item.q}</Text>
                <Text style={styles.faqA}>{item.a}</Text>
              </View>
            ))}
            <View style={styles.faqItem}>
              <Text style={styles.faqQ}>{info.faq.bugQ}</Text>
              <Text style={styles.faqA}>
                {bugBefore}
                <Text style={styles.link} accessibilityRole="link" onPress={() => Linking.openURL(X_URL)}>
                  @skrabblekeeper
                </Text>
                {bugAfter}
              </Text>
            </View>
          </View>
        )}
      </View>
    </SlidePage>
  );
}

const useStyles = makeStyles((theme) => ({
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: theme.colors.surface },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: theme.colors.primary },
  tabText: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: alpha(theme.colors.primary, 0.5) },
  tabTextActive: { color: theme.colors.primary },
  logo: { alignItems: 'center' },
  links: { borderTopWidth: 1, borderTopColor: theme.colors.surface },
  linkRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 46, borderBottomWidth: 1, borderBottomColor: theme.colors.surface },
  linkText: { fontFamily: theme.fontFamily.medium, fontSize: 15, color: theme.colors.primary },
  madeBy: { alignItems: 'center', gap: 6, paddingVertical: 12 },
  phrase: { fontStyle: 'italic', textAlign: 'center' },
  strong: { fontFamily: theme.fontFamily.bold },
  content: { paddingHorizontal: 20, paddingVertical: 16, gap: 12 },
  body: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: theme.colors.primary },
  features: { gap: 4, marginLeft: 8 },
  section: { paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.colors.surface },
  sectionTitle: { fontFamily: theme.fontFamily.medium, fontSize: 12, color: theme.colors.primary, marginBottom: 8 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  swatch: { width: 20, height: 20, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  blank: { backgroundColor: '#f5f5f4', borderWidth: 2, borderStyle: 'dashed', borderColor: '#a8a29e' },
  swatchText: { fontFamily: theme.fontFamily.bold, fontSize: 10 },
  small: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: theme.colors.primary },
  muted: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: alpha(theme.colors.primary, 0.6) },
  underline: { textDecorationLine: 'underline', color: alpha(theme.colors.primary, 0.8) },
  link: { fontFamily: theme.fontFamily.medium, textDecorationLine: 'underline', color: theme.colors.primary },
  faqItem: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.surface, paddingBottom: 12 },
  faqQ: { fontFamily: theme.fontFamily.semibold, fontSize: 14, color: theme.colors.primary, marginBottom: 4 },
  faqA: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: alpha(theme.colors.primary, 0.7) },
}));
