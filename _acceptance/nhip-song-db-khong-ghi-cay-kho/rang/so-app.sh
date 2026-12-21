#!/usr/bin/env bash
# E6 / AC-4 (HT68) — readRecords24h không mốc bằng getSourceFeedHealth().items24h của app, đếm trên Postgres thật; ca thứ hai là
# chiều đỏ cùng lược đồ. Lọc tên không khớp ca nào thì node --test vẫn thoát 0, nên đếm ca từ TAP. Cần DB lượt.
set -uo pipefail
goc="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
cd "$goc/app"
[[ -n "${DATABASE_URL:-}" ]] || { echo "LỆCH AC-4: thiếu DATABASE_URL — chạy qua db/db-thu.sh <tên> --chay" >&2; exit 2; }
tap="$(node --import tsx --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='^HT68-AC-4 (số từng|chiều đỏ)' tests/ops-facts-so-tong-hop.test.tsx 2>&1)"
rc=$?
ok="$(grep -E '^ +ok [0-9]+ - HT68-AC-4 ' <<<"$tap" | grep -cv '# SKIP')"
notok="$(grep -cE '^ *not ok [0-9]+ - ' <<<"$tap")"
grep -E '^ +(not )?ok [0-9]+ - HT68-AC-4 ' <<<"$tap"
echo "thoát $rc · $ok ca xanh · $notok đỏ"
if [[ "$rc" != 0 || "$ok" -ne 2 || "$notok" -ne 0 ]]; then
  tail -60 <<<"$tap"; echo "LỆCH AC-4: cần đúng 2 ca xanh, 0 đỏ" >&2; exit 1
fi
echo "ĐẠT AC-4 (so với app)"
