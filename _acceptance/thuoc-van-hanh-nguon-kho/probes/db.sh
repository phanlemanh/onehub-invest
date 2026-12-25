#!/usr/bin/env bash
# db.sh <NK2-AC-n> — chạy đúng các ca của một AC trong pipeline/tests/nguon-kho.itest.mjs trên cụm PostGIS dùng một lần (DB trống từ
# migration, không chạm DB :5433). Mã: NK2-AC-1…6. Mã thoát là mã của test; sai đối
# số thoát 2; lọc không trúng ca nào thoát 1 (không xanh oan).
set -uo pipefail
MA="${1:-}"
[[ "$MA" =~ ^NK2-AC-(1|2|3|4|5|6)$ ]] || { echo "cách dùng: db.sh NK2-AC-<1..6>" >&2; exit 2; }
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
RA="$(mktemp)"
trap 'rm -f "$RA"' EXIT
cd "$GOC" || exit 2
bash db/db-thu.sh oneinvest_suite_nk2_db --chay-trong node --test --test-concurrency=1 --test-reporter=spec \
  --test-name-pattern="^$MA " pipeline/tests/nguon-kho.itest.mjs 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
/usr/bin/grep -Eq 'pass [1-9]' "$RA" || { echo "db.sh: không ca nào khớp $MA" >&2; exit 1; }
