#!/usr/bin/env bash
# do.sh <AC-n>: các ca «NB5-AC-n» của một tiêu chí, trên cụm PostGIS dùng một lần, DB trắng do ca tự dựng từ db/migrations (không chép DB máy thu).
# AC-1 ở agent (sinh tệp bằng chính chay(), rồi nạp bằng pipeline); AC-9 là trọn tệp kiểm của NB9 cộng ca mới, vì tiêu chí đòi các ca cũ còn xanh; các tiêu
# chí khác ở app, gồm cả phần màn. Mẫu tên không khớp ca nào thì node --test vẫn thoát 0, nên ở đây đòi ít nhất một ca đạt.
# Thoát 0 đạt · 1 đỏ · 2 gọi sai · 3 không ca nào chạy.
set -uo pipefail
goc=$(cd "$(dirname "$0")/../../.." && pwd) || exit 2
[[ "${1:-}" =~ ^AC-([1-9]|10)$ ]] || { echo "cách dùng: do.sh AC-<1–10>" >&2; exit 2; }
ten=(--test-name-pattern="^NB5-$1 ")
case "$1" in
  AC-1) cho=agent; nap=(--import tsx); tep=(tests/cham-bong-lo.test.ts) ;;
  AC-9) cho=pipeline; nap=(); ten=(); tep=(scripts/dong-the-bo-sung-tin.test.mjs) ;;
  *) cho=app; nap=(--import tsx); tep=("$goc"/app/tests/review-batches*.test.tsx) ;;
esac
cd "$goc/$cho" || exit 2
ra=$(mktemp); trap 'rm -f "$ra"' EXIT; dau=$SECONDS
bash "$goc/db/db-thu.sh" oneinvest_suite_nb5 --chay-trong bash -c 'export DBV_PG_SERVER="${DATABASE_URL%/*}"; exec "$@"' _ \
  node ${nap[@]+"${nap[@]}"} --test --test-reporter=tap ${ten[@]+"${ten[@]}"} "${tep[@]}" 2>&1 | tee "$ra"
ma=${PIPESTATUS[0]}
echo "do.sh: $1 mất $((SECONDS - dau)) giây, mã thoát $ma"
[ "$ma" = 0 ] || exit 1
/usr/bin/grep -qE "^ *ok [0-9]+ - NB5-$1 " "$ra" || { echo "do.sh: không ca nào mang NB5-$1 chạy"; exit 3; }
