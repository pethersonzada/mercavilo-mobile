#!/usr/bin/env bash
# A chave privada exclusiva assina o APK. A antiga só certifica a transição.
set -euo pipefail
umask 077
: "${ANDROID_HOME:?}" "${KS_PASS:?}" "${KEY_PASS:?}" "${KEY_ALIAS:?}" "${CERT_SHA256:?}"
[[ $# -eq 3 ]] || { echo "Uso: assinar-android.sh KEYSTORE APK_ENTRADA APK_SAIDA"; exit 2; }
[[ "$CERT_SHA256" =~ ^[[:xdigit:]]{64}$ ]] || { echo "CERT_SHA256 inválido" >&2; exit 2; }
[[ -s "$1" && -s "$2" ]] || { echo "Keystore ou APK de entrada ausente ou vazio" >&2; exit 2; }
ks=$1
input=$2
output=$3
[[ "$(realpath -m "$input")" != "$(realpath -m "$output")" ]] || { echo "APK de saída deve ser diferente da entrada" >&2; exit 2; }
tools=$(find "$ANDROID_HOME/build-tools" -name apksigner -type f | sort -V | tail -1)
aapt="$(dirname "$tools")/aapt"
old_cert=fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
keytool -exportcert -keystore "$ks" -storepass:env KS_PASS -alias "$KEY_ALIAS" -file "$tmp/new.der" >/dev/null 2>&1
new_cert=$(sha256sum "$tmp/new.der" | cut -d' ' -f1)
[[ "$new_cert" = "${CERT_SHA256,,}" && "$new_cert" != "$old_cert" ]]
# A rotação usa exclusivamente o template que originou o certificado publicado.
# Ele não pode ser usado para assinar o APK final.
tar xOf node_modules/expo/template.tgz package/android/app/debug.keystore > "$tmp/old.jks"
export LEGACY_TEMPLATE_PASS=android
keytool -exportcert -keystore "$tmp/old.jks" -storepass:env LEGACY_TEMPLATE_PASS -alias androiddebugkey -file "$tmp/old.der" >/dev/null 2>&1
[[ "$(sha256sum "$tmp/old.der" | cut -d' ' -f1)" = "$old_cert" ]]
# Rejeitar APKs que possam cair na assinatura antiga em versões anteriores.
"$aapt" dump badging "$input" > "$tmp/badging"
grep -Fx "sdkVersion:'33'" "$tmp/badging"
"$tools" rotate --out "$tmp/lineage" \
  --old-signer --ks "$tmp/old.jks" --ks-key-alias androiddebugkey --ks-pass env:LEGACY_TEMPLATE_PASS \
  --set-installed-data true --set-shared-uid false --set-permission false --set-rollback false --set-auth false \
  --new-signer --ks "$ks" --ks-key-alias "$KEY_ALIAS" --ks-pass env:KS_PASS --key-pass env:KEY_PASS
"$tools" sign --ks "$ks" --ks-key-alias "$KEY_ALIAS" --ks-pass env:KS_PASS --key-pass env:KEY_PASS \
  --lineage "$tmp/lineage" --rotation-min-sdk-version 28 \
  --v1-signing-enabled false --v2-signing-enabled false --out "$output" "$input"
"$tools" verify --verbose --print-certs "$output" > "$tmp/verify"
grep -Fx "Verified using v3 scheme (APK Signature Scheme v3): true" "$tmp/verify"
actual=$(bash scripts/certificado-apk.sh "$tools" "$output")
[[ "$actual" = "$new_cert" ]] || { echo "Certificado verificado não corresponde ao esperado: $actual" >&2; exit 1; }
echo "APK assinado exclusivamente com o certificado novo: $new_cert"
