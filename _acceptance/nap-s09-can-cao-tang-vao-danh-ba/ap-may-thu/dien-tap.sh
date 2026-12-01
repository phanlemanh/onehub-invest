#!/usr/bin/env bash
# Diễn tập TRỌN chuỗi lệnh của ap-may-thu.md (DA43) trên bản chép DB máy thu — đúng các lệnh của hồ sơ, đổi mỗi tên DB — rồi đi trọn
# đường lùi và so dấu vân tay với lúc trước áp. Không chạm DB `oneinvest`: DB của lượt là oneinvest_suite_s09canap, xoá khi xong.
#   bash _acceptance/nap-s09-can-cao-tang-vao-danh-ba/ap-may-thu/dien-tap.sh        # bản chép từ bản mẫu oneinvest_suite_mau (nhanh)
#   BAN=chep bash …/dien-tap.sh                                                     # bản chép mới của oneinvest qua db/db-thu.sh (sát máy thu)
#   GIU=1 … giữ DB sau khi xong; OUT=<thư mục> nơi ghi tệp trung gian (mặc định thư mục tạm).
# Chạy nặng (dựng ~300 nghìn căn, đếm bốn lượt): chỉ khi giữ khoá s4.
set -euo pipefail
ROOT=$(git -C "$(dirname "$0")" rev-parse --show-toplevel); cd "$ROOT"
A=_acceptance/nap-s09-can-cao-tang-vao-danh-ba/ap-may-thu
DB=oneinvest_suite_s09canap
URL=postgres://oneinvest:oneinvest@localhost:5433/$DB
OUT=${OUT:-$(mktemp -d)}; mkdir -p "$OUT"
DX(){ docker exec -i -e PGPASSWORD=oneinvest one-invest-db "$@"; }
P(){ DX psql -U oneinvest -h localhost -d "$DB" -v ON_ERROR_STOP=1 -q; }
Q(){ DX psql -U oneinvest -h localhost -d "$DB" -Atc "$1"; }
buoc(){ printf '\n== %s (%s)\n' "$1" "$(date -u +%H:%M:%SZ)"; }
loi(){ echo "✗ $*"; exit 1; }

buoc "dựng bản chép ($DB, BAN=${BAN:-mau})"
if [ "${BAN:-mau}" = chep ]; then bash db/db-thu.sh "$DB" >/dev/null
else DX dropdb -U oneinvest -h localhost --if-exists --force "$DB"; DX createdb -U oneinvest -h localhost -T oneinvest_suite_mau "$DB"; fi
[ "${GIU:-0}" = 1 ] || trap 'DX dropdb -U oneinvest -h localhost --if-exists --force "$DB" >/dev/null 2>&1 || true' EXIT
echo "tệp trung gian: $OUT"

buoc "0. sao lưu trước + bằng chứng trước áp"
r=$(Q "SELECT count(*) FROM registry_aliases WHERE source = 'S09' AND value LIKE 'danh-ba-can/%'"); [ "$r" = 0 ] || loi "đã có $r bí danh căn S09 trước áp"
echo "bí danh căn S09 trước áp: 0 · danh_ba_moc: $(Q "SELECT coalesce(to_regclass('public.danh_ba_moc')::text, 'vắng')")"
echo "units: $(Q "SELECT count(*) FROM units WHERE status = 'active'") · toà S09 có bí danh: $(Q "SELECT count(*) FROM registry_aliases WHERE source = 'S09' AND value LIKE 'danh-ba-toa/%' AND retired_at IS NULL")"
bash $A/dau-van-tay.sh "$DB" > "$OUT/van-tay-truoc.txt"
DX pg_dump -U oneinvest -h localhost -Fc --table=units --table=stacks --table=registry_aliases --table=review_queue "$DB" > "$OUT/truoc-4-bang.dump"
[ -s "$OUT/truoc-4-bang.dump" ] || loi "bản dump bốn bảng rỗng"; echo "dump bốn bảng: $(du -h "$OUT/truoc-4-bang.dump" | cut -f1)"

buoc "1. áp 144 rồi 150, mỗi tệp hai lần"
P < db/migrations/144_danh_ba_moc.sql; P < db/migrations/150_danh_ba_moc_dau.sql; l1=$(bash $A/dau-van-tay.sh "$DB" | head -1)
P < db/migrations/144_danh_ba_moc.sql; P < db/migrations/150_danh_ba_moc_dau.sql; l2=$(bash $A/dau-van-tay.sh "$DB" | head -1)
[ "$(Q "SELECT count(*) FROM information_schema.columns WHERE table_name = 'danh_ba_moc' AND column_name = 'dau'")" = 1 ] || loi "150 chưa thêm cột dau"
[ "$l1" = "$l2" ] || loi "lược đồ đổi giữa lần áp một và hai"; echo "lược đồ lần một = lần hai: $l1"

