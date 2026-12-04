#!/usr/bin/env bash
# do-duoi-600 E8 — chiều đỏ của DD-AC-1: bản sao refresh-data-flow.mjs bị đổi chữ dòng DO tổng thì ca DD-AC-1 phải đỏ với
# thông điệp ghim «thiếu dòng DO 600»; rồi cùng ca trên bản thật phải xanh. Chạy trên cụm dùng một lần (db-thu --chay-trong).
# Thoát 0 chỉ khi cả hai chiều đúng.
set -euo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
if [ "${DO600_PHA_TRONG:-}" != "1" ]; then
  exec env DO600_PHA_TRONG=1 bash "$GOC/db/db-thu.sh" oneinvest_suite_do600p --chay-trong bash "$GOC/_acceptance/do-duoi-600/probes/pha-thu.sh"
fi
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
mkdir -p "$T/pipeline"
ln -s "$GOC/pipeline/lib" "$T/pipeline/lib"
ln -s "$GOC/pipeline/node_modules" "$T/pipeline/node_modules"
sed 's/DO 600 nhanh_bai/DO 600 da-xoa/' "$GOC/pipeline/refresh-data-flow.mjs" > "$T/pipeline/refresh-data-flow.mjs"
if cmp -s "$GOC/pipeline/refresh-data-flow.mjs" "$T/pipeline/refresh-data-flow.mjs"; then
  echo "pha-thu: không tìm thấy lệnh in dòng DO 600 để phá"; exit 1
fi
cd "$GOC/pipeline"
set +e
DO_600_SCRIPT="$T/pipeline/refresh-data-flow.mjs" node --test --test-name-pattern '^DD-AC-1:' scripts/do-duoi-600.test.mjs > "$T/pha.log" 2>&1
ma_pha=$?
node --test --test-name-pattern '^DD-AC-1:' scripts/do-duoi-600.test.mjs > "$T/that.log" 2>&1
ma_that=$?
set -e
echo "pha-thu: bản phá mã $ma_pha · bản thật mã $ma_that"
if [ "$ma_pha" -eq 0 ] || ! grep -q 'thiếu dòng DO 600' "$T/pha.log"; then
  echo "pha-thu: ĐỎ — bản phá không làm DD-AC-1 đỏ với «thiếu dòng DO 600»"; cat "$T/pha.log"; exit 1
fi
if [ "$ma_that" -ne 0 ] || ! grep -qE '^# pass 1$' "$T/that.log"; then
  echo "pha-thu: ĐỎ — bản thật không xanh"; cat "$T/that.log"; exit 1
fi
echo "pha-thu: đạt — bản phá đỏ «thiếu dòng DO 600», bản thật xanh"
