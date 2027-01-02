#!/usr/bin/env bash
# that.sh — LC3 E1 (AC-1): tám số của lệnh đo so với câu đếm độc lập dem/dem-so.sql, trên bản chép DB máy thu ở M5. Chỉ đọc. Máy thu thì thoát 2.
#   bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/that.sh LC3-AC-1
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
[ "${1:-}" = LC3-AC-1 ] || { echo "that.sh: cần LC3-AC-1"; exit 2; }
exec node _acceptance/kiem-luat-cau-truc-hang-dem/probes/that.mjs
