#!/usr/bin/env bash
# tai-lieu.sh — E10 (AC-9): từ vựng khớp mappings.yaml, rồi tai-lieu.mjs.
set -euo pipefail
cd "$(dirname "$0")/../../.."
source _acceptance/chuan-hoa-thuoc-tinh-can/probes/khong-cloud.sh
trap 'rm -rf "$NHA_TRONG"' EXIT
"${KHONG_CLOUD[@]}" node pipeline/vocab.mjs --check
"${KHONG_CLOUD[@]}" node _acceptance/chuan-hoa-thuoc-tinh-can/probes/tai-lieu.mjs
