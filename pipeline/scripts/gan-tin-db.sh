#!/usr/bin/env bash
# gan-tin-db.sh — hồ sơ gan-tin-len-cloud (VT1): E1, E8 trên bản chép DB dùng một lần, không chạm DB nguồn.
#   dem   E1: chép, áp 148, `do-gan-tin-cloud.mjs --chi-may-thu --doi-chieu` (chỉ đọc trên bản chép); xoá bản chép khi xong
#   kho   E8: chép, áp 148, `do-gan-tin-cloud.mjs --kho-doi-chieu` (lượt khô, không gọi cloud); xoá bản chép khi xong
# Nguồn chép: $VT1_NGUON (mặc định oneinvest — Mac mini; M5 dùng VT1_NGUON=oneinvest_may_thu, GS 02/12). Nguồn oneinvest đi qua
# db/db-thu.sh như cũ; nguồn khác chép bằng pg_dump cùng cờ với db-thu.sh. Khuôn CG11_NGUON (gia-tot-toa-db.sh).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
NGUON="${VT1_NGUON:-oneinvest}"
che_do="${1:?dùng: gan-tin-db.sh <dem|kho>}"
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)

chep() {
  local ten="$1"
  if [ "$NGUON" = oneinvest ]; then
    bash "$ROOT/db/db-thu.sh" "$ten"
    return
  fi
  [[ "$NGUON" =~ ^oneinvest_[a-z0-9_]+$ ]] || { echo "gan-tin-db: nguồn chép phải dạng oneinvest_<…>, có «$NGUON»" >&2; exit 2; }
  "${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$ten"
  "${DX[@]}" createdb -U oneinvest -h localhost "$ten"
  "${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
    --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights $NGUON \
    | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $ten" >/dev/null
  "${DX[@]}" psql -U oneinvest -h localhost -q -d "$ten" -c "ANALYZE" >/dev/null
  echo "gan-tin-db: chép $NGUON sang $ten xong"
}

case "$che_do" in
  dem) TEN=oneinvest_p2_vt1_dem; CO=(--chi-may-thu --doi-chieu) ;;
  kho) TEN=oneinvest_p2_vt1_kho; CO=(--kho-doi-chieu) ;;
  *) echo "gan-tin-db.sh: chế độ lạ «$che_do» (dem|kho)"; exit 2 ;;
esac
export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"
trap '"${DX[@]}" dropdb -U oneinvest -h localhost --force --if-exists "$TEN" >/dev/null 2>&1 || echo "gan-tin-db: chưa xoá được $TEN"' EXIT
chep "$TEN"
"${DX[@]}" psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 -d "$TEN" < "$ROOT/db/migrations/148_gan_tin_len_cloud.sql" >/dev/null
echo "gan-tin-db: áp 148 lên $TEN xong"
(cd "$ROOT/pipeline" && node scripts/do-gan-tin-cloud.mjs "${CO[@]}")
