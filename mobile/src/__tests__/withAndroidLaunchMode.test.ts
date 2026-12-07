// eslint-disable-next-line @typescript-eslint/no-require-imports
const { setSingleTopLaunchMode } = require('../../plugins/withAndroidLaunchMode');

function manifestWith(activities: object[]) {
  return {
    manifest: {
      $: { 'xmlns:android': 'http://schemas.android.com/apk/res/android' },
      application: [{ $: { 'android:name': '.MainApplication' }, activity: activities }],
    },
  };
}

describe('withAndroidLaunchMode', () => {
  it('sets the main activity launchMode to singleTop (RevenueCat purchase handoff)', () => {
    const manifest = manifestWith([
      { $: { 'android:name': '.MainActivity', 'android:launchMode': 'singleTask' } },
      { $: { 'android:name': 'com.other.Activity', 'android:launchMode': 'singleTask' } },
    ]);
    const result = setSingleTopLaunchMode(manifest);
    const [main, other] = result.manifest.application[0].activity;
    expect(main.$['android:launchMode']).toBe('singleTop');
    expect(other.$['android:launchMode']).toBe('singleTask');
  });

  it('runs as a withAndroidManifest mod on the config', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const withAndroidLaunchMode = require('../../plugins/withAndroidLaunchMode');
    const config = withAndroidLaunchMode({ name: 'x', slug: 'x' });
    const mod = config.mods.android.manifest;
    const out = await mod({
      ...config,
      modResults: manifestWith([{ $: { 'android:name': '.MainActivity' } }]),
      modRequest: { platform: 'android', projectRoot: '/tmp', modName: 'manifest' },
    });
    expect(out.modResults.manifest.application[0].activity[0].$['android:launchMode']).toBe('singleTop');
  });
});
