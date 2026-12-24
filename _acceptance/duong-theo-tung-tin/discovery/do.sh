#!/usr/bin/env bash
# do.sh <do-transform.mjs|do-chang.mjs> — PL22, đo trước Cổng Phạm vi. CHỈ ở M5, trong cụm PostGIS dùng một lần chép từ oneinvest_may_thu
# (nguồn chỉ được đọc). Không gọi cloud, không đọc khoá, không nạp sync-cloud. Chỉ in số đếm, giây, tên cột.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL
VAI=$(sed -n 's/^VAI=//p' "$HOME/.config/onehub/hai-may.env" 2>/dev/null | tail -1 | tr -d "\"' ")
[ "$VAI" = may-phat-trien ] || { echo "chỉ chạy trên M5" >&2; exit 2; }
CON=$(docker exec one-invest-db df -BG --output=avail /var/lib/postgresql | tail -1 | tr -dc 0-9)
[ "${CON:-0}" -ge 60 ] || { echo "ổ DB còn ${CON:-?} GB, cần từ 60 GB" >&2; exit 2; }
echo "bắt đầu $(date -u +%FT%TZ), ổ DB còn ${CON} GB"
bash db/db-thu.sh oneinvest_suite_pl22 --chay-trong bash -c '
  set -o pipefail
  docker exec -e PGPASSWORD=oneinvest "$DB_THU_CONTAINER" psql -q -U oneinvest -h localhost -d postgres -c "CREATE DATABASE oneinvest_pl22_do TEMPLATE template0" || exit 2
  docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost --no-owner --no-acl --exclude-extension=pg_cron --exclude-schema=cron \
    --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights --exclude-table-data=nights oneinvest_may_thu \
    | docker exec -i -e PGPASSWORD=oneinvest "$DB_THU_CONTAINER" psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 -d oneinvest_pl22_do >/dev/null || exit 2
  echo "chép xong $(date -u +%FT%TZ)"
  export DATABASE_URL="${DATABASE_URL%/*}/oneinvest_pl22_do"
  for f in "$@"; do node "_acceptance/duong-theo-tung-tin/discovery/"$f || exit $?; done' _ "$@"
