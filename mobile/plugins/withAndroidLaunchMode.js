// RevenueCat requires the activity that launches a purchase to use launchMode "standard" or
// "singleTop". Expo's default is "singleTask", which can cancel a purchase when the user is
// handed off to a bank / UPI app to confirm payment. Force the main activity to singleTop.
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const LAUNCH_MODE = 'singleTop';

function setSingleTopLaunchMode(androidManifest) {
  const mainActivity = AndroidConfig.Manifest.getMainActivityOrThrow(androidManifest);
  mainActivity.$['android:launchMode'] = LAUNCH_MODE;
  return androidManifest;
}

function withAndroidLaunchMode(config) {
  return withAndroidManifest(config, (cfg) => {
    cfg.modResults = setSingleTopLaunchMode(cfg.modResults);
    return cfg;
  });
}

module.exports = withAndroidLaunchMode;
module.exports.setSingleTopLaunchMode = setSingleTopLaunchMode;
