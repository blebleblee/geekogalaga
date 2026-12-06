# iPhone & Android Local Installation Guide

Geeko Galaga supports two local mobile installation paths so you can play offline on any iPhone or Android device.

---

## Option 1: Instant Local Installation (Offline PWA — Recommended)

Because the app includes a complete Web App Manifest, Workbox offline service worker, safe-zone Android maskable icon (`public/pwa-maskable-512x512.png`), and PNG iOS touch icon (`public/apple-touch-icon.png`), you can install it directly from your phone browser with zero developer tools.

### iPhone / iPad (iOS Safari)
1. Open the hosted game URL in **Safari**.
2. Tap the **Share** button in the Safari toolbar (or tap **Install on iOS** inside the app).
3. Scroll down and tap **Add to Home Screen**.
4. Confirm the name **GeekoGalaga** and tap **Add**.
5. Launch from your Home Screen. It opens full-screen without browser chrome and runs completely offline.

### Android (Chrome / Edge / Brave)
1. Open the hosted game URL in **Chrome**.
2. Tap **Install App** in the top bar (or open Chrome's three-dot menu → **Install App**).
3. Android installs a standalone launcher app with the Geeko adaptive icon.
4. Launch from your app drawer anytime—works offline with local high scores preserved.

---

## Option 2: Native Local Builds (Android `.apk` & iOS Xcode Project via Capacitor)

If you want a standalone native binary package for local USB sideloading or TestFlight, this repository includes `capacitor.config.ts` and `scripts/build-mobile.sh`.

### Android Local Debug APK
**Prerequisites**: Node.js 20+, JDK 17+, Android SDK (`ANDROID_HOME` configured).

```bash
npm install
npm run generate:icons   # Regenerates all PNG icons if customized
npm run mobile:android
```

This builds `dist/`, adds/syncs the native Capacitor Android project, and runs `./gradlew assembleDebug`.
Install directly onto a USB-connected Android phone:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

### iPhone Local Build via Xcode
**Prerequisites**: macOS, Xcode 15+, CocoaPods (`brew install cocoapods`), and an Apple ID (free Personal Team works for local device installation).

```bash
npm install
npm run mobile:ios
```

This builds `dist/`, syncs the native Capacitor iOS project, and opens `ios/App/App.xcworkspace` in Xcode:
1. Select the **App** target → **Signing & Capabilities** → choose your Team.
2. Connect your iPhone via USB and select it as the run destination.
3. Press **Cmd + R** to build and install directly onto your iPhone.
4. On iPhone, trust your developer profile under **Settings → General → VPN & Device Management** if prompted.

---

## Regenerating Mobile App Icons

All PNG icons in `public/` (`apple-touch-icon.png`, `pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`) are generated deterministically from `scripts/generate-pwa-icons.ts`:

```bash
npm run generate:icons
```
