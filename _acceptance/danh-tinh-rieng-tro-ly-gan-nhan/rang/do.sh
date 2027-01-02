#!/usr/bin/env bash
# do.sh <AC-n>: các ca «NB6-AC-n» trên cụm PostGIS dùng một lần, DB trắng do ca tự dựng từ db/migrations (không chép DB máy thu).
# AC-1 tới AC-8 ở app/tests/danh-tinh-tro-ly.test.tsx; AC-5 chạy thêm trọn scripts/cap-token-may.test.mjs; AC-9 ở giu-nguyen.mjs; AC-10 ở ho-so-ap.mjs.
# Mẫu tên không khớp ca nào thì node --test vẫn thoát 0, nên ở đây đòi ít nhất một ca đạt. Thoát 0 đạt · 1 đỏ · 2 gọi sai · 3 không ca nào chạy.
set -uo pipefail
goc=$(cd "$(dirname "$0")/../../.." && pwd) || exit 2
cum() { bash "$goc/db/db-thu.sh" oneinvest_suite_nb6 --chay-trong bash -c 'export DBV_PG_SERVER="${DATABASE_URL%/*}"; exec "$@"' _ "$@"; }
case "${1:-}" in
  AC-[1-8]) ;;
  AC-9) cum node "$goc/_acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/giu-nguyen.mjs"; exit ;;
  AC-10) cum node "$goc/_acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/ho-so-ap.mjs"; exit ;;
  *) echo "cách dùng: do.sh AC-<1-10>" >&2; exit 2 ;;
esac
if [ "$1" = AC-5 ]; then DATABASE_URL=postgres://127.0.0.1:1/khong node --test "$goc/scripts/cap-token-may.test.mjs" || exit 1; fi
cd "$goc/app" || exit 2
ra=$(mktemp); trap 'rm -f "$ra"' EXIT
cum node --import tsx --test --test-reporter=tap --test-name-pattern="^NB6-$1 " tests/danh-tinh-tro-ly.test.tsx 2>&1 | tee "$ra"
ma=${PIPESTATUS[0]}
[ "$ma" = 0 ] || exit "$ma"
/usr/bin/grep -qE "^ *ok [0-9]+ - NB6-$1 " "$ra" || { echo "do.sh: không ca nào mang NB6-$1 chạy"; exit 3; }