buoc "2. lượt dựng đầu căn S09 — lệnh tay --s09-can-lan-dau"
T0=$(Q "SELECT now()")
node pipeline/danh-ba-vat-the.mjs --db "$URL" --s09-can-lan-dau 2>&1 | grep -E '^tong_ket|S09 căn' | cut -c1-600
T1=$(Q "SELECT now()")
DB=$DB bash $A/ghi-khoa.sh "$T0" "$T1" > "$OUT/khoa.tsv"
echo "tệp khoá: $(grep -v '^#' "$OUT/khoa.tsv" | cut -f1 | sort | uniq -c | tr '\n' ' ' | tr -s ' ')"
echo "mốc bước đêm: $(Q "SELECT moc FROM danh_ba_moc WHERE buoc = 's09-can'")"

buoc "3. lệnh kiểm sau"
DATABASE_URL=$URL node pipeline/scripts/danh-ba-s09-can-that.mjs --dem | tee "$OUT/dem-sau.txt" | tail -45
tail -1 "$OUT/dem-sau.txt" | grep -q 'ĐẠT' || loi "--dem không ĐẠT"

buoc "4. bước đêm sau lượt dựng: không có gì mới → bỏ qua; dựng lần hai cùng số"
(cd pipeline && node --input-type=module -e "
  import pg from 'pg'; import { buocS09Can } from './lib/s09-can-dung.mjs';
  const c = new pg.Client({ connectionString: '$URL' }); await c.connect();
  try { const r = await buocS09Can(c, { log: () => {}, dem: true }); console.log('bước đêm: ' + (r.bo_qua ?? 'CHẠY')); if (r.bo_qua !== 'khong-co-gi-moi') process.exit(1); }
  finally { await c.end(); }") || loi "bước đêm không bỏ qua khi không có gì mới"
node pipeline/danh-ba-vat-the.mjs --db "$URL" --s09-can-lan-dau 2>&1 | grep -E 'S09 căn' | cut -c1-400
DATABASE_URL=$URL node pipeline/scripts/danh-ba-s09-can-that.mjs --dem > "$OUT/dem-lan-hai.txt" || true
if diff -q <(grep -v '^danh-ba\|(đọc đầu vào' "$OUT/dem-sau.txt") <(grep -v '^danh-ba\|(đọc đầu vào' "$OUT/dem-lan-hai.txt") >/dev/null; then echo "dựng lần hai: --dem cùng số"; else loi "dựng lần hai đổi số"; fi

buoc "5a. đường lùi trọn: lui-dung.sh → lui-luoc-do.sql"
bash $A/lui-dung.sh "$OUT/khoa.tsv" "$DB" 2>&1 | sed 's/^psql:[^ ]* //'
P < $A/lui-luoc-do.sql
if bash $A/dau-van-tay.sh "$DB" | diff "$OUT/van-tay-truoc.txt" - ; then echo "dấu vân tay sau lùi TRÙNG trước áp (lược đồ + 8 bảng)"; else loi "dấu vân tay lệch"; fi
r=$(Q "SELECT count(*) FROM pg_trigger WHERE tgname IN ('buildings_chi_them_dong','stacks_chi_them_dong','units_chi_them_dong','registry_aliases_chi_them_dong') AND tgenabled = 'O'")
[ "$r" = 4 ] || loi "rào chỉ-thêm bật $r/4"; echo "rào chỉ-thêm bật lại 4/4"

buoc "5b. ca hỏng của đường lùi: tệp khoá của DB khác → thoát 4, không mở giao dịch"
sed "s/^# db	.*/# db	oneinvest/" "$OUT/khoa.tsv" > "$OUT/khoa-sai-db.tsv"
set +e; bash $A/lui-dung.sh "$OUT/khoa-sai-db.tsv" "$DB" 2>&1; rc=$?; set -e
[ "$rc" = 4 ] || loi "ca DB khác thoát $rc (mong đợi 4)"; echo "ca DB khác: thoát 4"

buoc "6. áp lại sau lùi"
P < db/migrations/144_danh_ba_moc.sql; P < db/migrations/150_danh_ba_moc_dau.sql; echo "áp lại 144 + 150 sạch"
echo; echo "dien-tap: ĐẠT"
