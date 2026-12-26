// Flat SVG flags for the supported languages (ported from the web FlagIcon).
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

const FLAGS: Record<string, { viewBox: string; art: ReactNode }> = {
  en: {
    viewBox: '0 0 60 30',
    art: (
      <>
        <Rect width="60" height="30" fill="#012169" />
        <Path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <Path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" strokeWidth="2" />
        <Path d="M30,0 V30 M0,15 H60" stroke="#fff" strokeWidth="10" />
        <Path d="M30,0 V30 M0,15 H60" stroke="#C8102E" strokeWidth="6" />
      </>
    ),
  },
  de: {
    viewBox: '0 0 3 2',
    art: (
      <>
        <Rect width="3" height="2" fill="#FFCE00" />
        <Rect width="3" height="1.333" fill="#DD0000" />
        <Rect width="3" height="0.667" fill="#000" />
      </>
    ),
  },
  fr: {
    viewBox: '0 0 3 2',
    art: (
      <>
        <Rect width="3" height="2" fill="#ED2939" />
        <Rect width="2" height="2" fill="#fff" />
        <Rect width="1" height="2" fill="#002654" />
      </>
    ),
  },
  es: {
    viewBox: '0 0 3 2',
    art: (
      <>
        <Rect width="3" height="2" fill="#AA151B" />
        <Rect y="0.5" width="3" height="1" fill="#F1BF00" />
      </>
    ),
  },
  it: {
    viewBox: '0 0 3 2',
    art: (
      <>
        <Rect width="3" height="2" fill="#CE2B37" />
        <Rect width="2" height="2" fill="#fff" />
        <Rect width="1" height="2" fill="#009246" />
      </>
    ),
  },
};

export function FlagIcon({ code, width = 18, height = 12 }: { code: string; width?: number; height?: number }) {
  const flag = FLAGS[code];
  if (!flag) return null;
  return (
    <View style={[styles.frame, { width, height }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={height} viewBox={flag.viewBox} preserveAspectRatio="xMidYMid slice">
        {flag.art}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: 3, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.15)' },
});
