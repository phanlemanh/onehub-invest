#!/usr/bin/env bash
# Dấu vân tay DB cho đường lùi DA43: băm lược đồ public + số dòng và băm nội dung các bảng mà lượt áp chạm (khuôn dau-van-tay.sh của
# DA42, thêm project_links và danh_ba_moc của 144). Chỉ đọc (phiên read-only). In số và băm, không in dòng dữ liệu.
#   bash dau-van-tay.sh [tên DB, mặc định oneinvest] > <tệp>
set -euo pipefail
DB=${1:-oneinvest}
D(){ docker exec -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db "$@"; }
Q(){ D psql -U oneinvest -h localhost -d "$DB" -Atc "$1"; }
echo "luoc_do $(D pg_dump -U oneinvest -h localhost -d "$DB" --schema-only --schema=public | grep -v '^--' | grep -v '^$' | grep -vE '^\\(un)?restrict ' | md5)"
for t in buildings stacks units registry_aliases review_queue field_assertions asset_nodes project_links danh_ba_moc; do
  if [ "$(Q "SELECT to_regclass('public.$t') IS NOT NULL")" = t ]; then
    echo "$t $(Q "SELECT count(*) || ' ' || coalesce(md5(string_agg(x::text, '|' ORDER BY x::text)), '-') FROM $t x")"
  else echo "$t vang"; fi
done
