#!/usr/bin/env bash
# do.sh <AC-n>: các ca «NB2-AC-n» trên cụm PostGIS dùng một lần, DB trắng do ca tự dựng từ db/migrations (không chép DB máy thu).
# AC-1 tới AC-4 ở app/tests/xuat-xu-nhan.test.tsx, AC-5 tới AC-9 ở pipeline/scripts/xuat-xu-nhan.itest.mjs. Mẫu tên không khớp ca nào thì node --test
# vẫn thoát 0, nên ở đây đòi ít nhất một ca đạt. Thoát 0 đạt · 1 đỏ · 2 gọi sai · 3 không ca nào chạy.
set -uo pipefail
goc=$(cd "$(dirname "$0")/../../.." && pwd) || exit 2
case "${1:-}" in
  AC-[1-4]) cd "$goc/app" || exit 2; lenh=(node --import tsx --test); tep=tests/xuat-xu-nhan.test.tsx ;;
  AC-[5-9]) cd "$goc/pipeline" || exit 2; lenh=(node --test); tep=scripts/xuat-xu-nhan.itest.mjs ;;
  *) echo "cách dùng: do.sh AC-<1-9>" >&2; exit 2 ;;
esac
ra=$(mktemp); trap 'rm -f "$ra"' EXIT
bash "$goc/db/db-thu.sh" oneinvest_suite_nb2 --chay-trong bash -c 'export DBV_PG_SERVER="${DATABASE_URL%/*}"; exec "$@"' _ \
  "${lenh[@]}" --test-reporter=tap --test-name-pattern="^NB2-$1 " "$tep" 2>&1 | tee "$ra"
ma=${PIPESTATUS[0]}
[ "$ma" = 0 ] || exit "$ma"
/usr/bin/grep -qE "^ *ok [0-9]+ - NB2-$1 " "$ra" || { echo "do.sh: không ca nào mang NB2-$1 chạy"; exit 3; }
