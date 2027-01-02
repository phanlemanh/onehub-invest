#!/bin/bash
# VHZ6 E1, E2: hàm thật của trang Ops trên cấu hình chép, HOME và openclaw giả. Không DB, không gateway thật.
#   ops.sh khoa-san | tu-choi
set -uo pipefail
DAY="$(cd "$(dirname "$0")" && pwd)"
GOC="$(cd "$DAY/../../.." && pwd)"
[ -e "$GOC/app/node_modules/tsx" ] || { echo "không đọc được ở đây: thiếu app/node_modules"; exit 3; }
cd "$GOC/app" && exec node --import tsx "$DAY/ops-khoa.test.ts" "${1:-}"
