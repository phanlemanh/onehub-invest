#!/usr/bin/env bash
# m5-cham-e89.sh — chạy lại riêng E9 và E8 trên M5 (khe giám sát cấp); đầu ra vào evidence/.
set -uo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
EV="$GOC/_acceptance/pipeline-that-chia-phan/evidence"; mkdir -p "$EV"; cd "$GOC"
bash "$GOC/_acceptance/pipeline-that-chia-phan/rang/chay.sh" E9 > "$EV/e9.txt" 2>&1; m9=$?
bash "$GOC/_acceptance/pipeline-that-chia-phan/rang/chay.sh" E8 > "$EV/e8.txt" 2>&1; m8=$?
echo "m5-cham-e89: E9 mã $m9 · E8 mã $m8"; tail -12 "$EV/e9.txt"; /usr/bin/grep -E "ĐỎ|xanh|ℹ (pass|fail)" "$EV/e8.txt" | tail -6
[ "$m9" = 0 ] && [ "$m8" = 0 ]
