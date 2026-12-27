#!/usr/bin/env bash
# dem.sh — HT95: hai phép đếm chỉ đọc trên bản chép DB máy thu ở M5, không gọi cloud. Rào máy ở lệnh đầu: không phải M5 thì thoát 3 trước khi nối DB nào.
set -euo pipefail
cd "$(dirname "$0")/../../.."
node _acceptance/che-ten-nguon-trong-chu-bai/probes/dem-ban-chep.mjs
echo "--- chữ mà đường đẩy cloud đọc, trước bước che"
DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest_may_thu node scripts/do-ten-nguon-cloud.mjs --chi-may-thu 2>&1 | sed -E 's#postgres://[^ ]+#(DB)#g'
