#!/usr/bin/env bash
# Aceita a apresentação antiga e a apresentação de signatários por faixa SDK.
# Recusa mais de um certificado distinto e nunca aceita o source stamp.
set -euo pipefail
[[ $# = 2 ]] || exit 2
output=$("$1" verify --print-certs "$2")
certificates=$(sed -nE 's/^Signer (#[0-9]+|\(minSdkVersion=[^)]*\)) certificate SHA-256 digest: ([[:xdigit:]]{64})$/\2/p' <<< "$output" | tr '[:upper:]' '[:lower:]' | sort -u)
[[ "$certificates" =~ ^[0-9a-f]{64}$ ]] || { echo "Certificado único não comprovado pelo apksigner." >&2; exit 1; }
printf '%s\n' "$certificates"
