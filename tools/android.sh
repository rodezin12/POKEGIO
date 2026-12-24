#!/usr/bin/env bash
set -euo pipefail
bt="$ANDROID_HOME/build-tools/35.0.0"
api="$ANDROID_HOME/platforms/android-35/android.jar"
if [[ ! -x "$bt/aapt2" ]]; then bt=$(find "$ANDROID_HOME/build-tools" -maxdepth 1 -type d -name '[0-9]*' | sort -V | tail -1); fi
mkdir -p work/{classes,gen,dex,sizetest}
javac -encoding UTF-8 -d work/sizetest android/PanelSize.java android/BerryPlan.java tools/PanelSizeTest.java tools/BerryPlanTest.java
java -ea -cp work/sizetest br.com.pokegio.berries.PanelSizeTest
java -ea -cp work/sizetest br.com.pokegio.berries.BerryPlanTest
mkdir -p work/res/raw
# Três notas, repetidas três vezes. O volume e a vibração seguem o canal Android.
python3 - <<'PY'
import math,struct,wave
rate=22050
with wave.open('work/res/raw/berry_alert.wav','wb') as out:
    out.setparams((1,2,rate,0,'NONE','not compressed'))
    for repeat in range(3):
        for freq in (660,880,990):
            data=bytearray()
            for j in range(int(rate*.22)):
                t=j/rate
                env=max(0,min(t/.012,1,(.21-t)/.09))
                data.extend(struct.pack('<h',round(21000*env*math.sin(2*math.pi*freq*t))))
            out.writeframes(data)
        out.writeframes(bytes(int(rate*.24)*2))
PY
"$bt/aapt2" compile --dir work/res -o work/res.zip
# A versão do APK vem de native/VERSION. Com a chave permanente, o app passa a se
# chamar br.com.pokegio.app e consegue instalar as próprias atualizações.
native="$(tr -d '[:space:]' < native/VERSION)"
IFS=. read -r major minor patch <<< "$native"
code=$((major*10000+minor*100+patch))
link=(--version-code "$code" --version-name "$native" --replace-version)
appid=br.com.pokegio.berries
if [[ -n "${ANDROID_KEYSTORE_B64:-}" ]]; then
  appid=br.com.pokegio.app
  link+=(--rename-manifest-package "$appid")
fi
"$bt/aapt2" link -I "$api" --manifest android/AndroidManifest.xml "${link[@]}" -A work/assets --java work/gen -o work/base.apk work/res.zip
javac -encoding UTF-8 -source 8 -target 8 -classpath "$api" -d work/classes android/Main.java android/BerryPlan.java android/BerryAlarm.java android/PanelSize.java android/Updater.java work/gen/br/com/pokegio/berries/R.java
jar cf work/classes.jar -C work/classes .
"$bt/d8" --lib "$api" --min-api 26 --output work/dex work/classes.jar
zip -q -j work/base.apk work/dex/classes.dex
"$bt/zipalign" -f -p 4 work/base.apk work/aligned.apk
# Preserve o instalador assinado para atualizações de conteúdo da mesma edição.
identity(){ "$bt/aapt" dump badging "$1" | sed -n "s/^package: name='\\([^']*\\)' versionCode='\\([^']*\\)'.*/\\1:\\2/p"; }
target="$(identity work/aligned.apk)"
test "$target" = "$appid:$code"
previous_id=''
if [[ -s previous/POKEGIO-Android.apk ]]; then previous_id="$(identity previous/POKEGIO-Android.apk)"; fi
if [[ -n "$previous_id" && -z "${ANDROID_KEYSTORE_B64:-}" ]]; then
  cp previous/POKEGIO-Android.apk dist/POKEGIO-Android.apk
  if [[ "$previous_id" != "$target" ]]; then
    echo '::warning::Sem a chave permanente: o APK anterior foi mantido e o Android não se atualiza sozinho.'
    target="$previous_id"
  fi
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
  unzip -p dist/POKEGIO-Android.apk assets/index.html | cmp - dist/POKEGIO.html
  unzip -p dist/POKEGIO-Android.apk classes.dex | cmp - work/dex/classes.dex
  if [[ "$previous_id" == "$appid":* ]]; then
    signer(){ "$bt/apksigner" verify --print-certs "$1" | grep -F 'certificate SHA-256 digest:'; }
    previous_signer="$(signer previous/POKEGIO-Android.apk)"
    test "$previous_signer" = "$(signer dist/POKEGIO-Android.apk)"
  fi
fi
test "$(identity dist/POKEGIO-Android.apk)" = "$target"
"$bt/apksigner" verify --verbose --print-certs dist/POKEGIO-Android.apk
"$bt/zipalign" -c -p 4 dist/POKEGIO-Android.apk
"$bt/aapt" dump badging dist/POKEGIO-Android.apk > work/android-badging.txt
grep -F "launchable-activity: name='br.com.pokegio.berries.Main'" work/android-badging.txt
grep -Fx "application-label:'POKEGIO'" work/android-badging.txt
rm -f dist/*.idsig
"$bt/aapt" dump permissions dist/POKEGIO-Android.apk > work/permissions.txt
for permission in SCHEDULE_EXACT_ALARM POST_NOTIFICATIONS VIBRATE RECEIVE_BOOT_COMPLETED; do
  grep -F "android.permission.$permission" work/permissions.txt
done
unzip -p dist/POKEGIO-Android.apk res/raw/berry_alert.wav | cmp - work/res/raw/berry_alert.wav
cp dist/POKEGIO-Android.apk dist/POKEGIO.apk
zip -q -j dist/POKEGIO-Android.zip dist/POKEGIO-Android.apk

# A edição Janela inclui o guia local. Mantenha os dois endereços de download
# apontando para um só aplicativo, com a mesma assinatura e o mesmo progresso.
cp dist/POKEGIO-Android.apk dist/POKEGIO-Android-Offline.apk
cmp dist/POKEGIO-Android.apk dist/POKEGIO-Android-Offline.apk
unzip -p dist/POKEGIO-Android.zip POKEGIO-Android.apk | cmp - dist/POKEGIO-Android.apk
