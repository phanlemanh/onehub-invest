#!/usr/bin/env bash
# test-app.sh <AC-n>: các ca «HT95-AC-n» của app/tests/che-ten-trong-chu-bai.test.tsx và che-ten-doc-so-qua-client.test.tsx trên cụm PostGIS dùng một lần, DB trắng do ca tự
# dựng từ migration (không chép DB máy thu). Mẫu tên không khớp ca nào thì
# node --test vẫn thoát 0, nên ở đây đòi ít nhất một ca đạt. Thoát 0 đạt · 1 đỏ · 2 gọi sai · 3 không ca nào chạy.
set -uo pipefail
cd "$(dirname "$0")/../../../app" || exit 2
[[ "${1:-}" =~ ^AC-[1-9]$ ]] || { echo "cách dùng: test-app.sh AC-<n>" >&2; exit 2; }
ra=$(mktemp); trap 'rm -f "$ra"' EXIT
bash ../db/db-thu.sh oneinvest_suite_ht95t --chay-trong bash -c 'DBV_PG_SERVER="${DATABASE_URL%/*}" exec node --import tsx --test --test-reporter=tap --test-name-pattern="^HT95-$1 " tests/che-ten-trong-chu-bai.test.tsx tests/che-ten-doc-so-qua-client.test.tsx' _ "$1" 2>&1 | tee "$ra"
ma=${PIPESTATUS[0]}
[ "$ma" = 0 ] || exit "$ma"
/usr/bin/grep -qE "^ *ok [0-9]+ - HT95-$1 " "$ra" || { echo "test-app: không ca nào mang HT95-$1 chạy"; exit 3; }
