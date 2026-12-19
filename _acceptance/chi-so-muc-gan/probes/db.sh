#!/usr/bin/env bash
# db.sh <DA14-AC-n> — chạy đúng các ca của một AC trong pipeline/tests/muc-gan.itest.mjs trên cụm PostGIS dùng một lần (DB trống từ
# migration, không chạm DB :5433). Mã: DA14-AC-1 · DA14-AC-2 · DA14-AC-5 · DA14-AC-5-CLOUD · DA14-AC-7. Mã thoát là mã của test; sai đối
# số thoát 2; lọc không trúng ca nào thoát 1 (không xanh oan).
set -uo pipefail
MA="${1:-}"
[[ "$MA" =~ ^DA14-AC-(1|2|5|5-CLOUD|7)$ ]] || { echo "cách dùng: db.sh DA14-AC-<1|2|5|5-CLOUD|7>" >&2; exit 2; }
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
RA="$(mktemp)"
trap 'rm -f "$RA"' EXIT
cd "$GOC" || exit 2
bash db/db-thu.sh oneinvest_suite_dg14_db --chay-trong node --test --test-concurrency=1 --test-reporter=spec \
  --test-name-pattern="^$MA " pipeline/tests/muc-gan.itest.mjs 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
/usr/bin/grep -Eq 'pass [1-9]' "$RA" || { echo "db.sh: không ca nào khớp $MA" >&2; exit 1; }
