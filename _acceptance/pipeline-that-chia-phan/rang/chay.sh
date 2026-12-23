#!/usr/bin/env bash
# Cửa vào phép kiểm của hồ sơ pipeline-that-chia-phan: bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E<n>
set -euo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
R="$GOC/_acceptance/pipeline-that-chia-phan/rang"
cd "$GOC"
unset NODE_TEST_CONTEXT
case "${1:-}" in
  E1|E2|E3|E4|E5) exec node --test --test-concurrency=1 --test-name-pattern="^$1 " scripts/pipeline-that-chia.test.mjs ;;
  E6) exec node "$R/e6.mjs" ${2:+"$2"} ;;
  E7|E8) exec node "$R/e7-e8.mjs" "$1" ;;
  E9) exec node "$R/e9.mjs" ;;
  *) echo "chay.sh: cần E1…E9, có «${1:-}»" >&2; exit 2 ;;
esac
