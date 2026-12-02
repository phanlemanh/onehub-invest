#!/usr/bin/env bash
# dien-tich-suy-ra-db.sh — hồ sơ dien-tich-suy-ra-toa-truc (GC2): E3, E6 trên bản chép DB dùng một lần, không chạm DB nguồn.
#   khong-doi  E3: chép, áp 154, băm trước → `dien-tich-suy-ra.mjs --write` → resolve_offer_fields cho mọi tin được suy → băm sau;
#              so; rồi chiều đỏ trong cùng lệnh (`--thu-pha`: ghi cận dưới vào area_m2 của một tin trên bản chép) phải lệch
#              nêu «area_m2 lệch». Xoá bản chép khi xong.
#   thu-nguoc  E6: chép, áp 154, `dien-tich-suy-ra.mjs --thu-nguoc` (chỉ đọc trên bản chép), thoát theo ngưỡng.
#   chon-nguon in nguồn chép rồi thoát 0.
# Nguồn chép như gan-tin-db.sh (VT1): GC2_NGUON → tệp vai máy (VAI=may-phat-trien + DB oneinvest_may_thu) → oneinvest.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
che_do="${1:?dùng: dien-tich-suy-ra-db.sh <khong-doi|thu-nguoc|chon-nguon>}"
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)

co_db_may_thu() {
  if [ -n "${GC2_CO_DB_THU:-}" ]; then [ "$GC2_CO_DB_THU" = 1 ]; return; fi
  "${DX[@]}" psql -U oneinvest -h localhost -At -d postgres -c "SELECT 1 FROM pg_database WHERE datname = 'oneinvest_may_thu'" 2>/dev/null | grep -q 1
}
chon_nguon() {
  if [ -n "${GC2_NGUON:-}" ]; then echo "$GC2_NGUON env"; return; fi
  local tep="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" vai=""
  [ -f "$tep" ] && vai=$(sed -n 's/^VAI=//p' "$tep" | tail -1 | tr -d "\"' ")
  if [ "$vai" = may-phat-trien ] && co_db_may_thu; then echo "oneinvest_may_thu vai-may"; return; fi
  echo "oneinvest mac-dinh"
}
read -r NGUON NGUON_TU < <(chon_nguon)
echo "dien-tich-suy-ra-db: nguồn chép $NGUON (từ $NGUON_TU)"
[ "$che_do" = chon-nguon ] && exit 0

case "$che_do" in
  khong-doi) TEN=oneinvest_p2_gc2_kd ;;
  thu-nguoc) TEN=oneinvest_p2_gc2_tn ;;
  *) echo "dien-tich-suy-ra-db.sh: chế độ lạ «$che_do» (khong-doi|thu-nguoc|chon-nguon)"; exit 2 ;;
esac

chep() {
  if [ "$NGUON" = oneinvest ]; then bash "$ROOT/db/db-thu.sh" "$TEN"; return; fi
  [[ "$NGUON" =~ ^oneinvest_[a-z0-9_]+$ ]] || { echo "dien-tich-suy-ra-db: nguồn chép phải dạng oneinvest_<…>, có «$NGUON»" >&2; exit 2; }
  "${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$TEN"
  "${DX[@]}" createdb -U oneinvest -h localhost "$TEN"
  "${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
    --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights $NGUON \
    | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $TEN" >/dev/null
  "${DX[@]}" psql -U oneinvest -h localhost -q -d "$TEN" -c "ANALYZE" >/dev/null
  echo "dien-tich-suy-ra-db: chép $NGUON sang $TEN xong"
}
sql() { "${DX[@]}" psql -U oneinvest -h localhost -At -v ON_ERROR_STOP=1 -d "$TEN" -c "$1"; }

export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"
trap '"${DX[@]}" dropdb -U oneinvest -h localhost --force --if-exists "$TEN" >/dev/null 2>&1 || echo "dien-tich-suy-ra-db: chưa xoá được $TEN"' EXIT
chep
"${DX[@]}" psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 -d "$TEN" < "$ROOT/db/migrations/154_dien_tich_suy_ra_dai.sql" >/dev/null
echo "dien-tich-suy-ra-db: áp 154 lên $TEN xong"

if [ "$che_do" = thu-nguoc ]; then
  (cd "$ROOT/pipeline" && node scripts/dien-tich-suy-ra.mjs --thu-nguoc)
  exit $?
fi

