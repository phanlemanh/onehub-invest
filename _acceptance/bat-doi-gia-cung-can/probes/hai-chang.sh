#!/usr/bin/env bash
# GT17 E11 (AC-9): hai chặng và đường lùi, chạy đúng chuỗi sau nạp của lượt theo lịch.
#   chưa có 176, tắt cả hai: mã đang chấm không đổi gì so mã trước GT6 → 176 → bật hai tầng; lượt đầu bị SIGKILL lúc đang ghi, kho y như trước, chạy lại được → chặng một
#   DB A: tắt hai tầng, so lúc chưa bật; trả bảng phát biểu rồi nạp (lùi trọn, in số còn khác, không phải tiêu chí)
#   DB B song song: chặng hai → tắt đổi giá, so chặng một → bật lại → tắt thẳng hai tầng, so lúc chưa bật
# Chiều đỏ: xoá đường nối của một tin nghỉ; đổi giá một tin ở bản sao.
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
. _acceptance/bat-doi-gia-cung-can/probes/khung.sh
A=oneinvest_gt6_g17a_$$; B=oneinvest_gt6_g17b_$$
MOI="loai,gia,gia_m2,dt,khu,tin_cay,pn,du_an,goc,truoc,luc"; LUI=(--khong $LOI --toi-da $BA --man 2)
cay_ma TRUOC $CU; cay_ma NAY HEAD; db_moi $A
chuoi $A "$TRUOC" ma-cu; chuoi $A "$NAY" ma-nay; so "vừa gộp, chưa có 176, tắt cả hai" ma-cu ma-nay --khong $MOI --lich-su bang
ap $A $M176; chup $A chua-bat; chup_noi $A chua-bat; v $A phat-bieu luu
bat $A "$NAY" hai-tang bat
echo "== ngắt lượt nạp chặng một lúc đang ghi"; DATABASE_URL="$(U $A)" node "$NAY/pipeline/transform-zalo.mjs" > "$X/ngat.log" 2>&1 & NGAT=$!
v $A cho-ghi 900 || RC=1; kill -9 $NGAT 2>/dev/null || { echo "ĐỎ: lượt nạp đã dừng trước khi bị ngắt"; RC=1; }; wait $NGAT 2>/dev/null; v $A cho-ranh 120 || RC=1
chup $A sau-ngat; so "kho sau khi ngắt so trước lượt" chua-bat sau-ngat --khong $MOI --lich-su bang
chuoi $A "$NAY" chang-mot; treo $A chua-bat; chup_noi $A chang-mot; g6 $A treo-do "$X/chua-bat-noi.json" || RC=1
nhan_db $A $B
( bat $B "$NAY" doi-gia bat; chuoi $B "$NAY" chang-hai; treo $B chang-mot; chup_noi $B chang-hai
  bat $B "$NAY" doi-gia tat; chuoi $B "$NAY" tat-doi-gia; treo $B chang-hai; chup_noi $B tat-doi-gia; so "tắt đổi giá so chặng một" chang-mot tat-doi-gia "${LUI[@]}"
  bat $B "$NAY" doi-gia bat; chuoi $B "$NAY" bat-lai; treo $B tat-doi-gia; chup_noi $B bat-lai
  bat $B "$NAY" hai-tang tat; chuoi $B "$NAY" tat-thang; treo $B bat-lai; so "tắt thẳng hai tầng khi đổi giá còn bật, so lúc chưa bật" chua-bat tat-thang "${LUI[@]}"
  exit $RC ) > "$X/b.log" 2>&1 & NHANH=$!
bat $A "$NAY" hai-tang tat; chuoi $A "$NAY" tat-mot; treo $A chang-mot; so "tắt hai tầng từ chặng một, so lúc chưa bật" chua-bat tat-mot "${LUI[@]}"
cp "$X/tat-mot.json" "$X/truoc-pha.json"; ID="$(v $A doi-gia)"; chup $A pha
do_ghim "đổi giá một tin ở bản sao" "^ĐỎ: khác gia 1 tin: ${ID}" so_tho truoc-pha pha "${LUI[@]}"
v $A phat-bieu tra; chuoi $A "$NAY" lui-tron; echo "-- lùi trọn bằng bảng phát biểu đã chép, số còn khác lúc chưa bật (chỉ in)"; so_tho chua-bat lui-tron --khong $MOI
wait $NHANH || RC=1; echo "== chặng hai và hai đường lùi của nó"; cat "$X/b.log"
ket hai-chang
