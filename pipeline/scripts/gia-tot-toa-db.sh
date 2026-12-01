#!/usr/bin/env bash
# gia-tot-toa-db.sh — hồ sơ gia-tot-cap-toa (CG11): phép đo trên DB thử chép từ DB máy thu, không chạm DB nguồn.
#   do        AC-9: dựng DB thử riêng oneinvest_p1_cg11_do, áp 147, chấm hai lần, đếm độc lập, ô 2 MS3 qua chính câu 600
#             (gia-tot-toa-do.mjs) rồi hai đối chứng (mọi tin một toà, mỗi tin một phiếu) phải đỏ; xoá DB thử khi xong
#   ghi-thu   E10: DB thử oneinvest_p1_cg11 (giữ lại) áp 147 + chấm có COMMIT, cho bản chạy /ops/deals trỏ vào để chụp
# Nguồn chép: $CG11_NGUON (mặc định oneinvest — Mac mini; M5 dùng CG11_NGUON=oneinvest_may_thu, GS 01/12). Nguồn oneinvest đi qua
# db/db-thu.sh như cũ; nguồn khác chép bằng pg_dump cùng cờ với db-thu.sh (db-thu.sh chỉ chép từ oneinvest). Khuôn NG0_NGUON của U2.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
NGUON="${CG11_NGUON:-oneinvest}"
che_do="${1:?dùng: gia-tot-toa-db.sh <do|ghi-thu>}"
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)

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
  *) echo "gia-tot-toa-db.sh: chế độ lạ «$che_do» (do|ghi-thu)"; exit 2 ;;
esac
