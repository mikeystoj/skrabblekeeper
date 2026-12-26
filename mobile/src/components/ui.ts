import { StyleSheet } from 'react-native';
import { theme } from '@/theme';

// Shared modal styles
export const modalStyles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 16 },
  card: { backgroundColor: theme.colors.cream, borderRadius: 12, overflow: 'hidden', maxHeight: '90%' },
  header: { backgroundColor: theme.colors.navy, paddingHorizontal: 20, paddingVertical: 16 },
  title: { fontFamily: theme.fontFamily.bold, fontSize: 18, color: theme.colors.cream2 },
  primaryBtn: { backgroundColor: theme.colors.navy, borderRadius: 8, paddingVertical: 11, alignItems: 'center' },
  primaryBtnText: { fontFamily: theme.fontFamily.medium, fontSize: 16, color: theme.colors.cream2 },
});
