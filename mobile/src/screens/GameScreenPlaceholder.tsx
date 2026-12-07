// Placeholder until Task 10 replaces it with the real GameScreen.
import { ScrollView, StyleSheet } from 'react-native';
import { Board } from '@/components/Board';

export function GameScreenPlaceholder() {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Board />
    </ScrollView>
  );
}

const styles = StyleSheet.create({ content: { paddingVertical: 12 } });
