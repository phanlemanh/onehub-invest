#!/usr/bin/env bash
# BT21 chuan-dau-ra-cua-nguon — lệnh của từng eval. Chạy từ gốc kho: bash _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh <E1..E10>
# E1–E9: DB dùng một lần dựng từ migration, kho bản thu tạm. E10: máy thu thật, dưới khoá s4 của đợt.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
R=_acceptance/chuan-dau-ra-cua-nguon/rang
ca() { exec bash db/db-thu.sh "oneinvest_suite_bt21_e$1" --chay-trong node "$R/chay-ca.mjs" "BT21-AC-$1 " "$2"; }
case "${1:-}" in
  E1) ca 1 2 ;;
  E2) ca 2 3 ;;
  E3) ca 3 2 ;;
  E4) ca 4 4 ;;
  E5) ca 5 3 ;;
  E6) ca 6 1 ;;
  E7) ca 7 1 ;;
  E8) ca 8 2 ;;
  E9) ca 9 3 ;;
  E10) exec node "$R/do-that.mjs" ;;
  *) echo "dùng: chay.sh <E1..E10>" >&2; exit 2 ;;
esac
