import type { ConfigContext, ExpoConfig } from 'expo/config';

const easProjectId = process.env.EAS_PROJECT_ID ?? '578bbeb5-493b-46fe-9dbb-6b5aa4c42572';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Skrabble Keeper',
  slug: 'skrabble-keeper',
  owner: 'mayke-dev',
  version: '1.0.0',
  scheme: 'skrabblekeeper',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  icon: './assets/icon.png',
  ios: {
    bundleIdentifier: 'com.skrabblekeeper.app',
    supportsTablet: false,
    config: {
      usesNonExemptEncryption: false,
    },
    infoPlist: {
      // Without this, "Save Image" in the share sheet crashes the app
      NSPhotoLibraryAddUsageDescription: 'Lets you save your final score image to your photos.',
    },
  },
  android: {
    package: 'com.skrabblekeeper.app',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#1e3a5f',
    },
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-localization',
    'expo-font',
    'expo-status-bar',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#faf8f5',
      },
    ],
    // RevenueCat: the purchase activity must be singleTop, not Expo's default singleTask.
    './plugins/withAndroidLaunchMode',
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    ...(easProjectId ? { eas: { projectId: easProjectId } } : {}),
  },
});
