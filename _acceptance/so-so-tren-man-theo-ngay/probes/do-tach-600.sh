#!/usr/bin/env bash
# do-tach-600.sh — đo tách thời gian câu 600 theo mốc mã trên bản chép mới; bản chép xoá khi lệnh dừng. DB nguồn chỉ bị đọc.
#   do-tach-600.sh              chép rồi đo
#   do-tach-600.sh chon-nguon   chỉ in nguồn sẽ chép
# Kết quả ở .acceptance-runs/so-so-tren-man-theo-ngay/do-tach-600.md và do-tach-600-ke-hoach.txt.
# Nguồn chép, cùng luật pipeline/scripts/gan-tin-db.sh: SM1_NGUON → tệp vai máy (HAI_MAY_ENV, mặc định ~/.config/onehub/hai-may.env)
# VAI=may-phat-trien và có DB oneinvest_may_thu thì oneinvest_may_thu → còn lại oneinvest. Máy phát triển mà thiếu oneinvest_may_thu thì
# dừng: DB oneinvest của máy ấy không phải bản chép máy thu. SM1_CO_DB_THU (0|1) chỉ để thử phép chọn mà không chạm DB.
set -euo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$GOC"
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
TEN=oneinvest_suite_sm1_tach
BANG=(stg_zalo_posts sale_offers sale_offer_records offer_project offer_building offer_unit offer_price_rank property_offers
  stg_chotot_ads stg_abnb_listings listings areas enrichment_proposals dq_check_results data_flow_snapshot)

co_db_may_thu() {
  if [ -n "${SM1_CO_DB_THU:-}" ]; then [ "$SM1_CO_DB_THU" = 1 ]; return; fi
  "${DX[@]}" psql -U oneinvest -h localhost -At -d postgres -c "SELECT 1 FROM pg_database WHERE datname = 'oneinvest_may_thu'" 2>/dev/null | grep -q 1
}
chon_nguon() {
  if [ -n "${SM1_NGUON:-}" ]; then echo "$SM1_NGUON env"; return; fi
  local tep="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" vai=""
  [ -f "$tep" ] && vai=$(sed -n 's/^VAI=//p' "$tep" | tail -1 | tr -d "\"' ")
  if [ "$vai" = may-phat-trien ]; then
    if co_db_may_thu; then echo "oneinvest_may_thu vai-may"; else echo "THIEU vai-may"; fi
    return
  fi
  echo "oneinvest mac-dinh"
}
read -r NGUON NGUON_TU < <(chon_nguon)
[ "$NGUON" != THIEU ] || { echo "do-tach-600: máy phát triển không có DB oneinvest_may_thu, dừng" >&2; exit 2; }
[[ "$NGUON" =~ ^oneinvest(_[a-z0-9_]+)?$ ]] || { echo "do-tach-600: nguồn chép phải dạng oneinvest hay oneinvest_<…>, có «$NGUON»" >&2; exit 2; }
[ "$NGUON" != "$TEN" ] || { echo "do-tach-600: nguồn chép trùng tên bản chép" >&2; exit 2; }
echo "do-tach-600: nguồn chép $NGUON (từ $NGUON_TU)"
[ "${1:-}" = chon-nguon ] && exit 0

DS=$(printf "'%s'," "${BANG[@]}")
THIEU=$("${DX[@]}" psql -U oneinvest -h localhost -At -v ON_ERROR_STOP=1 -d "$NGUON" \
  -c "SELECT string_agg(t, ', ') FROM unnest(ARRAY[${DS%,}]) t WHERE to_regclass('public.' || t) IS NULL")
[ -z "$THIEU" ] || { echo "do-tach-600: nguồn $NGUON thiếu bảng: $THIEU — dừng" >&2; exit 3; }

trap '"${DX[@]}" dropdb -U oneinvest -h localhost --force --if-exists "$TEN" >/dev/null 2>&1 || echo "do-tach-600: chưa xoá được $TEN"' EXIT
"${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$TEN"
"${DX[@]}" createdb -U oneinvest -h localhost "$TEN"
"${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
  --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights $NGUON \
  | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $TEN" >/dev/null
"${DX[@]}" psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 -d "$TEN" -c 'ANALYZE'
echo "do-tach-600: chép $NGUON sang $TEN xong"
DO_TACH_NGUON="$NGUON" DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN" node _acceptance/so-so-tren-man-theo-ngay/probes/do-tach-600.mjs
