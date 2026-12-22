#!/usr/bin/env bash
# app.sh DA77-AC-7 — trọn hai tệp test lớp đọc thuộc tính căn của app (ca DA77-AC-7 cùng các ca DA40, DA67 sẵn có) trên cụm PostGIS dùng một lần.
set -uo pipefail
[ "${1:-}" = DA77-AC-7 ] || { echo "cách dùng: app.sh DA77-AC-7" >&2; exit 2; }
cd "$(dirname "$0")/../../../app" || exit 2
source ../_acceptance/chuan-hoa-thuoc-tinh-can/probes/khong-cloud.sh
RA="$(mktemp)"; trap 'rm -rf "$RA" "$NHA_TRONG"' EXIT
bash ../db/db-thu.sh oneinvest_suite_da77_app --chay-trong "${KHONG_CLOUD[@]}" node --import tsx --test --test-concurrency=1 --test-reporter=spec \
  tests/thuoc-tinh-can.test.tsx tests/thuoc-tinh-can-rut.test.tsx 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
/usr/bin/grep -q '✔ DA77-AC-7 ' "$RA" || { echo "app.sh: ca DA77-AC-7 không chạy" >&2; exit 1; }
