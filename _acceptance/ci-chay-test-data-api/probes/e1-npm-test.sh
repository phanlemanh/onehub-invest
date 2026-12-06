#!/usr/bin/env bash
# e1-npm-test.sh — HT61 ci-chay-test-data-api E1 (AC-1): `npm test` của data-api trên DB thử chép DB máy thu, như trước; thêm lưu
# nhật ký theo sha ở .acceptance-runs/ci-chay-test-data-api/e1-<sha>.log để E6 lấy số ca thật làm số đòi (lời Mạnh 06/12, lối a:
# E6 thôi chốt cứng số ca). Mã thoát là mã của npm test (pipefail).
set -o pipefail
ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
cd "$ROOT" || exit 2
SHA=$(git rev-parse HEAD)
D=.acceptance-runs/ci-chay-test-data-api
mkdir -p "$D"
bash db/db-thu.sh oneinvest_suite_dapi_ht61 --chay sh -c 'cd data-api && npm test' 2>&1 | tee "$D/e1-$SHA.log"
