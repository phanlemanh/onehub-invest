#!/usr/bin/env bash
# BT12 quyen-thu-qua-hop-dong-doc — lệnh của từng eval. Chạy từ gốc kho: bash _acceptance/quyen-thu-qua-hop-dong-doc/rang/chay.sh <E1..E11>
# E1, E3, E4: DB dùng một lần dựng từ migration. E2: DB của lượt nhân từ bản chép DB máy thu (M5). E5–E11: bàn thử hai phía.
# Dòng cuối «E<n> đạt» chỉ in khi mọi lệnh của eval thoát 0.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
R=_acceptance/quyen-thu-qua-hop-dong-doc/rang
E="${1:-}"
trong() { bash db/db-thu.sh "oneinvest_suite_bt12_$(echo "$E" | tr 'A-Z' 'a-z')" --chay-trong "$@"; }
case "$E" in
  E1) trong node "$R/chay-ca.mjs" pipeline/scripts/quyen-thu.test.mjs QT1- 3 ;;
  E2) bash db/db-thu.sh oneinvest_suite_bt12_e2 --chay node "$R/do-ban-chep.mjs" ;;
  E3) trong node "$R/chay-ca.mjs" pipeline/scripts/quyen-thu.test.mjs QT2- 6 ;;
  E4) trong node "$R/chay-ca.mjs" pipeline/scripts/quyen-thu.test.mjs QT3- 4 pipeline/scripts/so-lenh.itest.mjs SL-AC-6 2 pipeline/scripts/so-lenh.itest.mjs SL-AC-10 1 ;;
  E5|E6|E7|E8|E9) trong node "$R/ban-thu/chay-hai-phia.mjs" "$E" ;;
  E10) node "$R/ban-thu/soat-tinh.mjs" ;;
  E11) trong node "$R/ban-thu/ca-cu.mjs" ;;
  *) echo "dùng: chay.sh <E1..E11>" >&2; exit 2 ;;
esac
echo "$E đạt"
