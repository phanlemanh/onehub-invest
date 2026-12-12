#!/usr/bin/env bash
# dien-tich-suy-ra-db.sh — hồ sơ dien-tich-suy-ra-toa-truc (GC2): E3, E6 trên bản chép DB dùng một lần, không chạm DB nguồn.
#   khong-doi  E3: chép, áp 154, băm trước → `dien-tich-suy-ra.mjs --write` → resolve_offer_fields cho mọi tin được suy → băm sau;
#              so; rồi chiều đỏ trong cùng lệnh (`--thu-pha`: ghi cận dưới vào area_m2 của một tin trên bản chép) phải lệch
#              nêu «area_m2 lệch». Xoá bản chép khi xong.
#   thu-nguoc  E6: chép, áp 154, `dien-tich-suy-ra.mjs --thu-nguoc` (chỉ đọc trên bản chép), thoát theo ngưỡng.
#   dem-man    HT64 E8: chép, áp 154, `--write` (luật đang chạy), `--dem-man` in số tin thuê S03 trên màn (có số · có dải);
#              chiều đỏ: `--write --khong-chan` rồi `--dem-man` phải có dải > 0, `--dem-man --bo-dai` phải ra dải = 0.
#   chon-nguon in nguồn chép rồi thoát 0.
# Nguồn chép như gan-tin-db.sh (VT1): GC2_NGUON → tệp vai máy (VAI=may-phat-trien + DB oneinvest_may_thu) → oneinvest.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
che_do="${1:?dùng: dien-tich-suy-ra-db.sh <khong-doi|thu-nguoc|dem-man|chon-nguon>}"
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
  dem-man) TEN=oneinvest_p2_ht64_dm ;;
  *) echo "dien-tich-suy-ra-db.sh: chế độ lạ «$che_do» (khong-doi|thu-nguoc|dem-man|chon-nguon)"; exit 2 ;;
esac
# HT64 (GS phán 11/12): đuôi số tiến trình — hai lượt cùng chế độ chạy song song (eval của nhánh ∥ đường nền của bộ chấm) không chung
# DB tạm, bẫy EXIT của lượt này không xoá DB của lượt kia. Lượt bị giết cứng để sót DB đuôi số; soát (chỉ liệt kê, không xoá):
#   docker exec one-invest-db psql -U oneinvest -At -d postgres -c "SELECT datname FROM pg_database WHERE datname LIKE 'oneinvest_p2_%'"
TEN="${TEN}_$$"
[[ "$TEN" =~ ^oneinvest_p2_[a-z0-9_]+$ ]] && [ "${#TEN}" -le 63 ] || { echo "dien-tich-suy-ra-db: tên DB tạm lạ «$TEN»"; exit 2; }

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
# Bản chép DB máy thu có thể cũ hơn main (M5 11/12: chép 09/12 chưa có 158) — view offer_area_band thiếu thì áp 158 + 168 lên bản
# chép dùng một lần (chỉ hai tệp này định nghĩa view; có rồi thì không áp lại để không đè bản mới hơn).
if [ "$(sql "SELECT to_regclass('public.offer_area_band') IS NULL")" = t ]; then
  for m in 158_offer_area_band.sql 168_offer_area_band_nhanh.sql; do
    "${DX[@]}" psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 -d "$TEN" < "$ROOT/db/migrations/$m" >/dev/null
  done
  echo "dien-tich-suy-ra-db: bản chép thiếu view offer_area_band — áp 158 + 168 lên $TEN xong"
fi

if [ "$che_do" = dem-man ]; then
  dsr() { (cd "$ROOT/pipeline" && node scripts/dien-tich-suy-ra.mjs "$@"); }
  dsr --write
  dsr --dem-man
  dsr --write --khong-chan | sed 's/^/[chiều đỏ, cố ý] /'
  DO=$(dsr --dem-man); echo "$DO" | sed 's/^/[chiều đỏ, cố ý] /'
  BO=$(dsr --dem-man --bo-dai); echo "$BO" | sed 's/^/[chiều đỏ, cố ý] /'
  y_do=$(echo "$DO" | sed -n 's/.*có dải \([0-9]*\).*/\1/p'); y_bo=$(echo "$BO" | sed -n 's/.*có dải \([0-9]*\).*/\1/p')
  if [ -z "$y_do" ] || [ "$y_do" -eq 0 ]; then echo "dien-tich-suy-ra-db: chiều đỏ KHÔNG đỏ — ghi không chặn mà không tin thuê nào có dải" >&2; exit 1; fi
  if [ "$y_bo" != 0 ]; then echo "dien-tich-suy-ra-db: chiều đỏ KHÔNG đỏ — bỏ vế dải mà vẫn đếm $y_bo tin có dải" >&2; exit 1; fi
  echo "dien-tich-suy-ra-db: chiều đỏ đỏ đúng (không chặn → có dải $y_do; bỏ vế dải → 0)"
  exit 0
