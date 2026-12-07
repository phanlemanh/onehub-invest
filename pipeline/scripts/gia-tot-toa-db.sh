#!/usr/bin/env bash
# gia-tot-toa-db.sh — hồ sơ gia-tot-cap-toa (CG11): phép đo trên DB thử chép từ DB máy thu, không chạm DB nguồn.
#   do        AC-9: dựng DB thử riêng oneinvest_p1_cg11_do, áp 147, chấm hai lần, đếm độc lập, ô 2 MS3 qua chính câu 600
#             (gia-tot-toa-do.mjs) rồi hai đối chứng (mọi tin một toà, mỗi tin một phiếu) phải đỏ; xoá DB thử khi xong
#   ghi-thu   E10: DB thử oneinvest_p1_cg11 (giữ lại) áp 147 + chấm có COMMIT, cho bản chạy /ops/deals trỏ vào để chụp
#   chon-nguon  chỉ in dòng nguồn chép rồi thoát (cho test)
# Nguồn chép: xem chon_nguon dưới (CG11_NGUON → tệp vai máy → oneinvest). Nguồn oneinvest đi qua db/db-thu.sh như cũ; nguồn khác
# chép bằng pg_dump cùng cờ với db-thu.sh (db-thu.sh chỉ chép từ oneinvest). Khuôn chon_nguon của gan-tin-db.sh (VT1, P2).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
che_do="${1:?dùng: gia-tot-toa-db.sh <do|ghi-thu|chon-nguon>}"
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)

# Chọn nguồn chép (GS 02/12 — tác tử chấm của Workflow không nhận biến môi trường của phiên):
#   1. CG11_NGUON có thì dùng;
#   2. không thì đọc tệp vai máy (HAI_MAY_ENV, mặc định ~/.config/onehub/hai-may.env): VAI=may-phat-trien và DB oneinvest_may_thu
#      tồn tại → oneinvest_may_thu;
#   3. còn lại → oneinvest (Mac mini).
# CG11_CO_DB_THU (0|1) chỉ cho test thay phép dò DB.
co_db_may_thu() {
  if [ -n "${CG11_CO_DB_THU:-}" ]; then [ "$CG11_CO_DB_THU" = 1 ]; return; fi
  "${DX[@]}" psql -U oneinvest -h localhost -At -d postgres -c "SELECT 1 FROM pg_database WHERE datname = 'oneinvest_may_thu'" 2>/dev/null | grep -q 1
}
chon_nguon() {
  if [ -n "${CG11_NGUON:-}" ]; then echo "$CG11_NGUON env"; return; fi
  local tep="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" vai=""
  [ -f "$tep" ] && vai=$(sed -n 's/^VAI=//p' "$tep" | tail -1 | tr -d "\"' ")
  if [ "$vai" = may-phat-trien ] && co_db_may_thu; then echo "oneinvest_may_thu vai-may"; return; fi
  echo "oneinvest mac-dinh"
}
read -r NGUON NGUON_TU < <(chon_nguon)
echo "gia-tot-toa-db: nguồn chép $NGUON (từ $NGUON_TU)"
[ "$che_do" = chon-nguon ] && exit 0

# chep <tên DB thử> [--neu-chua-co]
chep() {
  local ten="$1" giu="${2:-}"
  if [ "$NGUON" = oneinvest ]; then
    bash "$ROOT/db/db-thu.sh" "$ten" ${giu:+"$giu"}
    return
  fi
  [[ "$NGUON" =~ ^oneinvest_[a-z0-9_]+$ ]] || { echo "gia-tot-toa-db: nguồn chép phải dạng oneinvest_<…>, có «$NGUON»" >&2; exit 2; }
  if [ -n "$giu" ] && "${DX[@]}" psql -U oneinvest -h localhost -At -d postgres -c "SELECT 1 FROM pg_database WHERE datname = '$ten'" | grep -q 1; then
    echo "gia-tot-toa-db: giữ $ten có sẵn"; return
  fi
  "${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$ten"
  "${DX[@]}" createdb -U oneinvest -h localhost "$ten"
  "${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
    --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights $NGUON \
    | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $ten" >/dev/null
  "${DX[@]}" psql -U oneinvest -h localhost -q -d "$ten" -c "ANALYZE" >/dev/null
  echo "gia-tot-toa-db: chép $NGUON sang $ten xong"
}

case "$che_do" in
  do)
    TEN=oneinvest_p1_cg11_do
    export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"
    trap '"${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$TEN" >/dev/null 2>&1 || echo "gia-tot-toa-db: chưa xoá được $TEN"' EXIT
    chep "$TEN"
    (cd "$ROOT/pipeline" && node scripts/gia-tot-toa-do.mjs)
    (cd "$ROOT/pipeline" && node scripts/gia-tot-toa-do.mjs --doi-chung-khoa)
    (cd "$ROOT/pipeline" && node scripts/gia-tot-toa-do.mjs --doi-chung-phieu)
    ;;
  ghi-thu)
    TEN=oneinvest_p1_cg11
    export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"
    chep "$TEN" --neu-chua-co
    (cd "$ROOT/pipeline" && node --input-type=module -e '
      import pg from "pg"; import { readFileSync } from "node:fs"; import { xepHangGia } from "./xep-hang-gia.mjs";
      const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
      try {
        await c.query(readFileSync("../db/migrations/147_offer_price_rank_toa.sql", "utf8"));
        await xepHangGia(c);
      } finally { await c.end(); }')
    ;;
  *) echo "gia-tot-toa-db.sh: chế độ lạ «$che_do» (do|ghi-thu|chon-nguon)"; exit 2 ;;
esac
