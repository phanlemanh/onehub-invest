#!/usr/bin/env bash
# GT17 E9 (AC-8): GT6 không lùi khi hai công tắc bật bằng lệnh thật. Nạp hai lượt; đếm cặp, lịch sử, đường nối bằng bộ đo độc lập của GT6 (gt6-db.mjs).
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
. _acceptance/bat-doi-gia-cung-can/probes/khung.sh
A=oneinvest_gt6_g17a_$$
cay_ma NAY HEAD; db_moi $A; ap $A $M176; bat $A "$NAY" hai-tang bat; nap $A "$NAY" nen; chup_noi $A nen
echo "== nền: cặp tin chỉ khác giá trước khi bật đổi giá"; g6 $A dem-cap || RC=1
bat $A "$NAY" doi-gia bat; TU="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
nap $A "$NAY" luot1; chup_noi $A luot1; treo $A nen
nap $A "$NAY" luot2; chup_noi $A luot2; treo $A luot1
so "lượt hai so lượt một" luot1 luot2 --khong loai,gia,gia_m2,dt,khu,tin_cay,pn,du_an,goc,truoc,luc --lich-su bang
node $GT6_DB so-sanh "$X/luot1-noi.json" "$X/luot2-noi.json" bang || RC=1
echo "== cặp còn sót và lịch sử giá, đếm độc lập"; g6 $A dem-cap --kiem || RC=1; g6 $A kiem-lich-su --tu "$TU" || RC=1
do_ghim "chèn một dòng trùng (tin, bài)" "^ĐỎ: số dòng price_change khác số lần giá đổi, offer_id: offer_" g6 $A kiem-lich-su --tu "$TU" --pha them
ket khong-lui
