// Placeholder home screen; replaced by Player setup / Game in later tasks.
import { StyleSheet, Text, View } from 'react-native';

import { getTranslations } from '@shared/i18n';
import { BOARD_SIZE } from '@shared/constants';

import { theme } from '@/theme';

export default function Index() {
  const t = getTranslations('en');
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Skrabble Keeper</Text>
      <Text style={styles.subtitle}>
        {Object.keys(t).length > 0 ? `${BOARD_SIZE}×${BOARD_SIZE}` : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.cream,
  },
  title: { fontFamily: theme.fontFamily.bold, fontSize: 28, color: theme.colors.navy },
  subtitle: { fontFamily: theme.fontFamily.regular, fontSize: 16, color: theme.colors.tan },
});
