#!/usr/bin/env bash
# app.sh <DA14-AC-n> — chạy đúng các ca của một AC trong app/tests/muc-gan.test.tsx trên cụm PostGIS dùng một lần. Mã: DA14-AC-6 · DA14-AC-7.
set -uo pipefail
MA="${1:-}"
[[ "$MA" =~ ^DA14-AC-[67]$ ]] || { echo "cách dùng: app.sh DA14-AC-<6|7>" >&2; exit 2; }
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
RA="$(mktemp)"
trap 'rm -f "$RA"' EXIT
cd "$GOC/app" || exit 2
bash ../db/db-thu.sh oneinvest_suite_dg14_app --chay-trong node --import tsx --test --test-concurrency=1 --test-reporter=spec \
  --test-name-pattern="^$MA " tests/muc-gan.test.tsx 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
/usr/bin/grep -Eq 'pass [1-9]' "$RA" || { echo "app.sh: không ca nào khớp $MA" >&2; exit 1; }
