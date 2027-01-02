#!/usr/bin/env bash
# chay.sh — DO5, đo trước khi lập kế hoạch (không phải phép đo của evals.yaml). Chỉ chạy ở khe phụ M5.
set -euo pipefail
cd "$(dirname "$0")/../../../.."
[ "$(uname -n)" = OMRE-MANHPL-M5.local ] || { echo "không phải M5, không chạy"; exit 96; }
bash db/db-thu.sh oneinvest_suite_do5truoc --chay node _acceptance/noi-can-vao-thang-bac/rang/do-truoc/do.mjs "$@"
