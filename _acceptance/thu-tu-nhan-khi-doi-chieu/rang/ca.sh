#!/usr/bin/env bash
# ca.sh <AC-n>: các ca «NB16-AC-n» của app/tests/thu-tu-nhan.test.tsx trên cụm PostGIS dùng một lần, DB trắng do ca tự dựng từ db/migrations.
# Ca lấy máy chủ từ DBV_PG_SERVER (pipeline/scripts/db-thu-dbv.mjs), mặc định là cụm chung cổng 5433, nên phải trỏ biến ấy về cụm của lượt.
# Mẫu tên không khớp ca nào thì node --test vẫn thoát 0, nên ở đây đòi đủ số ca đạt. Thoát 0 đạt · 1 đỏ · 2 gọi sai · 3 thiếu ca · 4 sai cụm.
set -uo pipefail
goc=$(cd "$(dirname "$0")/../../.." && pwd) || exit 2
case "${1:-}" in AC-4) can=2 ;; AC-1|AC-2|AC-5) can=1 ;; *) echo "cách dùng: ca.sh AC-<1|2|4|5>" >&2; exit 2 ;; esac
cd "$goc/app" || exit 2
ra=$(mktemp); trap 'rm -f "$ra"' EXIT
bash ../db/db-thu.sh oneinvest_suite_nb16 --chay-trong bash -c 'export DBV_PG_SERVER="${DATABASE_URL%/*}"
  case "$DBV_PG_SERVER" in *:5433|"") echo "ca.sh: đang trỏ cụm chung, không chạy"; exit 4 ;; esac
  exec node --import tsx --test --test-concurrency=1 --test-reporter=tap --test-name-pattern="^NB16-$1 " tests/thu-tu-nhan.test.tsx' _ "$1" 2>&1 | tee "$ra"
ma=${PIPESTATUS[0]}
[ "$ma" = 0 ] || exit "$ma"
dat=$(/usr/bin/grep -cE "^ *ok [0-9]+ - NB16-$1 " "$ra")
[ "$dat" = "$can" ] || { echo "ca.sh: cần $can ca NB16-$1 đạt, thấy $dat"; exit 3; }