# Băm theo khoá: mỗi dòng một khoá → md5 của chuỗi xếp theo khoá. Cột giờ chung của offer_price_rank bỏ ra.
BAM="SELECT 'sale_offers.area_m2,price_perm2', md5(coalesce(string_agg(offer_id || ':' || coalesce(area_m2::text,'-') || ':' || coalesce(price_perm2::text,'-'), ',' ORDER BY offer_id), '')) FROM sale_offers
UNION ALL SELECT 'offer_price_rank', md5(coalesce(string_agg((to_jsonb(r) - 'computed_at' - 'run_id')::text, ',' ORDER BY (to_jsonb(r) - 'computed_at' - 'run_id')::text), '')) FROM offer_price_rank r
UNION ALL SELECT 'sale_offer_records (trừ field_provenance)', md5(coalesce(string_agg((to_jsonb(r) - 'field_provenance')::text, ',' ORDER BY r.offer_id), '')) FROM sale_offer_records r"
# Bảng/view của CG16 (121) có thể vắng trên bản chép (DB chưa áp 121): Postgres parse cả nhánh CASE nên không chặn được trong một
# câu — dò to_regclass trước, bảng vắng thì nhóm mang chữ «vang» (vòng 1 GC2, E3/E6 đỏ trên M5).
for bang in project_area_band offer_inferred_price_range; do
  if [ "$(sql "SELECT to_regclass('$bang') IS NOT NULL")" = t ]; then
    BAM="$BAM
UNION ALL SELECT '$bang', md5(coalesce(string_agg(to_jsonb(x)::text, ',' ORDER BY to_jsonb(x)::text), '')) FROM $bang x"
  else
    BAM="$BAM
UNION ALL SELECT '$bang', 'vang'"
  fi
done
TRUOC=$(sql "$BAM")
(cd "$ROOT/pipeline" && node scripts/dien-tich-suy-ra.mjs --write)
DUOC=$(sql "SELECT count(DISTINCT evidence ->> 'offer_id') FROM field_assertions WHERE retracted_at IS NULL AND rule_id LIKE 'dtsr-%'")
sql "SELECT resolve_offer_fields(ARRAY(SELECT DISTINCT evidence ->> 'offer_id' FROM field_assertions WHERE retracted_at IS NULL AND rule_id LIKE 'dtsr-%'))" >/dev/null
GOI_Y=$(sql "SELECT count(*) FROM sale_offer_records WHERE field_provenance -> 'living_area' ? 'goi_y'")
echo "dien-tich-suy-ra-db: $DUOC tin có dải; phân xử chạy lại; field_provenance mang gợi ý living_area: $GOI_Y tin"

so_bam() {
  local truoc="$1" sau="$2" lech=0
  while IFS='|' read -r ten h; do
    local h2; h2=$(echo "$sau" | awk -F'|' -v t="$ten" '$1==t{print $2}')
    if [ "$h" != "$h2" ]; then echo "  LỆCH: $ten"; lech=1; [[ "$ten" == sale_offers.* ]] && echo "  area_m2 lệch"; fi
  done <<< "$truoc"
  return $lech
}
SAU=$(sql "$BAM")
if ! so_bam "$TRUOC" "$SAU"; then echo "dien-tich-suy-ra-db: KHÔNG ĐẠT — băm trước/sau lệch" >&2; exit 1; fi
echo "dien-tich-suy-ra-db: băm trước/sau bằng nhau (5 nhóm)"

# Chiều đỏ trong cùng lệnh: ghi cận dưới vào area_m2 của một tin được suy trên bản chép → phép so phải nêu «area_m2 lệch».
sql "UPDATE sale_offer_records r SET area_m2 = f.value_low::numeric FROM (SELECT evidence ->> 'offer_id' AS o, value_low FROM field_assertions
     WHERE retracted_at IS NULL AND rule_id LIKE 'dtsr-%' ORDER BY id LIMIT 1) f WHERE r.offer_id = f.o" >/dev/null
PHA=$(sql "$BAM")
set +e
ra=$(so_bam "$TRUOC" "$PHA")
ma=$?
set -e
echo "$ra"
if [ "$ma" -ne 1 ] || ! echo "$ra" | grep -q "area_m2 lệch"; then
  echo "dien-tich-suy-ra-db: chiều đỏ --thu-pha KHÔNG đỏ (mã $ma) — phép băm không phân biệt được area_m2 bị đổi" >&2
  exit 1
fi
echo "dien-tich-suy-ra-db: chiều đỏ --thu-pha đỏ đúng (area_m2 lệch)"
