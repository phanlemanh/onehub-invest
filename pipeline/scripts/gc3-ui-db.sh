#!/usr/bin/env bash
# gc3-ui-db.sh — GC3 E6: bản chép dùng một lần để chụp giao diện. CHỈ chạy trên M5 (VAI=may-phat-trien); không ghi DB nền.
#   dung  chép oneinvest_may_thu sang oneinvest_suite_gc3ui_e6, áp 154 và 158, ghi dải, in mã tin để mở trang.
#   don   xoá đúng bản chép ấy. Chạy sau khi đã tắt dev server.
# Tên không kết thúc bằng _<số>: db-thu.sh xoá mọi oneinvest_suite_*_<số> có số không phải tiến trình đang sống.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TEN=oneinvest_suite_gc3ui_e6
NGUON=oneinvest_may_thu
che_do="${1:-}"
case "$che_do" in dung|don) ;; *) echo "dùng: gc3-ui-db.sh <dung|don>"; exit 2 ;; esac
tep="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}"
vai=""
[ -f "$tep" ] && vai=$(sed -n 's/^VAI=//p' "$tep" | tail -1 | tr -d "\"' ")
[ "$vai" = may-phat-trien ] || { echo "gc3-ui-db: chỉ chạy trên M5 (VAI=may-phat-trien), máy này là «${vai:-không rõ}»"; exit 3; }
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
xoa() { "${DX[@]}" dropdb -U oneinvest -h localhost --force --if-exists "$TEN"; }
if [ "$che_do" = don ]; then
  xoa
  con=$("${DX[@]}" psql -U oneinvest -h localhost -At -d postgres -c "SELECT count(*) FROM pg_database WHERE datname = '$TEN'")
  [ "$con" = 0 ] || { echo "gc3-ui-db: chưa xoá được $TEN"; exit 1; }
  echo "gc3-ui-db: đã xoá $TEN"
  exit 0
fi
[ "$("${DX[@]}" psql -U oneinvest -h localhost -At -d postgres -c "SELECT 1 FROM pg_database WHERE datname = '$NGUON'")" = 1 ] \
  || { echo "gc3-ui-db: không có DB nguồn $NGUON"; exit 4; }
con_gb=$("${DX[@]}" df -BG --output=avail /var/lib/postgresql | tail -1 | tr -dc '0-9')
if [ -n "$con_gb" ] && [ "$con_gb" -lt 10 ]; then echo "gc3-ui-db: đĩa còn $con_gb GB, dưới 10 GB — không chép"; exit 4; fi
# Hỏng giữa chừng thì không để lại bản chép dở.
trap 'r=$?; [ "$r" = 0 ] || xoa >/dev/null 2>&1 || true; exit "$r"' EXIT
xoa
"${DX[@]}" createdb -U oneinvest -h localhost "$TEN"
"${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
  --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights $NGUON | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $TEN" >/dev/null
"${DX[@]}" psql -U oneinvest -h localhost -q -d "$TEN" -c "ANALYZE" >/dev/null
ap() { "${DX[@]}" psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 -d "$TEN" < "$ROOT/db/migrations/$1" >/dev/null; }
ap 154_dien_tich_suy_ra_dai.sql
(cd "$ROOT/pipeline" && DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN" node scripts/dien-tich-suy-ra.mjs --write)
ap 158_offer_area_band.sql
# Chỉ in mã tin, loại, khu: không tên, số, chữ bài.
so=$("${DX[@]}" psql -U oneinvest -h localhost -At -d "$TEN" -c "SELECT count(*) FROM offer_area_band")
[ "$so" -gt 0 ] || { echo "gc3-ui-db: bản chép không có tin dải nào"; exit 1; }
echo "gc3-ui-db: $TEN dựng xong, $so tin dải. Mã để mở trang (loại|khu cha|mã tin|mức):"
"${DX[@]}" psql -U oneinvest -h localhost -At -d "$TEN" -c "
  SELECT DISTINCT ON (o.kind) o.kind, CASE WHEN a.region_type = 'market' THEN a.id ELSE a.parent_id END, o.offer_id, b.muc
    FROM offer_area_band b JOIN sale_offers o USING (offer_id) JOIN areas a ON a.id = o.area_id
   WHERE o.kind IN ('sale', 'rent_lt') AND o.price_vnd > 0 ORDER BY o.kind, o.last_seen DESC, o.offer_id"
