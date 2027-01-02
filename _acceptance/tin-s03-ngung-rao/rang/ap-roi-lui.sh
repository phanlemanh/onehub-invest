#!/usr/bin/env bash
# ap-roi-lui.sh — GT22 AC-10 (E11): rút đúng lệnh của ap-may-thu.md rồi chạy trên DB của lượt: 192 lỗi thì 085 không vào; áp xong lệnh kiểm xanh, đổi một tin sau khi áp
# thì đỏ; lùi xong trạng thái và hạng từng tin như trước; đổi ngày vài tin trước khi áp mà áp đúng thì lệnh kiểm vẫn xanh.
#   bash db/db-thu.sh oneinvest_suite_gt22 --chay bash _acceptance/tin-s03-ngung-rao/rang/ap-roi-lui.sh
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
MD=_acceptance/tin-s03-ngung-rao/ap-may-thu.md
GT22_DB=$(sed -E 's#^.*/([a-z0-9_]+)(\?.*)?$#\1#' <<< "${DATABASE_URL:-}")
[[ "$GT22_DB" =~ ^oneinvest_suite_ ]] || { echo "ĐỎ: chỉ chạy trên DB oneinvest_suite_*"; exit 2; }
X=$(mktemp -d); trap 'rm -rf "$X"' EXIT
export GT22_DB GT22_CHUP="$X/chup.json"
RC=0; do_() { echo "ĐỎ: $*"; RC=1; }; dung() { echo "ĐỎ: $*"; exit 1; }
# Lệnh trong khối đánh dấu của hồ sơ áp.
lay() { awk -v t="$1" '$0=="<!-- <<<" t " -->"{b=1;next} $0=="<!-- " t ">>> -->"{b=0} b&&/^```bash/{c=1;next} b&&/^```/{c=0} b&&c' "$MD"; }
chay() { local l; l=$(lay "$1"); [ -n "$l" ] || dung "ap-may-thu.md thiếu khối $1"; bash -c "$l" > "$X/$1.log" 2>&1; }
sql() { docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "$GT22_DB" -At -v ON_ERROR_STOP=1 -c "$1"; }
for m in "## 1. Sao lưu trước" "## 2. Lệnh áp" "## 3. Số chạy thử" "## 4. Cách lùi" "## 5. Lệnh kiểm sau"; do grep -qF "$m" "$MD" || do_ "GT22-AC-10 ap-may-thu.md thiếu mục «$m»"; done
grep -qF "bash scripts/db-sao-luu.sh" "$MD" || do_ "GT22-AC-10 mục sao lưu không có lệnh sao lưu DB"
chup_het() {
  sql "SELECT offer_id, offer_status FROM sale_offer_records ORDER BY 1" > "$X/$1.tt"
  for t in offer_price_rank offer_price_rank_toa offer_inferred_price_range project_area_band; do
    sql "SELECT md5((to_jsonb(t) - 'run_id' - 'computed_at')::text) FROM $t t ORDER BY 1" > "$X/$1.$t"
  done
}
chay CHAY || dung "bước trạng thái, chấm hạng trước khi áp lỗi: $(tail -2 "$X/CHAY.log")"
chup_het truoc

# 1. 192 lỗi thì 085 không vào.
cp db/migrations/192_ngung_rao_chi_s03.sql "$X/192-hong.sql"; echo "SELECT 1/0;" >> "$X/192-hong.sql"
L=$(lay AP); H=${L/db\/migrations\/192_ngung_rao_chi_s03.sql/$X/192-hong.sql}
[ "$L" != "$H" ] || dung "lệnh áp không nhắc tệp 192"
bash -c "$H" > "$X/hong.log" 2>&1 && do_ "GT22-AC-10 192 hỏng mà lệnh áp thoát 0"
[ "$(sql "SELECT count(*) FROM pg_proc WHERE proname IN ('ghi_khong_thay_lai', 's03_quang_dut')")" = 0 ] || do_ "GT22-AC-10 192 hỏng mà 085 đã vào DB"
echo "  192 hỏng: lệnh áp dừng, không hàm nào vào DB"

ap() { chay CHUP || dung "chụp lỗi: $(tail -3 "$X/CHUP.log")"; cat "$X/CHUP.log"; chay AP || dung "áp lỗi: $(tail -3 "$X/AP.log")"; chay CHAY || dung "chạy sau áp lỗi: $(tail -3 "$X/CHAY.log")"; }
# 2. Áp, kiểm, rồi đổi trạng thái một tin thì kiểm phải đỏ.
ap
chay KIEM || do_ "GT22-AC-10 áp đúng mà lệnh kiểm đỏ: $(tail -1 "$X/KIEM.log")"
cat "$X/KIEM.log"
T=$(sql "SELECT min(offer_id) FROM sale_offer_records WHERE offer_status = 'withdrawn' AND retired_at IS NULL")
sql "UPDATE sale_offer_records SET offer_status = 'active' WHERE offer_id = '$T'" > /dev/null
if chay KIEM; then do_ "GT22-AC-10 chiều đỏ: đổi trạng thái một tin sau khi áp mà lệnh kiểm xanh"; else echo "  đổi một tin sau khi áp: $(tail -1 "$X/KIEM.log")"; fi
sql "UPDATE sale_offer_records SET offer_status = 'withdrawn' WHERE offer_id = '$T'" > /dev/null

# 3. Lùi: trạng thái và hạng từng tin như trước khi áp.
chay LUI || dung "lùi lỗi: $(tail -3 "$X/LUI.log")"
chup_het sau
for f in tt offer_price_rank offer_price_rank_toa offer_inferred_price_range project_area_band; do
  [ -s "$X/truoc.$f" ] || do_ "GT22-AC-10 không có gì để đo: $f rỗng"
  n=$(diff "$X/truoc.$f" "$X/sau.$f" | grep -c '^[<>]')
  [ "$n" = 0 ] || do_ "GT22-AC-10 lùi xong mà $f lệch $n dòng"
done
echo "  lùi xong: $(wc -l < "$X/sau.tt" | tr -d ' ') tin như trước, 0 tin ngừng rao: $(grep -c '|withdrawn$' "$X/sau.tt") (gồm tin đã nghỉ)"

# 4. Kho mới hơn hồ sơ (vài tin vừa đăng lại trước khi áp): áp đúng thì vẫn xanh.
sql "UPDATE sale_offer_records SET last_seen = last_seen + interval '25 days' WHERE offer_id IN (SELECT offer_id FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL AND last_seen < now() - interval '40 days' ORDER BY 1 LIMIT 5)" > /dev/null
ap
chay KIEM || do_ "GT22-AC-10 kho mới hơn hồ sơ, áp đúng mà lệnh kiểm đỏ: $(tail -1 "$X/KIEM.log")"
tail -1 "$X/KIEM.log"
[ $RC = 0 ] && echo "XANH: GT22-AC-10 áp rồi lùi đúng như hồ sơ" || echo "ĐỎ: GT22-AC-10 áp rồi lùi"
exit $RC
