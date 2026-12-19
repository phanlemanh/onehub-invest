#!/usr/bin/env bash
# db.sh <DA14B-AC-n> — chạy đúng các ca của một AC trong pipeline/tests/bac-b1-khu-cap-phuong.itest.mjs trên cụm PostGIS dùng một lần
# (DB dựng từ migration của cây đang chấm, đã có 146; không chạm DB :5433). Mã: DA14B-AC-1 · 2 · 3 · 4 · 5 · 8.
set -uo pipefail
MA="${1:-}"
[[ "$MA" =~ ^DA14B-AC-[123458]$ ]] || { echo "cách dùng: db.sh DA14B-AC-<1|2|3|4|5|8>" >&2; exit 2; }
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
RA="$(mktemp)"
trap 'rm -f "$RA"' EXIT
cd "$GOC" || exit 2
bash db/db-thu.sh oneinvest_suite_b1_db --chay-trong node --test --test-concurrency=1 --test-reporter=spec \
  --test-name-pattern="^$MA " pipeline/tests/bac-b1-khu-cap-phuong.itest.mjs 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
/usr/bin/grep -Eq 'pass [1-9]' "$RA" || { echo "db.sh: không ca nào khớp $MA" >&2; exit 1; }
