#!/usr/bin/env bash
set -euo pipefail
bt="$ANDROID_HOME/build-tools/35.0.0"
api="$ANDROID_HOME/platforms/android-35/android.jar"
if [[ ! -x "$bt/aapt2" ]]; then bt=$(find "$ANDROID_HOME/build-tools" -maxdepth 1 -type d -name '[0-9]*' | sort -V | tail -1); fi
mkdir -p work/{classes,gen,dex,sizetest}
javac -encoding UTF-8 -d work/sizetest android/PanelSize.java tools/PanelSizeTest.java
java -ea -cp work/sizetest br.com.pokegio.flex.PanelSizeTest
"$bt/aapt2" compile --dir work/res -o work/res.zip
"$bt/aapt2" link -I "$api" --manifest android/AndroidManifest.xml -A work/assets --java work/gen -o work/base.apk work/res.zip
javac -encoding UTF-8 -source 8 -target 8 -classpath "$api" -d work/classes android/Main.java android/PanelSize.java work/gen/br/com/pokegio/flex/R.java
jar cf work/classes.jar -C work/classes .
"$bt/d8" --lib "$api" --min-api 26 --output work/dex work/classes.jar
zip -q -j work/base.apk work/dex/classes.dex
"$bt/zipalign" -f -p 4 work/base.apk work/aligned.apk
# Preserve o instalador assinado para atualizações de conteúdo da mesma edição.
identity(){ "$bt/aapt" dump badging "$1" | sed -n "s/^package: name='\\([^']*\\)' versionCode='\\([^']*\\)'.*/\\1:\\2/p"; }
target="$(identity work/aligned.apk)"
test "$target" = "br.com.pokegio.flex:180"
previous_id=''
if [[ -s previous/POKEGIO-Android.apk ]]; then previous_id="$(identity previous/POKEGIO-Android.apk)"; fi
if [[ "$previous_id" == "$target" && -z "${ANDROID_KEYSTORE_B64:-}" ]]; then
  cp previous/POKEGIO-Android.apk dist/POKEGIO-Android.apk
  echo 'Mantida a assinatura da primeira instalação. O guia é atualizado pela rede.'
else
  keyfile="$(mktemp -d)/signing.p12"
  trap 'rm -f "$keyfile"' EXIT
  if [[ -n "${ANDROID_KEYSTORE_B64:-}" ]]; then
    printf '%s' "$ANDROID_KEYSTORE_B64" | base64 -d > "$keyfile"
    test -n "$STORE_PASSWORD"
  else
    export STORE_PASSWORD="$(openssl rand -hex 30)"
    keytool -genkeypair -alias pokegio -keystore "$keyfile" -storetype PKCS12 -storepass:env STORE_PASSWORD -keyalg RSA -keysize 3072 -validity 10950 -dname 'CN=POKEGIO' -noprompt
  fi
  "$bt/apksigner" sign --ks "$keyfile" --ks-pass env:STORE_PASSWORD --ks-key-alias pokegio --out dist/POKEGIO-Android.apk work/aligned.apk
fi
test "$(identity dist/POKEGIO-Android.apk)" = "$target"
"$bt/apksigner" verify --verbose --print-certs dist/POKEGIO-Android.apk
"$bt/zipalign" -c -p 4 dist/POKEGIO-Android.apk
"$bt/aapt" dump badging dist/POKEGIO-Android.apk | head -n 12 || true
rm -f dist/*.idsig
zip -q -j dist/POKEGIO-Android.zip dist/POKEGIO-Android.apk

# O Flex legado mantém a assinatura e as preferências. Para a primeira
# instalação sem rede, distribua também o mesmo guia em uma identidade isolada.
offline=dist/POKEGIO-Android-Offline.apk
if git cat-file -e origin/stable:POKEGIO-Android-Offline.apk 2>/dev/null; then
  git show origin/stable:POKEGIO-Android-Offline.apk > "$offline"
  echo 'Preservada a instalação Offline. Novos guias chegam pelo canal do aplicativo.'
else
  sed -e 's/br.com.pokegio.flex/br.com.pokegio.offline/' \
      -e 's/android:name="\.Main/android:name="br.com.pokegio.flex.Main/g' \
      -e 's/POKEGIO Flex/POKEGIO Offline/' \
      -e 's/android:versionCode="180"/android:versionCode="11100"/' \
      -e "s/android:versionName=\"1.8.0\"/android:versionName=\"$(cat work/version)\"/" \
      android/AndroidManifest.xml > work/offline.xml
  "$bt/aapt2" link -I "$api" --manifest work/offline.xml -A work/assets -o work/offline.apk work/res.zip
  zip -q -j work/offline.apk work/dex/classes.dex
  "$bt/zipalign" -f -p 4 work/offline.apk work/offline-aligned.apk
  (
    temp="$(mktemp -d)"
    trap 'rm -f "$temp/offline.p12"; rmdir "$temp"' EXIT
    export OFFLINE_PASSWORD="$(openssl rand -hex 30)"
    keytool -genkeypair -alias pokegio -keystore "$temp/offline.p12" -storetype PKCS12 -storepass:env OFFLINE_PASSWORD -keyalg RSA -keysize 3072 -validity 10950 -dname 'CN=POKEGIO Offline' -noprompt
    "$bt/apksigner" sign --ks "$temp/offline.p12" --ks-pass env:OFFLINE_PASSWORD --ks-key-alias pokegio --out "$offline" work/offline-aligned.apk
  )
  unzip -p "$offline" assets/index.html | cmp - dist/POKEGIO.html
  unzip -p "$offline" classes.dex | cmp - work/dex/classes.dex
  echo "Guia integrado ao APK Offline e classes conferidas."
fi
rm -f "$offline.idsig"
test "$(identity "$offline")" = "br.com.pokegio.offline:11100"
"$bt/apksigner" verify --verbose "$offline"
"$bt/zipalign" -c -p 4 "$offline"
"$bt/aapt" dump badging "$offline" > work/offline-badging.txt
grep -F "launchable-activity: name='br.com.pokegio.flex.Main'" work/offline-badging.txt
