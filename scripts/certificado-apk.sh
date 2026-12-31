#!/usr/bin/env bash
# Verifica o APK e aceita os formatos de signatário emitidos pelo apksigner.
# Não aceita certificados de source stamp, linhagem ou chaves públicas.
set -euo pipefail
[[ $# = 2 ]] || exit 2
output=$("$1" verify --verbose --print-certs "$2" 2>&1) || {
  printf '%s\n' "$output" >&2
  exit 1
}
certificates=$(sed -nE \
  -e 's/^[[:space:]]*Signer[[:space:]]+(#[0-9]+( \(minSdkVersion=[^)]*\))?|\(minSdkVersion=[^)]*\))[[:space:]]+certificate SHA-256 digest:[[:space:]]*([[:xdigit:]]{64})[[:space:]]*$/\3/p' \
  -e 's/^[[:space:]]*V[123](\.[0-9]+)?[[:space:]]+Signer:[[:space:]]+certificate SHA-256 digest:[[:space:]]*([[:xdigit:]]{64})[[:space:]]*$/\2/p' \
  <<< "$output" | tr '[:upper:]' '[:lower:]' | sort -u)
if [[ ! "$certificates" =~ ^[0-9a-f]{64}$ ]]; then
  echo "Certificado único não comprovado pelo apksigner." >&2
  # Apenas informações públicas do APK, necessárias para diagnosticar o formato.
  printf '%s\n' "$output" >&2
  printf 'Certificados distintos reconhecidos: %s\n' "$(printf '%s\n' "$certificates" | grep -Ec '^[0-9a-f]{64}$' || true)" >&2
  exit 1
fi
printf '%s\n' "$certificates"
