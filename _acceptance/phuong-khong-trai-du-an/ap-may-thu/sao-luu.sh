#!/usr/bin/env bash
# sao-luu.sh — DV5 bước 1/5 trước khi áp 143 lên DB máy thu: pg_dump bảng sale_offer_records (dữ liệu, ~28 tin đổi cột) và
# lược đồ (thân resolve_offer_fields trước áp) ra NGOÀI cây kho. pg_dump chỉ lấy khoá đọc.
set -euo pipefail
DICH="${HOME}/onehub-backups/db"
case "$DICH" in "$(git rev-parse --show-toplevel 2>/dev/null || echo /khong-co)"*) echo "sao-luu: đích nằm trong cây kho — dừng" >&2; exit 2;; esac
mkdir -p "$DICH"
TS=$(date -u +%Y%m%dT%H%M%SZ)
for k in bang luoc-do; do
  TEP="$DICH/truoc-143-$k-$TS.dump"
  if [ $k = bang ]; then A=(-t sale_offer_records); else A=(--schema-only); fi
  docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest "${A[@]}" -Fc > "$TEP"
  [ -s "$TEP" ] || { echo "sao-luu: tệp rỗng $TEP" >&2; exit 1; }
  echo "sao-luu: $TEP ($(wc -c < "$TEP") byte)"
done
