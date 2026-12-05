#!/usr/bin/env bash
# gan-tin-db.sh — hồ sơ gan-tin-len-cloud (VT1): E1, E8 trên bản chép DB dùng một lần, không chạm DB nguồn.
#   dem   E1: chép, áp 148, `do-gan-tin-cloud.mjs --chi-may-thu --doi-chieu` (chỉ đọc trên bản chép); xoá bản chép khi xong
#   kho   E8: chép, áp 148, `do-gan-tin-cloud.mjs --kho-doi-chieu` (lượt khô, không gọi cloud); xoá bản chép khi xong
# Nguồn chép: xem chon_nguon dưới (VT1_NGUON → tệp vai máy → oneinvest). Nguồn oneinvest đi qua
# db/db-thu.sh như cũ; nguồn khác chép bằng pg_dump cùng cờ với db-thu.sh. Khuôn CG11_NGUON (gia-tot-toa-db.sh).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
che_do="${1:?dùng: gan-tin-db.sh <dem|kho|chon-nguon>}"
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)

# Chọn nguồn chép (GS 02/12, đề xuất M5.chấm-1 — tác tử chấm không nhận biến môi trường của phiên):
#   1. VT1_NGUON có thì dùng;
#   2. không thì đọc tệp vai máy (HAI_MAY_ENV, mặc định ~/.config/onehub/hai-may.env): VAI=may-phat-trien và DB oneinvest_may_thu
#      tồn tại → oneinvest_may_thu;
#   3. còn lại → oneinvest (Mac mini).
# VT1_CO_DB_THU (0|1) chỉ cho test thay phép dò DB.
co_db_may_thu() {
  if [ -n "${VT1_CO_DB_THU:-}" ]; then [ "$VT1_CO_DB_THU" = 1 ]; return; fi
  "${DX[@]}" psql -U oneinvest -h localhost -At -d postgres -c "SELECT 1 FROM pg_database WHERE datname = 'oneinvest_may_thu'" 2>/dev/null | grep -q 1
}
chon_nguon() {
  if [ -n "${VT1_NGUON:-}" ]; then echo "$VT1_NGUON env"; return; fi
  local tep="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" vai=""
  [ -f "$tep" ] && vai=$(sed -n 's/^VAI=//p' "$tep" | tail -1 | tr -d "\"' ")
  if [ "$vai" = may-phat-trien ] && co_db_may_thu; then echo "oneinvest_may_thu vai-may"; return; fi
  echo "oneinvest mac-dinh"
}
read -r NGUON NGUON_TU < <(chon_nguon)
echo "gan-tin-db: nguồn chép $NGUON (từ $NGUON_TU)"
[ "$che_do" = chon-nguon ] && exit 0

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
  *) echo "gan-tin-db.sh: chế độ lạ «$che_do» (dem|kho|chon-nguon)"; exit 2 ;;
esac
export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"
trap '"${DX[@]}" dropdb -U oneinvest -h localhost --force --if-exists "$TEN" >/dev/null 2>&1 || echo "gan-tin-db: chưa xoá được $TEN"' EXIT
chep "$TEN"
# NG1: nguồn đã có bảng tính sẵn (relkind 'r') thì không áp lại 148 (lỗi «is not a view»); áp migration bảng tính sẵn (chạy lại an
# toàn) rồi làm tươi để đối chiếu đọc bảng mới.
kind=$("${DX[@]}" psql -U oneinvest -h localhost -At -d "$TEN" -c "SELECT relkind FROM pg_class WHERE oid = to_regclass('public.offer_registry_link')")
if [ "$kind" != r ]; then
  "${DX[@]}" psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 -d "$TEN" < "$ROOT/db/migrations/148_gan_tin_len_cloud.sql" >/dev/null
  echo "gan-tin-db: áp 148 lên $TEN xong"
fi
MIG_NG1=$(ls "$ROOT"/db/migrations/[0-9]*_gan_tin_bang_tinh_san.sql)
"${DX[@]}" psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 -d "$TEN" < "$MIG_NG1" >/dev/null
"${DX[@]}" psql -U oneinvest -h localhost -q -At -v ON_ERROR_STOP=1 -d "$TEN" -c "SELECT * FROM lam_tuoi_offer_registry_link()" >/dev/null
echo "gan-tin-db: áp $(basename "$MIG_NG1") và làm tươi offer_registry_link trên $TEN xong"
(cd "$ROOT/pipeline" && node scripts/do-gan-tin-cloud.mjs "${CO[@]}")
if [ "$che_do" = dem ]; then
  # Chiều đỏ trong cùng lệnh (E1): view đột biến thả status='gan' ở phần toà phải ra lệch nêu «xung_dot lọt: offer_building».
  set +e
  pha=$(cd "$ROOT/pipeline" && node scripts/do-gan-tin-cloud.mjs --chi-may-thu --doi-chieu --thu-pha 2>&1)
  ma=$?
  set -e
  echo "$pha" | grep -E "LỆCH|xung_dot lọt" | head -5
  if [ "$ma" -ne 1 ] || ! echo "$pha" | grep -q "xung_dot lọt: offer_building"; then
    echo "gan-tin-db: chiều đỏ --thu-pha KHÔNG đỏ (mã $ma) — phép đếm không phân biệt được view hỏng" >&2
    exit 1
  fi
  echo "gan-tin-db: chiều đỏ --thu-pha đỏ đúng (mã 1, xung_dot lọt: offer_building)"
fi
