#!/usr/bin/env bash
set -euo pipefail

PLATFORM="${1:-}"

if [[ "$PLATFORM" != "android" && "$PLATFORM" != "ios" ]]; then
  echo "Usage: bash scripts/build-mobile.sh <android|ios>"
  exit 1
fi

echo "==> 1/4 Building production web bundle (dist/)..."
npm run build

echo "==> 2/4 Ensuring Capacitor packages are available locally..."
if ! node -e "require.resolve('@capacitor/core')" >/dev/null 2>&1; then
  npm install --no-save @capacitor/core @capacitor/cli
fi

if [[ "$PLATFORM" == "android" ]]; then
  if ! node -e "require.resolve('@capacitor/android')" >/dev/null 2>&1; then
    npm install --no-save @capacitor/android
  fi
  if [[ ! -d "android" ]]; then
    npx cap add android
  fi
  echo "==> 3/4 Syncing dist/ into native Android project..."
  npx cap sync android
  echo "==> 4/4 Compiling local debug APK with Gradle..."
  if [[ -x "android/gradlew" ]]; then
    (cd android && ./gradlew assembleDebug)
    echo ""
    echo "SUCCESS! Local Android APK ready:"
    echo "  android/app/build/outputs/apk/debug/app-debug.apk"
    echo "Install via USB: adb install -r android/app/build/outputs/apk/debug/app-debug.apk"
  else
    echo "Android project synced. Open in Android Studio with: npx cap open android"
  fi
fi

if [[ "$PLATFORM" == "ios" ]]; then
  if [[ "$(uname -s)" != "Darwin" ]]; then
    echo "ERROR: Native iOS Xcode builds require macOS with Xcode 15+."
    echo "Tip: On iPhone without a Mac, open the live web URL in Safari and tap Share -> Add to Home Screen for instant offline installation."
    exit 1
  fi
  if ! node -e "require.resolve('@capacitor/ios')" >/dev/null 2>&1; then
    npm install --no-save @capacitor/ios
  fi
  if [[ ! -d "ios" ]]; then
    npx cap add ios
  fi
  echo "==> 3/4 Syncing dist/ into native iOS project..."
  npx cap sync ios
  echo "==> 4/4 Opening Xcode workspace for local iPhone signing & deployment..."
  npx cap open ios
fi
