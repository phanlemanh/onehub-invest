#!/usr/bin/env bash
# e1-npm-test.sh — HT61 ci-chay-test-data-api E1 (AC-1): `npm test` của data-api trên cụm PostGIS dùng một lần, DB trống dựng từ
# migration của nhánh, CI=true và bỏ đúng ca của scripts/ci-bo-qua.json như job CI (lối b, lời Mạnh 08/12 «Chạy trên lược đồ mẫu») — không chạm :5433; thêm lưu
# nhật ký theo sha ở .acceptance-runs/ci-chay-test-data-api/e1-<sha>.log để E6 lấy số ca thật làm số đòi (lời Mạnh 06/12, lối a:
# E6 thôi chốt cứng số ca). Mã thoát là mã của npm test (pipefail).
set -o pipefail
ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
cd "$ROOT" || exit 2
SHA=$(git rev-parse HEAD)
D=.acceptance-runs/ci-chay-test-data-api
mkdir -p "$D"
bash db/db-thu.sh oneinvest_suite_dapi_ht61 --chay-trong sh -c 'cd data-api && NODE_OPTIONS="$(node ../scripts/lib/ci-can-du-lieu.mjs data-api)" npm test' 2>&1 | tee "$D/e1-$SHA.log"
