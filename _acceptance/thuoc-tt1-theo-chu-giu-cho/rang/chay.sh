#!/usr/bin/env bash
# HT86 thuoc-tt1-theo-chu-giu-cho — lệnh của từng eval. Chạy từ gốc kho: bash _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh <E1..E6>
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
DB_TEST=scripts/thuoc-dang-den-invest.db.test.mjs
THUAN=scripts/thuoc-dang-den-invest-noi-chay.test.mjs
case "${1:-}" in
  E1|E2) exec bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 "$DB_TEST" ;;
  E3) exec env -u DATABASE_URL node --test --test-name-pattern='^HT86-AC-3 ' "$THUAN" ;;
  E4) exec bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/noi-chay.mjs ;;
  E5) exec env -u DATABASE_URL node --test --test-name-pattern='^HT86-AC-5 ' "$THUAN" ;;
  E6) exec env -u DATABASE_URL node --test --test-name-pattern='^HT86-AC-6 ' "$THUAN" ;;
  *) echo "dùng: chay.sh <E1..E6>" >&2; exit 2 ;;
esac
