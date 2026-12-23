#!/usr/bin/env bash
# GT6 E7 (AC-7): offer_id có đường nối. Trên BẢN CHÉP DB máy thu, đã áp 176, hai tầng bật:
#   lượt GT6 tắt (trạng thái GT5 của nhánh) → chụp S0; bật GT6, nạp → mọi offer_id trong S0 còn sống, rời kho, hoặc nghỉ với
#   superseded_by trỏ đúng tin sống nhận nhiều bài nhất; tin sống thừa kế khoá đa số (luật GT5, duong-noi-luat.mjs); in số giữ, nghỉ có
#   nối, mất nối. Chiều đỏ (giao dịch lùi): xoá superseded_by của một tin nghỉ → thoát 1 ghim offer_id.
#   Tắt GT6 lại, nạp → đo chặt trên S1, chuỗi nối từ S0 còn nguyên, tập thành phần tin về như S0 (khoá GT5).
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT"
. _acceptance/doi-gia-cung-can/probes/dung-thu.sh
. _acceptance/doi-gia-cung-can/probes/cay-rieng.sh
D=$GT6_DB; RA="$(mktemp -d)"; HAU="${GT6_HAU:-$$}"; BASE=oneinvest_gt6_dn_$HAU
cay_rieng CAY || exit 2
F2=$CAY/pipeline/transform-zalo.mjs
don() { cay_rieng_go "$CAY"; node $D xoa --cho 300 $BASE >/dev/null || true; rm -rf "$RA"; }
trap don EXIT; trap 'exit 130' INT TERM
RC=0; dbu() { DATABASE_URL="$(U "$1")" node $D "${@:2}"; }
dung_thu $BASE || { echo "ĐỎ: không chép được DB thử"; exit 2; }
dbu $BASE ap db/migrations/176_doi_gia_cung_can.sql || exit 2
dbu $BASE cong-tac gom bat "gt6 e7"; dbu $BASE cong-tac doi-gia tat "gt6 e7 nen"
chay_tz $BASE "$F2" "$RA/log-s0.txt" || exit 1; dbu $BASE chup "$RA/s0.json"
echo "== bật GT6"
dbu $BASE cong-tac doi-gia bat "gt6 e7 bat"
chay_tz $BASE "$F2" "$RA/log-s1.txt" || exit 1
dbu $BASE treo "$RA/s0.json" || RC=1
dbu $BASE treo-do "$RA/s0.json" || RC=1
dbu $BASE chup "$RA/s1.json"
echo "== tắt GT6 lại"
dbu $BASE cong-tac doi-gia tat "gt6 e7 tat lai"
chay_tz $BASE "$F2" "$RA/log-s2.txt" || exit 1
dbu $BASE treo "$RA/s1.json" || RC=1
dbu $BASE treo --chuoi "$RA/s0.json" || RC=1
dbu $BASE chup "$RA/s2.json"
node $D so-sanh "$RA/s0.json" "$RA/s2.json" thanh-phan || { echo "ĐỎ: tắt GT6 lại mà thành phần tin không về khoá GT5"; RC=1; }
[ $RC = 0 ] && echo "XANH: duong-noi" || echo "ĐỎ: duong-noi"
exit $RC
