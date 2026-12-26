#!/usr/bin/env bash
# app.sh DA84-AC-10 — E12: ca mới của lưới căn Danh bạ, kèm trọn hai tệp test lớp đọc thuộc tính căn sẵn có, trên cụm PostGIS dùng một lần.
set -uo pipefail
[ "${1:-}" = DA84-AC-10 ] || { echo "cách dùng: app.sh DA84-AC-10" >&2; exit 2; }
cd "$(dirname "$0")/../../../app" || exit 2
source ../_acceptance/bo-phong-ngu-giu-cho/probes/khong-cloud.sh
RA="$(mktemp)"; trap 'rm -rf "$RA" "$NHA_TRONG"' EXIT
bash ../db/db-thu.sh oneinvest_suite_da84_app --chay-trong "${KHONG_CLOUD[@]}" bash -c 'export DBV_PG_SERVER="${DATABASE_URL%/*}"
  node --import tsx --test --test-concurrency=1 --test-reporter=spec tests/thuoc-tinh-can-giu-cho.test.tsx tests/thuoc-tinh-can.test.tsx tests/thuoc-tinh-can-rut.test.tsx' 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
[ "$(/usr/bin/grep -c '✔ DA84-AC-10 ' "$RA")" -eq 2 ] || { echo "app.sh: hai ca DA84-AC-10 không chạy đủ" >&2; exit 1; }
