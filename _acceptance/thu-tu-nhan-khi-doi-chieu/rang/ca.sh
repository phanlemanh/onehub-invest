#!/usr/bin/env bash
# ca.sh <AC-n>: các ca «NB16-AC-n» của app/tests/thu-tu-nhan.test.tsx trên cụm PostGIS dùng một lần, DB trắng do ca tự dựng từ db/migrations.
# canh-cum.sh trỏ ca về cụm ấy và từ chối cụm chung cổng 5433. Mẫu tên không khớp ca nào thì node --test vẫn thoát 0, nên ở đây đòi đủ số ca đạt.
# Thoát 0 đạt · 1 đỏ · 2 gọi sai · 3 thiếu ca · 4 sai cụm.
set -uo pipefail
R="$(cd "$(dirname "$0")" && pwd)"
case "${1:-}" in AC-4) can=2 ;; AC-1|AC-2|AC-5) can=1 ;; *) echo "cách dùng: ca.sh AC-<1|2|4|5>" >&2; exit 2 ;; esac
cd "$R/../../../app" || exit 2
ra=$(mktemp); trap 'rm -f "$ra"' EXIT
bash ../db/db-thu.sh oneinvest_suite_nb16 --chay-trong bash "$R/canh-cum.sh" \
  node --import tsx --test --test-concurrency=1 --test-reporter=tap --test-name-pattern="^NB16-$1 " tests/thu-tu-nhan.test.tsx 2>&1 | tee "$ra"
ma=${PIPESTATUS[0]}
[ "$ma" = 0 ] || exit "$ma"
dat=$(/usr/bin/grep -cE "^ *ok [0-9]+ - NB16-$1 " "$ra")
[ "$dat" = "$can" ] || { echo "ca.sh: cần $can ca NB16-$1 đạt, thấy $dat"; exit 3; }
