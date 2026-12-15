#!/bin/bash
# PB39 E4 — thước của AC-1/AC-2 phải đỏ trên bản tools/sync-public.sh của PB36 (eb330d4cc) và xanh trên bản đang có.
# Chỉ chạy kho git giả trong thư mục tạm (xem scripts/sync-public-nguon-main.test.mjs); không mạng, không DB.
set -euo pipefail
GOC="$(git rev-parse --show-toplevel)"
cd "$GOC"
BAN_CU="eb330d4cc5f3227129d3a0e4b14d211866ccafe6"
TAM="$(mktemp -d)"
git show "$BAN_CU:tools/sync-public.sh" > "$TAM/sync-public.sh"
set +e
SYNC_PUBLIC_SH="$TAM/sync-public.sh" node --test --test-concurrency=1 scripts/sync-public-nguon-main.test.mjs > "$TAM/cu.log" 2>&1
MA_CU=$?
node --test --test-concurrency=1 scripts/sync-public-nguon-main.test.mjs > "$TAM/moi.log" 2>&1
MA_MOI=$?
set -e
echo "bản PB36: $MA_CU · bản sửa: $MA_MOI"
if [ "$MA_CU" = 0 ] || ! grep -q "PB39 cây data-api khác main" "$TAM/cu.log" || grep -q "PB39 ra mạng" "$TAM/cu.log"; then
  echo "PB39 bản PB36 không đỏ (nhật ký: $TAM/cu.log)"; exit 1
fi
if [ "$MA_MOI" != 0 ]; then
  echo "PB39 bản sửa không xanh (nhật ký: $TAM/moi.log)"; exit 1
fi
