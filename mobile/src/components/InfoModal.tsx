import { useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SITE_URL } from '@shared/site';
import { useLanguage } from '@/context/LanguageContext';
import { theme } from '@/theme';
import { X_URL } from './Footer';
import { modalStyles } from './ui';

type Tab = 'about' | 'faq';

const LEGEND = [
  { label: 'TW', bg: '#1e3a5f', fg: '#f5f0e8', key: 'tripleWord' },
  { label: 'DW', bg: '#3d5a80', fg: '#f5f0e8', key: 'doubleWord' },
  { label: 'TL', bg: '#c4a882', fg: '#0f1f36', key: 'tripleLetter' },
  { label: 'DL', bg: '#d4c4a8', fg: '#0f1f36', key: 'doubleLetter' },
] as const;

export function InfoModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { t } = useLanguage();
  const [tab, setTab] = useState<Tab>('about');
  const info = t.infoModal;
  const [bugBefore, bugAfter = ''] = info.faq.bugA.split('@skrabblekeeper');

  // Web-license framing (refund, device limit) is omitted in the app; the app answer replaces the web-app one.
  const faqItems = [
    { q: info.faq.licenseQ, a: info.faq.licenseA },
    { q: info.faq.dataQ, a: info.faq.dataA },
    { q: info.faq.mobileAppQ, a: t.app.mobileAppA },
    { q: info.faq.whyKQ, a: info.faq.whyKA },
  ];

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={modalStyles.backdrop} onPress={onClose}>
        <Pressable style={modalStyles.card} onPress={() => {}}>
          <View style={modalStyles.header}>
            <Text style={modalStyles.title}>{info.title}</Text>
          </View>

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

          <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
            {tab === 'about' ? (
              <>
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
                      <View key={item.label} style={styles.legendItem}>
                        <View style={[styles.swatch, { backgroundColor: item.bg }]}>
                          <Text style={[styles.swatchText, { color: item.fg }]}>{item.label}</Text>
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
                  <Text style={[styles.muted, { marginTop: 8 }]}>{info.trademark}</Text>
                  <Text style={[styles.muted, { marginTop: 8 }]}>
                    <Text style={styles.underline} accessibilityRole="link" onPress={() => Linking.openURL(`${SITE_URL}/privacy`)}>
                      {t.app.privacyPolicy}
                    </Text>
                    {' • '}
                    <Text style={styles.underline} accessibilityRole="link" onPress={() => Linking.openURL(`${SITE_URL}/support`)}>
                      {t.app.support}
                    </Text>
                  </Text>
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
          </ScrollView>

          <View style={styles.footer}>
            <Pressable accessibilityRole="button" style={modalStyles.primaryBtn} onPress={onClose}>
              <Text style={modalStyles.primaryBtnText}>{t.common.gotIt}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const navy = theme.colors.navy;
const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e8dfd2' },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: navy },
  tabText: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: 'rgba(30,58,95,0.5)' },
  tabTextActive: { color: navy },
  scroll: { flexGrow: 0 },
  content: { paddingHorizontal: 20, paddingVertical: 16, gap: 12 },
  body: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: navy },
  features: { gap: 4, marginLeft: 8 },
  section: { paddingTop: 12, borderTopWidth: 1, borderTopColor: '#e8dfd2' },
  sectionTitle: { fontFamily: theme.fontFamily.medium, fontSize: 12, color: navy, marginBottom: 8 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  swatch: { width: 20, height: 20, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  blank: { backgroundColor: '#f5f5f4', borderWidth: 2, borderStyle: 'dashed', borderColor: '#a8a29e' },
  swatchText: { fontFamily: theme.fontFamily.bold, fontSize: 10 },
  small: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: navy },
  muted: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: 'rgba(30,58,95,0.6)' },
  underline: { textDecorationLine: 'underline', color: 'rgba(30,58,95,0.8)' },
  link: { fontFamily: theme.fontFamily.medium, textDecorationLine: 'underline', color: navy },
  faqItem: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e8dfd2', paddingBottom: 12 },
  faqQ: { fontFamily: theme.fontFamily.semibold, fontSize: 14, color: navy, marginBottom: 4 },
  faqA: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: 'rgba(30,58,95,0.7)' },
  footer: { paddingHorizontal: 20, paddingVertical: 16, borderTopWidth: 1, borderTopColor: '#e8dfd2' },
});
