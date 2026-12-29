import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

/** Browsers can't share a local file, so the web preview downloads the image instead. */
export async function shareImage(ref: RefObject<ComponentRef<typeof View> | null>, width: number, height: number): Promise<void> {
  const uri = await captureRef(ref, { format: 'png', result: 'data-uri', width, height });
  const link = document.createElement('a');
  link.href = uri;
  link.download = 'skrabble-keeper.png';
  link.click();
}
