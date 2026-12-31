#!/usr/bin/env bash
# Somente para homologação. Nunca publicar o APK deste script.
set -euo pipefail
[[ $# = 1 ]] || exit 2
output=$1
restore() { git restore -- app.json package.json package-lock.json; }
trap restore EXIT
node - <<'JS'
const fs = require('node:fs');
const a = require('./app.json');
const [major, minor, patch] = a.expo.version.split('-')[0].split('.').map(Number);
a.expo.version = [major, minor, patch + 1].join('.');
a.expo.android.versionCode += 1;
if (a.expo.android.versionCode > 2100000000) throw Error('VersionCode sem espaço para homologação');
fs.writeFileSync('app.json', JSON.stringify(a, null, 2));
JS
npx expo prebuild --platform android --no-install
(cd android && ./gradlew :app:assembleRelease -PreactNativeArchitectures=x86_64 --no-daemon --max-workers=2)
cp android/app/build/outputs/apk/release/app-release.apk "$output"
# Conferir o manifesto compilado, não apenas a configuração Expo.
aapt=$(find "$ANDROID_HOME/build-tools" -name aapt -type f | sort -V | tail -1)
expected_code=$(node -p "require('./app.json').expo.android.versionCode")
expected_name=$(node -p "require('./app.json').expo.version")
badging=$("$aapt" dump badging "$output")
package_line=$(printf '%s\n' "$badging" | grep '^package:')
echo "$package_line"
[[ "$package_line" == *"name='br.com.mercavilo.mobile'"* &&
   "$package_line" == *"versionCode='$expected_code'"* &&
   "$package_line" == *"versionName='$expected_name'"* ]]
