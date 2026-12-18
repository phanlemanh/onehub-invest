#!/usr/bin/env bash
# sao-luu.sh — DA14b bước 1/5 trước khi áp 146 lên DB máy thu: pg_dump lược đồ (định dạng custom) ra NGOÀI cây kho.
# 146 chỉ đổi thân một hàm và độ biến động của hai hàm, không chạm dòng dữ liệu → bản lược đồ đủ để dựng lại đúng trạng thái
# trước áp (pg_restore -s). pg_dump chỉ lấy khoá đọc. Biến thay cho thước (E9): SAO_LUU_CONTAINER, SAO_LUU_DB, SAO_LUU_DICH.
set -euo pipefail
DICH="${SAO_LUU_DICH:-${HOME}/onehub-backups/db}"
CT="${SAO_LUU_CONTAINER:-one-invest-db}"
DB="${SAO_LUU_DB:-oneinvest}"
case "$DICH" in "$(git rev-parse --show-toplevel 2>/dev/null || echo /khong-co)"*) echo "sao-luu: đích nằm trong cây kho — dừng" >&2; exit 2;; esac
mkdir -p "$DICH"
TEP="$DICH/truoc-146-$(date -u +%Y%m%dT%H%M%SZ).dump"
docker exec -e PGPASSWORD=oneinvest "$CT" pg_dump -U oneinvest -h localhost -d "$DB" --schema-only -Fc > "$TEP"
[ -s "$TEP" ] || { echo "sao-luu: tệp rỗng $TEP" >&2; exit 1; }
echo "sao-luu: $TEP ($(wc -c < "$TEP") byte)"
