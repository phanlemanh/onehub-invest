#!/usr/bin/env bash
# m5-cham.sh — chạy trên M5 trong khe giám sát cấp: E9 (container thật), E8 (đủ năm bộ test canh), rồi lượt đo thật AC-6.
# Đầu ra mỗi bước vào evidence/ để may-phu.mjs đưa về.
set -uo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
EV="$GOC/_acceptance/pipeline-that-chia-phan/evidence"
mkdir -p "$EV"
cd "$GOC"
bash "$GOC/_acceptance/pipeline-that-chia-phan/rang/chay.sh" E9 > "$EV/e9.txt" 2>&1; m9=$?
bash "$GOC/_acceptance/pipeline-that-chia-phan/rang/chay.sh" E8 > "$EV/e8.txt" 2>&1; m8=$?
bash "$GOC/_acceptance/pipeline-that-chia-phan/rang/m5-luot.sh" "$EV/m5-ba-tho.txt"; m6=$?
echo "m5-cham: E9 mã $m9 · E8 mã $m8 · lượt đo mã $m6"
[ "$m9" = 0 ] && [ "$m8" = 0 ] && [ "$m6" = 0 ]
