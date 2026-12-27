#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
mkdir -p build
case "${1:-desktop}" in
desktop)
 mkdir -p build/desktop
 javac --release 8 -encoding UTF-8 -d build/desktop desktop/Desktop.java core/World.java
 jar cfe build/WorldPort.jar Desktop -C build/desktop . -C assets lab.html
 ;;
android)
 sdk="${ANDROID_HOME:?Set ANDROID_HOME}"
 bt="$sdk/build-tools/${BUILD_TOOLS:-35.0.0}"
 api="$sdk/platforms/android-35/android.jar"
 mkdir -p build/android
 javac --release 8 -encoding UTF-8 -cp "$api" -d build/android android/Main.java core/World.java
 "$bt/d8" --min-api 26 --lib "$api" --output build build/android/io/local/worldport/*.class
 "$bt/aapt" package -f -M android/AndroidManifest.xml -S android/res -A assets -I "$api" -F build/base.apk
 (cd build && zip -q base.apk classes.dex)
 "$bt/zipalign" -f 4 build/base.apk build/unsigned.apk
 if [ -n "${KEYSTORE:-}" ]; then
 "$bt/apksigner" sign --ks "$KEYSTORE" --out build/WorldPort.apk build/unsigned.apk
 "$bt/apksigner" verify build/WorldPort.apk
 fi
 ;;
ios)
 app=build/Payload/WorldPort.app
 mkdir -p "$app"
 cp ios/{Info.plist,index.html,core.js,Icon*.png} "$app/"
 npm install --prefix build --ignore-scripts --no-audit --no-fund --save-exact @zip.js/zip.js@2.7.57
 cp build/node_modules/@zip.js/zip.js/dist/zip-no-worker.min.js "$app/zip.js"
 cp ios/LICENSE.zip.js "$app/LICENSE"
 xcrun --sdk iphoneos clang -arch arm64 -miphoneos-version-min=15.0 -fobjc-arc -Os ios/app.m -framework UIKit -framework Foundation -framework WebKit -framework CoreFoundation -o "$app/WorldPort"
 codesign --force --sign - --timestamp=none "$app"
 (cd build && zip -qr WorldPort.ipa Payload)
 ;;
*) echo 'bash build.sh desktop | android | ios';exit 2;;
esac
