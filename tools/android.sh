#!/usr/bin/env bash
set -euo pipefail
bt="$ANDROID_HOME/build-tools/35.0.0"
api="$ANDROID_HOME/platforms/android-35/android.jar"
if [[ ! -x "$bt/aapt2" ]]; then bt=$(find "$ANDROID_HOME/build-tools" -maxdepth 1 -type d -name '[0-9]*' | sort -V | tail -1); fi
mkdir -p work/{classes,gen,dex,sizetest}
javac -encoding UTF-8 -d work/sizetest android/PanelSize.java tools/PanelSizeTest.java
java -ea -cp work/sizetest br.com.pokegio.opacidade.PanelSizeTest
"$bt/aapt2" compile --dir work/res -o work/res.zip
"$bt/aapt2" link -I "$api" --manifest android/AndroidManifest.xml -A work/assets --java work/gen -o work/base.apk work/res.zip
javac -encoding UTF-8 -source 8 -target 8 -classpath "$api" -d work/classes android/Main.java android/PanelSize.java work/gen/br/com/pokegio/opacidade/R.java
jar cf work/classes.jar -C work/classes .
"$bt/d8" --lib "$api" --min-api 26 --output work/dex work/classes.jar
zip -q -j work/base.apk work/dex/classes.dex
"$bt/zipalign" -f -p 4 work/base.apk work/aligned.apk
# Preserve o instalador assinado para atualizações de conteúdo da mesma edição.
identity(){ "$bt/aapt" dump badging "$1" | sed -n "s/^package: name='\\([^']*\\)' versionCode='\\([^']*\\)'.*/\\1:\\2/p"; }
target="$(identity work/aligned.apk)"
test "$target" = "br.com.pokegio.opacidade:11500"
previous_id=''
if [[ -s previous/POKEGIO-Android.apk ]]; then previous_id="$(identity previous/POKEGIO-Android.apk)"; fi
if [[ "$previous_id" == "$target" && -z "${ANDROID_KEYSTORE_B64:-}" ]]; then
  cp previous/POKEGIO-Android.apk dist/POKEGIO-Android.apk
  echo 'Mantida a assinatura da primeira instalação. O guia é atualizado pela rede.'
else
  if [[ "$previous_id" == br.com.pokegio.opacidade:* && -z "${ANDROID_KEYSTORE_B64:-}" ]]; then
    echo 'Nova versão da janela sem a chave da instalação anterior.' >&2
    exit 1
  fi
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
  unzip -p dist/POKEGIO-Android.apk assets/index.html | cmp - dist/POKEGIO.html
  unzip -p dist/POKEGIO-Android.apk classes.dex | cmp - work/dex/classes.dex
  if [[ "$previous_id" == br.com.pokegio.opacidade:* ]]; then
    signer(){ "$bt/apksigner" verify --print-certs "$1" | grep -F 'certificate SHA-256 digest:'; }
    previous_signer="$(signer previous/POKEGIO-Android.apk)"
    test "$previous_signer" = "$(signer dist/POKEGIO-Android.apk)"
  fi
fi
test "$(identity dist/POKEGIO-Android.apk)" = "$target"
"$bt/apksigner" verify --verbose --print-certs dist/POKEGIO-Android.apk
"$bt/zipalign" -c -p 4 dist/POKEGIO-Android.apk
"$bt/aapt" dump badging dist/POKEGIO-Android.apk > work/android-badging.txt
grep -F "launchable-activity: name='br.com.pokegio.opacidade.Main'" work/android-badging.txt
rm -f dist/*.idsig
zip -q -j dist/POKEGIO-Android.zip dist/POKEGIO-Android.apk

# A edição Janela inclui o guia local. Mantenha os dois endereços de download
# apontando para um só aplicativo, com a mesma assinatura e o mesmo progresso.
cp dist/POKEGIO-Android.apk dist/POKEGIO-Android-Offline.apk
cmp dist/POKEGIO-Android.apk dist/POKEGIO-Android-Offline.apk
unzip -p dist/POKEGIO-Android.zip POKEGIO-Android.apk | cmp - dist/POKEGIO-Android.apk
