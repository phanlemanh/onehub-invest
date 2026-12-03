#!/usr/bin/env bash
# do-tach-600.sh — đo tách thời gian câu 600 theo mốc mã trên bản chép mới của DB máy này; bản chép xoá khi lệnh dừng.
# Kết quả ở .acceptance-runs/so-so-tren-man-theo-ngay/do-tach-600.md và do-tach-600-ke-hoach.txt. Không sửa DB chung.
set -euo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$GOC"
TEN=oneinvest_suite_sm1_tach
trap 'bash db/db-thu.sh "$TEN" --xoa >/dev/null 2>&1 || true' EXIT
bash db/db-thu.sh "$TEN"
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 -d "$TEN" -c 'ANALYZE'
DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN" node _acceptance/so-so-tren-man-theo-ngay/probes/do-tach-600.mjs
