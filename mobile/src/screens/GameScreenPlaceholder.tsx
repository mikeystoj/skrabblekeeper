// Placeholder until Task 10 replaces it with the real GameScreen.
import { StyleSheet, Text, View } from 'react-native';

export function GameScreenPlaceholder() {
  return (
    <View style={styles.center}>
      <Text>Game in progress</Text>
    </View>
  );
}

const styles = StyleSheet.create({ center: { flex: 1, alignItems: 'center', justifyContent: 'center' } });
