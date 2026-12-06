#!/usr/bin/env bash
# E6 (AC-6): đo trên DB thử chép từ DB máy thu (db/db-thu.sh), không ghi DB `oneinvest`. Áp 121 nếu bản chép chưa có, chấm bằng
# xep-hang-gia, rồi probes/do-may-thu.mts đi hết danh sách bán không lọc và đếm căn có số dòng ≠ min(số tab, 20) ở bản trước hàng và
# bản sau hàng. Đối chứng: --truoc-hang dùng bản trước hàng làm bản «sau», phải thoát khác 0 khi có căn suy ra. Xoá DB thử khi xong.
set -euo pipefail
# Nguồn chép (GS 01/12 sau vòng 2, khuôn gan-tin-db.sh @f81be0b62 — tác tử chấm Workflow trên M5 không nhận biến của phiên):
#   1. CG22_NGUON có thì dùng;
#   2. không thì đọc tệp vai máy (HAI_MAY_ENV, mặc định ~/.config/onehub/hai-may.env): VAI=may-phat-trien và DB oneinvest_may_thu
#      tồn tại → oneinvest_may_thu;
#   3. còn lại → oneinvest (Mac mini).
# CG22_CO_DB_THU (0|1) chỉ cho test thay phép dò DB. `--chon-nguon`: in nguồn rồi thoát (test thuần do-may-thu-nguon.test.mjs).
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
co_db_may_thu() {
  if [ -n "${CG22_CO_DB_THU:-}" ]; then [ "$CG22_CO_DB_THU" = 1 ]; return; fi
  "${DX[@]}" psql -U oneinvest -h localhost -At -d postgres -c "SELECT 1 FROM pg_database WHERE datname = 'oneinvest_may_thu'" 2>/dev/null | grep -q 1
}
chon_nguon() {
  if [ -n "${CG22_NGUON:-}" ]; then echo "$CG22_NGUON env"; return; fi
  local tep="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" vai=""
  [ -f "$tep" ] && vai=$(sed -n 's/^VAI=//p' "$tep" | tail -1 | tr -d "\"' ")
  if [ "$vai" = may-phat-trien ] && co_db_may_thu; then echo "oneinvest_may_thu vai-may"; return; fi
  echo "oneinvest mac-dinh"
}
read -r NGUON NGUON_TU < <(chon_nguon)
echo "do-may-thu: nguồn chép $NGUON (từ $NGUON_TU)"
[ "${1:-}" = --chon-nguon ] && exit 0
goc="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
TEN=oneinvest_cg22_do_$$
export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"
trap 'bash "$goc/db/db-thu.sh" "$TEN" --xoa >/dev/null 2>&1 || echo "do-may-thu: chưa xoá được $TEN"' EXIT
if [ "$NGUON" = oneinvest ]; then
  bash "$goc/db/db-thu.sh" "$TEN"
else
  # Nguồn khác (M5: bản chép oneinvest_may_thu, GS 01/12): chép bằng pg_dump như db-thu.sh — db-thu.sh chỉ chép từ oneinvest.
  [[ "$NGUON" =~ ^oneinvest_[a-z0-9_]+$ ]] || { echo "do-may-thu: nguồn chép phải dạng oneinvest_<…>, có «$NGUON»" >&2; exit 2; }
  "${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$TEN"
  "${DX[@]}" createdb -U oneinvest -h localhost "$TEN"
  "${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
    --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights $NGUON \
    | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $TEN" >/dev/null
  "${DX[@]}" psql -U oneinvest -h localhost -q -d "$TEN" -c "ANALYZE" >/dev/null
  echo "do-may-thu: chép $NGUON sang $TEN xong"
fi
cd "$goc/app"
node --import tsx "$goc/_acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/do-may-thu.mts" "$@"
