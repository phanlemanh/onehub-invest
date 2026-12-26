#!/usr/bin/env bash
# may-thu.sh [sau-gop] — HT98 E1, E2, E4, E5 (không đối số) và E11 (sau-gop). CHỈ ở M5, trong cụm PostGIS dùng một lần chép từ oneinvest_may_thu
# (nguồn chỉ được đọc). Không gọi cloud, không đọc khoá, không nạp sync-cloud. Chỉ in số đếm, giây, tên cột.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL
VAI=$(sed -n 's/^VAI=//p' "$HOME/.config/onehub/hai-may.env" 2>/dev/null | tail -1 | tr -d "\"' ")
[ "$VAI" = may-phat-trien ] || { echo "chỉ chạy trên M5" >&2; exit 2; }
CON=$(docker exec one-invest-db df -BG --output=avail /var/lib/postgresql | tail -1 | tr -dc 0-9)
[ "${CON:-0}" -ge 60 ] || { echo "ổ DB còn ${CON:-?} GB, cần từ 60 GB" >&2; exit 2; }
echo "bắt đầu $(date -u +%FT%TZ), ổ DB còn ${CON} GB"
bash db/db-thu.sh oneinvest_suite_ht98 --chay-trong bash -c '
  set -o pipefail
  docker exec -e PGPASSWORD=oneinvest "$DB_THU_CONTAINER" psql -q -U oneinvest -h localhost -d postgres -c "CREATE DATABASE oneinvest_ht98_mt TEMPLATE template0" || exit 2
  docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost --no-owner --no-acl --exclude-extension=pg_cron --exclude-schema=cron \
    --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights --exclude-table-data=nights oneinvest_may_thu \
    | docker exec -i -e PGPASSWORD=oneinvest "$DB_THU_CONTAINER" psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 -d oneinvest_ht98_mt >/dev/null || exit 2
  echo "chép xong $(date -u +%FT%TZ)"
  export DATABASE_URL="${DATABASE_URL%/*}/oneinvest_ht98_mt"
  node "_acceptance/do-xa-cu-nhanh/probes/may-thu.mjs" "$@"' _ "$@"