fi

if [ "$che_do" = thu-nguoc ]; then
  # AC-6 + vế GS phán (A) 02/12: bảng thử ngược in để đọc (ô dưới ngưỡng sẽ bị chặn khi ghi, không làm lệnh thoát 1); lượt ghi chặn ô
  # dưới ngưỡng; rồi mọi ô ĐANG PHÁT phải đạt ngưỡng (--kiem-phat). Chiều đỏ: ghi không chặn → --kiem-phat phải đỏ nêu ô ấy.
  (cd "$ROOT/pipeline" && node scripts/dien-tich-suy-ra.mjs --thu-nguoc) || echo "dien-tich-suy-ra-db: có ô dưới ngưỡng — lượt ghi sẽ chặn"
  GHI=$(cd "$ROOT/pipeline" && node scripts/dien-tich-suy-ra.mjs --write)
  echo "$GHI"
  if ! (cd "$ROOT/pipeline" && node scripts/dien-tich-suy-ra.mjs --kiem-phat); then
    echo "dien-tich-suy-ra-db: KHÔNG ĐẠT — còn ô đang phát dải mà thử ngược dưới ngưỡng" >&2
    exit 1
  fi
  if echo "$GHI" | grep -q "không ô nào bị chặn"; then
    echo "dien-tich-suy-ra-db: dữ liệu này không có ô dưới ngưỡng — chiều đỏ chặn ô không áp dụng (test thuần oChan giữ chiều đỏ)"
    exit 0
  fi
  (cd "$ROOT/pipeline" && node scripts/dien-tich-suy-ra.mjs --write --khong-chan) | sed 's/^/[chiều đỏ, cố ý] /'
  set +e
  DO=$(cd "$ROOT/pipeline" && node scripts/dien-tich-suy-ra.mjs --kiem-phat)
  ma=$?
  set -e
  echo "$DO" | sed 's/^/[chiều đỏ, cố ý] /'
  if [ "$ma" -ne 1 ] || ! echo "$DO" | grep -q "ô đang phát mà dưới ngưỡng"; then
    echo "dien-tich-suy-ra-db: chiều đỏ KHÔNG đỏ (mã $ma) — ghi không chặn mà --kiem-phat vẫn qua" >&2
    exit 1
  fi
  echo "dien-tich-suy-ra-db: chiều đỏ đỏ đúng (ghi không chặn → ô dưới ngưỡng bị nêu)"
  exit 0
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
UNION ALL SELECT '$bang', md5(coalesce(string_agg((to_jsonb(x) - 'computed_at' - 'run_id')::text, ',' ORDER BY (to_jsonb(x) - 'computed_at' - 'run_id')::text), '')) FROM $bang x"
  else
    BAM="$BAM
UNION ALL SELECT '$bang', 'vang'"
  fi
