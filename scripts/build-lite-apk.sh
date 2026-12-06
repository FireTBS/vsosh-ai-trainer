#!/usr/bin/env bash
# Сборка облегчённого APK без Gradle и androidx: только Android build-tools + JDK.
# Нужны: ANDROID_HOME (platforms/android-36, build-tools/36.x), KEYSTORE, KEYSTORE_PASSWORD.
# Пример: ANDROID_HOME=~/android-sdk KEYSTORE=release.jks KEYSTORE_PASSWORD=... VERSION_CODE=1 scripts/build-lite-apk.sh
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?}" "${KEYSTORE:?}" "${KEYSTORE_PASSWORD:?}"
VERSION_CODE="${VERSION_CODE:-1}"
VERSION_NAME="1.0.${VERSION_CODE}"
BT="$(ls -d "$ANDROID_HOME"/build-tools/36* | sort -V | tail -1)"
JAR="$ANDROID_HOME/platforms/android-36/android.jar"
OUT=build-lite
rm -rf "$OUT" && mkdir -p "$OUT"/{res,gen,classes,assets}

[ -f dist/index.html ] || npm run build
cp -r dist "$OUT/assets/www"
# ЕГЭ Спринт (github.com/FireTBS/ege-app, npm run build:offline) — внутрь APK как раздел sprint/
if [ -n "${SPRINT_DIST:-}" ]; then cp -r "$SPRINT_DIST" "$OUT/assets/www/sprint"; fi

# ресурсы: свои values + иконки из Capacitor-проекта
cp -r android-lite/res/* "$OUT/res/"
cp -r android/app/src/main/res/mipmap-* "$OUT/res/"
cp android/app/src/main/res/values/ic_launcher_background.xml "$OUT/res/values/"
"$BT/aapt2" compile --dir "$OUT/res" -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$JAR" --manifest android-lite/AndroidManifest.xml \
  --java "$OUT/gen" -A "$OUT/assets" --min-sdk-version 24 --target-sdk-version 36 \
  --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" --auto-add-overlay "$OUT/res.zip"

javac -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath "$JAR" -d "$OUT/classes" \
  $(find android-lite/src "$OUT/gen" -name '*.java')
"$BT/d8" --release --min-api 24 --lib "$JAR" --output "$OUT" $(find "$OUT/classes" -name '*.class')
(cd "$OUT" && zip -q base.apk classes.dex)

"$BT/zipalign" -f -p 4 "$OUT/base.apk" "$OUT/aligned.apk"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASSWORD --ks-key-alias "${KEY_ALIAS:-vsoshai}" \
  --out "$OUT/vsosh-ai-trainer.apk" "$OUT/aligned.apk"
"$BT/apksigner" verify "$OUT/vsosh-ai-trainer.apk"
echo "Готово: $OUT/vsosh-ai-trainer.apk"
