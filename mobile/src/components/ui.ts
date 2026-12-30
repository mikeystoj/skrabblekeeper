import type { ComponentRef, RefObject } from 'react';
import type { TextInput } from 'react-native';
import { makeStyles } from '@/context/ThemeContext';

// Shared modal styles. Give the backdrop and card Pressables `accessible={false}`: otherwise VoiceOver
// reads the whole pop-up as one button and can't reach the ones inside.
export const useModalStyles = makeStyles((theme) => ({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 16 },
  card: { backgroundColor: theme.colors.background, borderRadius: 12, overflow: 'hidden', maxHeight: '90%' },
  header: { backgroundColor: theme.colors.primary, paddingHorizontal: 20, paddingVertical: 16 },
  title: { fontFamily: theme.fontFamily.bold, fontSize: 18, color: theme.colors.onPrimary },
  primaryBtn: { backgroundColor: theme.colors.primary, borderRadius: 8, paddingVertical: 11, alignItems: 'center' },
  primaryBtnText: { fontFamily: theme.fontFamily.medium, fontSize: 16, color: theme.colors.onPrimary },
}));

/**
 * Focus a field once its Modal is on screen. `autoFocus` runs before the Modal's window can take
 * the keyboard on Android, which leaves the field focused with no keyboard.
 */
export function focusInput(ref: RefObject<ComponentRef<typeof TextInput> | null>) {
  setTimeout(() => ref.current?.focus(), 80);
}
