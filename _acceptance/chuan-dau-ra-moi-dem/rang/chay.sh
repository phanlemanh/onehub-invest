#!/usr/bin/env bash
# C2 chuan-dau-ra-moi-dem — lệnh của từng eval. Chạy từ gốc kho: bash _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh <E1..E12>
# E1–E9: DB dùng một lần dựng từ migration, kho bản thu tạm. E10: không DB. E11: DB chép của riêng lượt. E12: máy thu thật, dưới khoá s4, chỉ đọc.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
R=_acceptance/chuan-dau-ra-moi-dem/rang
db() { local e=$1; shift; bash db/db-thu.sh "oneinvest_suite_c2_e$e" --chay-trong "$@"; }
ca() { db "$1" node "$R/chay-ca.mjs" scripts/chuan-dau-ra-moi-dem.test.mjs "C2-AC-$1 " "$2"; }
E=${1:-}
case "$E" in
  E1) ca 1 2 ;;
  E2) db 2 bash -c 'node "$0/chay-ca.mjs" scripts/chuan-dau-ra-moi-dem.test.mjs "C2-AC-2 " 4 && node "$0/chay-ca.mjs" "$0/ban-cu.test.mjs" "C2-E2 " 2' "$R" ;;
  E3) ca 3 5 ;;
  E4) ca 4 2 ;;
  E5) ca 5 4 ;;
  E6) ca 6 3 ;;
  E7) ca 7 3 ;;
  E8) ca 8 2 ;;
  E9) ca 9 3 ;;
  E10) bash "$R/nhan-ops.sh" ;;
  E11) bash "$R/chuoi-15-phut.sh" ;;
  E12) node "$R/do-that.mjs" ;;
  *) echo "dùng: chay.sh <E1..E12>" >&2; exit 2 ;;
esac
echo "$E đạt"
