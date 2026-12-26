import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { SITE_URL } from '@shared/site';
import { useLanguage } from '@/context/LanguageContext';
import { theme } from '@/theme';

export const X_URL = 'https://x.com/skrabblekeeper';

export function Footer() {
  const { t } = useLanguage();
  // One random phrase per mount
  const [seed] = useState(() => Math.random());
  const phrases = t.footer.funnyPhrases;
  const phrase = phrases[Math.floor(seed * phrases.length)];

  return (
    <View style={styles.footer}>
      <Text style={styles.phrase}>{phrase}</Text>
      <Text style={styles.line}>
        {t.footer.madeBy} <Text style={styles.strong}>Mayke</Text> {'• © '}
        {new Date().getFullYear()} Skrabble Keeper {'• '}
        <Text style={styles.link} accessibilityRole="link" onPress={() => Linking.openURL(X_URL)}>
          @skrabblekeeper
        </Text>
      </Text>
      <Text style={styles.line}>
        <Text style={styles.link} accessibilityRole="link" onPress={() => Linking.openURL(`${SITE_URL}/privacy`)}>
          Privacy
        </Text>
        {' • '}
        <Text style={styles.link} accessibilityRole="link" onPress={() => Linking.openURL(`${SITE_URL}/support`)}>
          Support
        </Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { paddingVertical: 24, paddingHorizontal: 16, alignItems: 'center', gap: 6 },
  phrase: { fontFamily: theme.fontFamily.regular, fontSize: 12, fontStyle: 'italic', color: 'rgba(30,58,95,0.4)', textAlign: 'center' },
  line: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: 'rgba(30,58,95,0.4)', textAlign: 'center' },
  strong: { fontFamily: theme.fontFamily.bold, color: 'rgba(30,58,95,0.6)' },
  link: { fontFamily: theme.fontFamily.medium, color: 'rgba(30,58,95,0.6)' },
});
