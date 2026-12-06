/**
 * Capacitor Native Wrapper Configuration for Local iOS (.ipa) and Android (.apk) Builds.
 * See docs/MOBILE_BUILDS.md or run `npm run mobile:android` / `npm run mobile:ios`.
 */
const config = {
  appId: 'com.geekogalaga.arcade',
  appName: 'Geeko Galaga',
  webDir: 'dist',
  bundledWebRuntime: false,
  backgroundColor: '#070E0D',
  ios: {
    contentInset: 'always',
    allowsLinkPreview: false,
    preferredContentMode: 'mobile',
  },
  android: {
    backgroundColor: '#070E0D',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
