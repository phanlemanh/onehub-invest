#!/usr/bin/env bash
# GT6 E9 (AC-9): không phá bậc dữ liệu và lượt nạp. Trên BẢN CHÉP DB máy thu, hai tầng và GT6 bật:
#   pg_dump --schema-only trước; áp 176; nạp hai lần — lượt hai không đổi băm tập bài, giá, số dòng lịch sử (chup/so-sanh bang);
#   đếm độc lập (kiem-lich-su): số dòng price_change = số lần giá đổi trong chuỗi bài, price_vnd = giá bài mới nhất, previous_list_price ↔
#   có đổi, view đủ ba cột, 0 dòng không khoá bài ghi trong hai lượt bật, căn B5 nhờ lịch sử có hai mốc giá khác nhau.
#   Chiều đỏ (giao dịch lùi): xoá một dòng price_change, chèn một dòng trùng (tin, bài) → kiem-lich-su thoát 1 ghim offer_id; dựng một
#   căn một tin lên B5 bằng hai dòng giá cùng mốc → thoát 1 ghim mã căn (đối chứng dương của phép B5; bản chép 21/12 có 0 căn có bậc).
#   Áp tệp lùi → pg_dump --schema-only bằng trước khi áp (bỏ dòng \restrict, \unrestrict mang mã ngẫu nhiên mỗi lần dump).
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT"
. _acceptance/doi-gia-cung-can/probes/dung-thu.sh
. _acceptance/doi-gia-cung-can/probes/cay-rieng.sh
D=$GT6_DB; RA="$(mktemp -d)"; HAU="${GT6_HAU:-$$}"; BASE=oneinvest_gt6_hl_$HAU
cay_rieng CAY || exit 2
F2=$CAY/pipeline/transform-zalo.mjs
don() { cay_rieng_go "$CAY"; node $D xoa --cho 300 $BASE >/dev/null || true; rm -rf "$RA"; }
trap don EXIT; trap 'exit 130' INT TERM
RC=0; dbu() { DATABASE_URL="$(U "$1")" node $D "${@:2}"; }
schema() { docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost --schema-only --no-owner "$1" | grep -vE '^(-- Dumped|\\(un)?restrict )' > "$2"; }
dung_thu $BASE || { echo "ĐỎ: không chép được DB thử"; exit 2; }
schema $BASE "$RA/truoc.sql" || { echo "ĐỎ: pg_dump trước lỗi"; exit 2; }
dbu $BASE ap db/migrations/176_doi_gia_cung_can.sql || exit 2
dbu $BASE cong-tac gom bat "gt6 e9"; dbu $BASE cong-tac doi-gia bat "gt6 e9"
TU="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "== lượt bật 1"; chay_tz $BASE "$F2" "$RA/log-1.txt" || exit 1; dbu $BASE chup "$RA/c1.json"
echo "== lượt bật 2"; chay_tz $BASE "$F2" "$RA/log-2.txt" || exit 1; dbu $BASE chup "$RA/c2.json"
node $D so-sanh "$RA/c1.json" "$RA/c2.json" bang || { echo "ĐỎ: lượt hai đổi tập bài, giá hay số dòng lịch sử"; RC=1; }
echo "== đếm độc lập"; dbu $BASE kiem-lich-su --tu "$TU" || RC=1
# Mỗi phép phá ghim đúng thông điệp: xoa/them → «số dòng price_change … <offer_id>»; b5 → «căn B5 nhờ lịch sử … <căn>».
for P in xoa them b5; do
  echo "== chiều đỏ: phá «${P}» (giao dịch lùi)"
  if [ "${P}" = b5 ]; then MAU="ĐỎ: căn B5 nhờ lịch sử mà không có hai mốc giá khác nhau"; else MAU="ĐỎ: số dòng price_change"; fi
  if dbu $BASE kiem-lich-su --tu "$TU" --pha "${P}" >"$RA/do-${P}.txt"; then cat "$RA/do-${P}.txt"; echo "ĐỎ: thước mù — phá «${P}» mà vẫn xanh"; RC=1
  else ID="$(grep -o 'phá «[a-z0-9]*» ở [^ ]*' "$RA/do-${P}.txt" | awk '{print $NF}')"
    if [ -n "${ID}" ] && grep "^${MAU}" "$RA/do-${P}.txt" | grep -qF -- "${ID}"; then echo "đạt: chiều đỏ «${P}» ghim ${ID}"
    else cat "$RA/do-${P}.txt"; echo "ĐỎ: chiều đỏ «${P}» không ghim đúng thông điệp (${MAU} … ${ID:-không có mã})"; RC=1; fi
  fi
done
echo "== áp tệp lùi"
dbu $BASE ap db/migrations/lui/176_doi_gia_cung_can.sql || RC=1
schema $BASE "$RA/sau.sql" || { echo "ĐỎ: pg_dump sau lỗi"; exit 2; }
if diff -q "$RA/truoc.sql" "$RA/sau.sql" >/dev/null; then echo "đạt: schema sau tệp lùi bằng trước khi áp ($(wc -l < "$RA/truoc.sql" | tr -d ' ') dòng)"
else echo "ĐỎ: schema sau tệp lùi khác trước khi áp:"; diff "$RA/truoc.sql" "$RA/sau.sql" | head -80; RC=1; fi
[ $RC = 0 ] && echo "XANH: hai-luot" || echo "ĐỎ: hai-luot"
exit $RC
