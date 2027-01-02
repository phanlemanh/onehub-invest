#!/usr/bin/env bash
# ap.sh — LC3 E10 (AC-10): tờ áp đủ năm mục, tám số chạy thử trùng kết quả E1 (.acceptance-runs/<hồ sơ>/that.json). Không DB. Chạy sau that.sh.
#   bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/ap.sh      thoát 0 đạt · 1 thiếu hay lệch, gọi tên mục · 2 chưa có kết quả E1
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
exec node _acceptance/kiem-luat-cau-truc-hang-dem/probes/ap.mjs
