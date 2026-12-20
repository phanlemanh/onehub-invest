#!/usr/bin/env bash
# GT6 E8 (AC-8): con số trên dữ liệu thật. Trên BẢN CHÉP DB máy thu, đã áp 176, hai tầng bật. Lệnh đếm `gt6-db.mjs dem-cap` viết bằng
# SQL và hàm đọc chữ của transform, không gọi gomHaiTang/gomDoiGia.
#   GT6 tắt: in số nền cặp (người, loại, mã căn đầy đủ) có ≥ 2 tin sống chỉ khác giá, tách theo độ đủ trường — phải trong 100–200;
#            chiều đỏ: phần kiểm (--kiem) trên trạng thái này phải thoát 1, thông điệp ghim số cặp.
#   GT6 bật: phần ấy về 0; mỗi cặp còn ≥ 2 tin in kèm lý do; tin gộp mất diện tích = 0; in số tin S03 sống trước và sau.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT"
. _acceptance/doi-gia-cung-can/probes/dung-thu.sh
. _acceptance/doi-gia-cung-can/probes/cay-rieng.sh
D=$GT6_DB; RA="$(mktemp -d)"; HAU="${GT6_HAU:-$$}"; BASE=oneinvest_gt6_cs_$HAU
cay_rieng CAY || exit 2
F2=$CAY/pipeline/transform-zalo.mjs
don() { cay_rieng_go "$CAY"; node $D xoa --cho 300 $BASE >/dev/null || true; rm -rf "$RA"; }
trap don EXIT; trap 'exit 130' INT TERM
RC=0; dbu() { DATABASE_URL="$(U "$1")" node $D "${@:2}"; }
dung_thu $BASE || { echo "ĐỎ: không chép được DB thử"; exit 2; }
dbu $BASE ap db/migrations/176_doi_gia_cung_can.sql || exit 2
dbu $BASE cong-tac gom bat "gt6 e8"; dbu $BASE cong-tac doi-gia tat "gt6 e8 nen"
echo "== GT6 tắt (số nền)"
chay_tz $BASE "$F2" "$RA/log-tat.txt" || exit 1
dbu $BASE dem-cap || RC=1
echo "== chiều đỏ: phần kiểm khi GT6 tắt"
if dbu $BASE dem-cap --kiem >"$RA/do.txt"; then cat "$RA/do.txt"; echo "ĐỎ: thước mù — GT6 tắt mà phần kiểm vẫn xanh"; RC=1
elif grep -qE "^ĐỎ: còn [1-9][0-9]* cặp chỉ khác giá" "$RA/do.txt"; then grep -E "^ĐỎ: còn [1-9]" "$RA/do.txt" | sed 's/^ĐỎ/đạt (chiều đỏ)/'
else cat "$RA/do.txt"; echo "ĐỎ: chiều đỏ thoát 1 mà không vì cặp chỉ khác giá (mong «còn N cặp chỉ khác giá», N > 0)"; RC=1; fi
echo "== GT6 bật"
dbu $BASE cong-tac doi-gia bat "gt6 e8 bat"
chay_tz $BASE "$F2" "$RA/log-bat.txt" || exit 1
dbu $BASE dem-cap --kiem || RC=1
[ $RC = 0 ] && echo "XANH: chi-so" || echo "ĐỎ: chi-so"
exit $RC