done
# Thước giá (420, 421, 422, 425) là BẢNG do lượt xếp hạng dựng: dựng lại trước và sau lượt ghi trên bản chép — không dựng thì băm
# ba bảng thước không bao giờ đổi và phép so không đỏ được (GC2 S4 vòng 2, review AC-3).
xep_hang() { (cd "$ROOT/pipeline" && node xep-hang-gia.mjs >/dev/null) || { echo "dien-tich-suy-ra-db: xếp hạng giá lỗi" >&2; exit 1; }; }
xep_hang
TRUOC=$(sql "$BAM")
(cd "$ROOT/pipeline" && node scripts/dien-tich-suy-ra.mjs --write)
DUOC=$(sql "SELECT count(DISTINCT evidence ->> 'offer_id') FROM field_assertions WHERE retracted_at IS NULL AND rule_id LIKE 'dtsr-%'")
sql "SELECT resolve_offer_fields(ARRAY(SELECT DISTINCT evidence ->> 'offer_id' FROM field_assertions WHERE retracted_at IS NULL AND rule_id LIKE 'dtsr-%'))" >/dev/null
xep_hang
# Phát biểu dải chỉ được là GỢI Ý trong field_provenance: mọi tin có dải mang living_area.goi_y, không tin nào mang giá trị thắng
# (khoá tier) cho living_area. Kiểm, không chỉ in (review AC-3).
DAI="(SELECT DISTINCT evidence ->> 'offer_id' FROM field_assertions WHERE retracted_at IS NULL AND rule_id LIKE 'dtsr-%')"
GOI_Y=$(sql "SELECT count(*) FROM sale_offer_records WHERE offer_id IN $DAI AND field_provenance -> 'living_area' ? 'goi_y'")
THANG=$(sql "SELECT count(*) FROM sale_offer_records WHERE offer_id IN $DAI AND field_provenance -> 'living_area' ? 'tier'")
echo "dien-tich-suy-ra-db: $DUOC tin có dải; phân xử chạy lại; gợi ý living_area: $GOI_Y tin; giá trị thắng living_area: $THANG tin"
if [ "$DUOC" -eq 0 ] || [ "$GOI_Y" -ne "$DUOC" ] || [ "$THANG" -ne 0 ]; then
  echo "dien-tich-suy-ra-db: KHÔNG ĐẠT — dải phải chỉ là gợi ý (tin có dải $DUOC, gợi ý $GOI_Y, thắng $THANG)" >&2
  exit 1
fi

so_bam() {
  local truoc="$1" sau="$2" lech=0
  while IFS='|' read -r ten h; do
    local h2; h2=$(echo "$sau" | awk -F'|' -v t="$ten" '$1==t{print $2}')
    if [ "$h" != "$h2" ]; then echo "  ${NHAN:-}LỆCH: $ten"; lech=1; [[ "$ten" == sale_offers.* ]] && echo "  ${NHAN:-}area_m2 lệch"; fi
  done <<< "$truoc"
  return $lech
}
SAU=$(sql "$BAM")
if ! so_bam "$TRUOC" "$SAU"; then echo "dien-tich-suy-ra-db: KHÔNG ĐẠT — băm trước/sau lệch" >&2; exit 1; fi
echo "dien-tich-suy-ra-db: băm trước/sau bằng nhau (5 nhóm, thước dựng lại hai lần)"

# Chiều đỏ trong cùng lệnh: ghi cận dưới vào area_m2 của một tin được suy trên bản chép → phép so phải nêu «area_m2 lệch».
sql "UPDATE sale_offer_records r SET area_m2 = f.value_low::numeric FROM (SELECT evidence ->> 'offer_id' AS o, value_low FROM field_assertions
     WHERE retracted_at IS NULL AND rule_id LIKE 'dtsr-%' ORDER BY id LIMIT 1) f WHERE r.offer_id = f.o" >/dev/null
xep_hang
PHA=$(sql "$BAM")
set +e
# Đầu ra chiều đỏ mang nhãn để không đọc nhầm thành lệch của phép so thật (vòng 2: hai dòng LỆCH này bị đọc là «dải lan vào số»).
ra=$(NHAN="[chiều đỏ, cố ý] " so_bam "$TRUOC" "$PHA")
ma=$?
set -e
echo "$ra"
# Thước nào lệch tuỳ tin bị cấy (vòng 3 trên M5: project_area_band lệch, offer_price_rank không) — đòi ít nhất MỘT bảng thước.
if [ "$ma" -ne 1 ] || ! echo "$ra" | grep -q "area_m2 lệch" || ! echo "$ra" | grep -qE "LỆCH: (offer_price_rank|project_area_band|offer_inferred_price_range)"; then
  echo "dien-tich-suy-ra-db: chiều đỏ --thu-pha KHÔNG đỏ (mã $ma) — phép băm không phân biệt được area_m2 bị đổi" >&2
  exit 1
fi
echo "dien-tich-suy-ra-db: chiều đỏ --thu-pha đỏ đúng (area_m2 và ít nhất một bảng thước lệch)"
