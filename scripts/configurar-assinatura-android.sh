#!/usr/bin/env bash
# Executar apenas em máquina privada do proprietário, com gh autenticado.
# O arquivo age é o backup cifrado; sua senha é solicitada pelo age, nunca pela automação.
set -euo pipefail
umask 077
repo=pethersonzada/mercavilo-mobile
backup=${1:?Informe um caminho novo para o backup .tar.age}
[[ "$backup" = *.tar.age && ! -e "$backup" ]]
for command in gh keytool openssl age base64; do command -v "$command" >/dev/null; done
[[ "$(gh api user --jq .login)" = pethersonzada ]]
# Não substituir uma chave já provisionada, inclusive se houver configuração parcial.
existing=$(gh secret list --repo "$repo" --json name --jq '.[].name')
if grep -Eq '^(MERCAVILO_)?ANDROID_(KEYSTORE_BASE64|KEYSTORE_PASSWORD|KEY_ALIAS|KEY_PASSWORD)$' <<< "$existing"; then
  echo "Já existem secrets de assinatura. Interrompido para evitar substituir a chave."
  exit 1
fi
if gh variable list --repo "$repo" --json name --jq '.[].name' | grep -Eq '^(MERCAVILO_)?ANDROID_CERT_SHA256$'; then
  echo "Já existe um certificado fixado. Interrompido."
  exit 1
fi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export KS_PASS=$(openssl rand -hex 32)
export KEY_PASS=$KS_PASS
KEY_ALIAS=mercavilo-release
keytool -genkeypair -keystore "$tmp/mercavilo.p12" -storetype PKCS12 -storepass:env KS_PASS \
  -keypass:env KEY_PASS -alias "$KEY_ALIAS" -keyalg RSA -keysize 3072 -validity 10950 \
  -dname 'CN=Mercavilo, O=Mercavilo, C=BR' >/dev/null 2>&1
printf '%s\n' "$KS_PASS" > "$tmp/senha.txt"
printf '%s\n' "$KEY_ALIAS" > "$tmp/alias.txt"
keytool -exportcert -keystore "$tmp/mercavilo.p12" -storepass:env KS_PASS -alias "$KEY_ALIAS" -file "$tmp/cert.der" >/dev/null 2>&1
cert=$(sha256sum "$tmp/cert.der" | cut -d' ' -f1)
printf '%s\n' "$cert" > "$tmp/certificado-sha256.txt"
# Criar e testar o backup cifrado antes de alterar GitHub. Requer a senha duas vezes.
tar -C "$tmp" -cf "$tmp/backup.tar" mercavilo.p12 senha.txt alias.txt certificado-sha256.txt
age -p -o "$backup" "$tmp/backup.tar"
age -d "$backup" | cmp -s "$tmp/backup.tar" -
chmod 600 "$backup"
# gh transmite via HTTPS, cifrando os secrets com a chave pública do repositório.
base64 -w 0 "$tmp/mercavilo.p12" | gh secret set MERCAVILO_ANDROID_KEYSTORE_BASE64 --repo "$repo"
printf '%s' "$KS_PASS" | gh secret set MERCAVILO_ANDROID_KEYSTORE_PASSWORD --repo "$repo"
printf '%s' "$KEY_PASS" | gh secret set MERCAVILO_ANDROID_KEY_PASSWORD --repo "$repo"
printf '%s' "$KEY_ALIAS" | gh secret set MERCAVILO_ANDROID_KEY_ALIAS --repo "$repo"
printf '%s' "$cert" | gh variable set MERCAVILO_ANDROID_CERT_SHA256 --repo "$repo"
printf '%s' 'https://mercavilo-api.onrender.com' | gh variable set MERCAVILO_RELEASE_API_URL --repo "$repo"
printf 'Certificado público: %s\nBackup cifrado: %s\n' "$cert" "$backup"
