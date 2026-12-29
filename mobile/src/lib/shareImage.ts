import * as Sharing from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

/** Turns a view into a PNG and opens the phone's share sheet. Throws if either step fails. */
export async function shareImage(ref: RefObject<ComponentRef<typeof View> | null>, width: number, height: number): Promise<void> {
  const uri = await captureRef(ref, { format: 'png', result: 'tmpfile', width, height });
  await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png' });
}
