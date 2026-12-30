#!/usr/bin/env bash
# Aceita a apresentação antiga e a apresentação de signatários por faixa SDK.
# Recusa mais de um certificado distinto e nunca aceita o source stamp.
set -euo pipefail
[[ $# = 2 ]] || exit 2
output=$("$1" verify --print-certs "$2")
certificates=$(sed -nE 's/^Signer (#[0-9]+|\(minSdkVersion=[^)]*\)) certificate SHA-256 digest: ([[:xdigit:]]{64})$/\2/p' <<< "$output" | tr '[:upper:]' '[:lower:]' | sort -u)
if [[ ! "$certificates" =~ ^[0-9a-f]{64}$ ]]; then
  echo "Certificado único não comprovado pelo apksigner." >&2
  printf '%s\n' "$output" | grep -Ei '^Signer .*certificate SHA-256 digest:|^Verified using v[123] scheme' >&2 || true
  echo "Certificados distintos reconhecidos: $(printf '%s\n' "$certificates" | grep -Ec '^[0-9a-f]{64}
printf '%s\n' "$certificates"
 || true)" >&2
  exit 1
fi
printf '%s\n' "$certificates"
