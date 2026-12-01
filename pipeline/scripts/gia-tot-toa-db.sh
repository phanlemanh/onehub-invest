#!/usr/bin/env bash
# gia-tot-toa-db.sh — hồ sơ gia-tot-cap-toa (CG11): phép đo trên DB thử chép từ DB máy thu (db/db-thu.sh), không chạm DB `oneinvest`.
#   do        AC-9: dựng DB thử riêng oneinvest_p1_cg11_do, áp 147, chấm hai lần, đếm độc lập, ô 2 MS3 qua chính câu 600
#             (gia-tot-toa-do.mjs) rồi hai đối chứng (mọi tin một toà, mỗi tin một phiếu) phải đỏ; xoá DB thử khi xong
#   ghi-thu   E10: DB thử oneinvest_p1_cg11 (giữ lại) áp 147 + chấm có COMMIT, cho bản chạy /ops/deals trỏ vào để chụp
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
che_do="${1:?dùng: gia-tot-toa-db.sh <do|ghi-thu>}"
case "$che_do" in
  do)
    TEN=oneinvest_p1_cg11_do
    export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"
    trap 'bash "$ROOT/db/db-thu.sh" "$TEN" --xoa >/dev/null 2>&1 || echo "gia-tot-toa-db: chưa xoá được $TEN"' EXIT
    bash "$ROOT/db/db-thu.sh" "$TEN"
    (cd "$ROOT/pipeline" && node scripts/gia-tot-toa-do.mjs)
    (cd "$ROOT/pipeline" && node scripts/gia-tot-toa-do.mjs --doi-chung-khoa)
    (cd "$ROOT/pipeline" && node scripts/gia-tot-toa-do.mjs --doi-chung-phieu)
    ;;
  ghi-thu)
    TEN=oneinvest_p1_cg11
    export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"
    bash "$ROOT/db/db-thu.sh" "$TEN" --neu-chua-co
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
