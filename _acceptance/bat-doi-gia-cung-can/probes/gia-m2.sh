#!/usr/bin/env bash
# GT17 E1 (AC-1, AC-2): giá/m² người rao viết được giữ. Một DB thử, hai tầng bật, đổi giá tắt, ba lượt nạp nối tiếp: mã trước GT6, mã đang chấm, mã PR 842.
# So với mã trước GT6 trên tin có chữ: giá, loại, tập bài, độ tin cậy, tập dòng lịch sử 0 khác; giá/m² chỉ khác ở tin có thêm diện tích (phải có tin như vậy).
# Chiều đỏ: cùng phép so với mã PR 842 thoát 1, ghim số tin lệch.
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
. _acceptance/bat-doi-gia-cung-can/probes/khung.sh
A=oneinvest_gt6_g17a_$$
cay_ma TRUOC $CU; cay_ma NAY HEAD; cay_ma LOI842 $PR842
db_moi $A; ap $A $M176; bat $A "$NAY" hai-tang bat
nap $A "$TRUOC" truoc; nap $A "$NAY" nay; nap $A "$LOI842" pr842
LUAT=(--khong loai,gia,tin_cay --gia-m2-theo-dt --chi-chu --lich-su bang)
so "mã đang chấm so mã trước GT6, tin có chữ" truoc nay "${LUAT[@]}"
khong_qua_tran nay
do_ghim "mã PR 842" "khác gia_m2 mà cùng diện tích [1-9][0-9]* tin: offer_" so_tho truoc pr842 "${LUAT[@]}"
ket gia-m2
