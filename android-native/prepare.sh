#!/usr/bin/env bash
set -euo pipefail
if [ ! -d android ]; then npx cap add android; fi
npx cap sync android
DEST=android/app/src/main/java/com/mahinderbanquet/booking
mkdir -p "$DEST"
cp android-native/*.java "$DEST/"
if ! grep -q 'play-services-auth:' android/app/build.gradle; then
  printf '\ndependencies { implementation "com.google.android.gms:play-services-auth:21.3.0" }\n' >> android/app/build.gradle
fi
python3 android-native/icon.py
