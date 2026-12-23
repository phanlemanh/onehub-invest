#!/usr/bin/env bash
# db.sh <DA77-AC-n> — chạy đúng các ca của một AC trong pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs trên cụm PostGIS dùng một lần
# (DB trống từ migration, không chạm DB :5433). Mã: DA77-AC-4 · 5 · 6 · 7. Sai đối số thoát 2; lọc không trúng ca nào thoát 1.
set -uo pipefail
MA="${1:-}"
[[ "$MA" =~ ^DA77-AC-[4567]$ ]] || { echo "cách dùng: db.sh DA77-AC-<4|5|6|7>" >&2; exit 2; }
cd "$(dirname "$0")/../../.." || exit 2
source _acceptance/chuan-hoa-thuoc-tinh-can/probes/khong-cloud.sh
RA="$(mktemp)"; trap 'rm -rf "$RA" "$NHA_TRONG"' EXIT
bash db/db-thu.sh "oneinvest_suite_da77_${MA##*-}" --chay-trong "${KHONG_CLOUD[@]}" node --test --test-concurrency=1 --test-reporter=spec \
  --test-name-pattern="^$MA " pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
/usr/bin/grep -Fq "✔ $MA " "$RA" || { echo "db.sh: không ca nào khớp $MA" >&2; exit 1; }
