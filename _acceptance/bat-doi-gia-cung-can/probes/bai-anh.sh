#!/usr/bin/env bash
# GT17 E13 (AC-10): bài đăng lại đúng bộ ảnh là một tin. Bật gom hai tầng, nạp một lượt, đếm theo tập băm tệp (dem-bo-anh.mjs, không dùng khoá gom).
# Chiều đỏ: mã PR 842 trên DB nhân, chạy song song; dời một bài ảnh sang tin khác, bỏ mọi bài của một người trong bản sao ảnh chụp.
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
. _acceptance/bat-doi-gia-cung-can/probes/khung.sh
A=oneinvest_gt6_g17a_$$; B=oneinvest_gt6_g17b_$$
dem() { DATABASE_URL="$(U "$1")" node $P17/dem-bo-anh.mjs "$X/$2.json" "${@:3}"; }
cay_ma NAY HEAD; cay_ma LOI842 $PR842
db_moi $A; ap $A $M176; bat $A "$NAY" hai-tang bat; nhan_db $A $B
( nap $B "$LOI842" pr842; do_ghim "mã PR 842" "^ĐỎ: [1-9][0-9]* bộ ảnh cùng nhãn nằm ở hai tin trở lên, dư [1-9][0-9]* tin" dem $B pr842 --kiem; exit $RC ) > "$X/do.log" 2>&1 & DO=$!
nap $A "$NAY" nay; dem $A nay --kiem || RC=1
do_ghim "dời một bài sang tin khác" "^ĐỎ: [1-9][0-9]* tin mang hai bộ ảnh \(mong 0\): offer_" dem $A nay --kiem --pha doi-bai
do_ghim "bỏ mọi bài của một người, vế người đăng" "^ĐỎ: 1 người đăng không tra được từ tin \(mong 0\)" dem $A nay --kiem --pha bo-nguoi
do_ghim "bỏ mọi bài của một người, vế bài ảnh" "^ĐỎ: [1-9][0-9]* bài ảnh lượt này đọc được mà không ở tin sống nào" dem $A nay --kiem --pha bo-nguoi
wait $DO || RC=1; echo "== chiều đỏ, mã PR 842"; cat "$X/do.log"
ket bai-anh
