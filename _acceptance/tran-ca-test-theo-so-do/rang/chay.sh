#!/usr/bin/env bash
# Cửa vào phép kiểm của hồ sơ tran-ca-test-theo-so-do: bash _acceptance/tran-ca-test-theo-so-do/rang/chay.sh E<n>
# E1–E4 không chạm Postgres; E5 chỉ đọc đầu ra hai lượt đã chạy trên M5.
set -euo pipefail
R="$(cd "$(dirname "$0")" && pwd)"
cd "$R/../../.."
unset NODE_TEST_CONTEXT DATABASE_URL TEST_DATABASE_URL_ADMIN DB_THU_DB DB_THU_NGUON CI
case "${1:-}" in
  E1|E2|E3|E4|E5) exec node "$R/$(printf '%s' "$1" | tr E e).mjs" ;;
  *) echo "chay.sh: cần E1…E5, có «${1:-}»" >&2; exit 2 ;;
esac
