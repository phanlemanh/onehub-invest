#!/usr/bin/env bash
# app.sh DA80-AC-1 — trọn hai tệp test lớp đọc thuộc tính căn của app (ca DA80-AC-1 cùng các ca DA40, DA48, DA67, DA77, DA81 sẵn có) trên cụm PostGIS dùng một lần.
set -uo pipefail
[ "${1:-}" = DA80-AC-1 ] || { echo "cách dùng: app.sh DA80-AC-1" >&2; exit 2; }
cd "$(dirname "$0")/../../../app" || exit 2
source ../_acceptance/thuoc-tinh-can-theo-tung-ma/probes/khong-cloud.sh
RA="$(mktemp)"; trap 'rm -rf "$RA" "$NHA_TRONG"' EXIT
bash ../db/db-thu.sh oneinvest_suite_da80_app --chay-trong "${KHONG_CLOUD[@]}" bash -c 'export DBV_PG_SERVER="${DATABASE_URL%/*}"
  node --import tsx --test --test-concurrency=1 --test-reporter=spec tests/thuoc-tinh-can.test.tsx tests/thuoc-tinh-can-rut.test.tsx' 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
/usr/bin/grep -q '✔ DA80-AC-1 ' "$RA" || { echo "app.sh: ca DA80-AC-1 không chạy" >&2; exit 1; }
