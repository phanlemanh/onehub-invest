#!/bin/bash
# Chụp lược đồ public của cloud (chỉ đọc, --schema-only), không in khoá. Ra: $1
set -euo pipefail
OUT=$1
URL=$(sed -n 's/^POOLER_SESSION=//p' ~/.oneinvest/cloud.env | tr -d "\"'")
[ -n "$URL" ] || { echo "thiếu POOLER_SESSION"; exit 2; }
t0=$(date -u +%s)
docker exec -i -e PGURL="$URL" one-invest-db sh -c 'pg_dump --version >&2; pg_dump "$PGURL" --schema-only -n public' > "$OUT"
echo "xong $(($(date -u +%s)-t0))s, $(wc -c < "$OUT") byte, $(grep -c '^CREATE TABLE' "$OUT") bảng"
