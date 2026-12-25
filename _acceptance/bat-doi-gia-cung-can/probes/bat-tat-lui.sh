#!/usr/bin/env bash
# GT17 E4, E6 (AC-4, AC-6): bật, tắt, bật lại, lùi 176 rồi áp lại. DB A đi trọn chuỗi bằng mã đang chấm; DB B, C là bản nhân lúc bật, chạy chiều đỏ bằng mã PR 842 song song.
# A mang thêm một dòng của trigger 059 cấy trùng giá cũ, giá mới với một lần đổi: phải còn nguyên id và mọi cột sau mỗi lượt.
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
. _acceptance/bat-doi-gia-cung-can/probes/khung.sh
A=oneinvest_gt6_g17a_$$; B=oneinvest_gt6_g17b_$$; C=oneinvest_gt6_g17c_$$
KHONG="gia,gia_m2,goc,truoc,luc"; con() { v $A con-059 "$X/dong.json" || RC=1; }
cay_ma NAY HEAD; cay_ma LOI842 $PR842
db_moi $A; ap $A $M176; bat $A "$NAY" hai-tang bat; nap $A "$NAY" chua-bat
nhan_db $A $B; bat $B "$NAY" doi-gia bat; nap $B "$NAY" bat-b; nhan_db $B $C
v $A cay-059 "$X/bat-b.json" "$X/dong.json" || dung "không cấy được dòng 059"; chup $A chua-bat-cay
( bat $B "$NAY" doi-gia tat; nap $B "$LOI842" do-tat
  do_ghim "tắt bằng mã PR 842" "khác (goc|truoc|luc) [1-9][0-9]* tin: offer_" so_tho chua-bat do-tat --khong $KHONG --lich-su bang
  ap $C $L176; ap $C $M176; nap $C "$LOI842" do-lui
  do_ghim "lùi 176, áp lại, nạp bằng mã PR 842" "khác tập dòng price_change [1-9][0-9]* → [1-9][0-9]* " so_tho bat-b do-lui --lich-su bang
  exit $RC ) > "$X/do.log" 2>&1 & DO=$!
bat $A "$NAY" doi-gia bat; nap $A "$NAY" bat1; con; so "bật ở hai DB ra cùng tin" bat-b bat1 --khong $KHONG
bat $A "$NAY" doi-gia tat; nap $A "$NAY" tat; con; so "tắt so chưa từng bật" chua-bat-cay tat --khong $KHONG --lich-su bang
bat $A "$NAY" doi-gia bat; nap $A "$NAY" bat2; con; so "bật lại so lần bật đầu" bat1 bat2 --khong $KHONG --lich-su bang
ap $A $L176; ap $A $M176; nap $A "$NAY" sau-lui; con; so "lùi 176, áp lại, nạp so trước khi lùi" bat2 sau-lui --khong $KHONG --lich-su bang
wait $DO || RC=1; echo "== chiều đỏ, mã PR 842"; cat "$X/do.log"
ket bat-tat-lui
