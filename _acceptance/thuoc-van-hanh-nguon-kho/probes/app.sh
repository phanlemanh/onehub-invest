#!/usr/bin/env bash
# app.sh <NK2-AC-n> — chạy đúng các ca của một AC trong app/tests/nguon-kho.test.tsx trên cụm PostGIS dùng một lần. Mã: NK2-AC-7 · NK2-AC-8.
set -uo pipefail
MA="${1:-}"
[[ "$MA" =~ ^NK2-AC-[78]$ ]] || { echo "cách dùng: app.sh NK2-AC-<7|8>" >&2; exit 2; }
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
RA="$(mktemp)"
trap 'rm -f "$RA"' EXIT
cd "$GOC/app" || exit 2
bash ../db/db-thu.sh oneinvest_suite_nk2_app --chay-trong node --import tsx --test --test-concurrency=1 --test-reporter=spec \
  --test-name-pattern="^$MA " tests/nguon-kho.test.tsx 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
/usr/bin/grep -Eq 'pass [1-9]' "$RA" || { echo "app.sh: không ca nào khớp $MA" >&2; exit 1; }
