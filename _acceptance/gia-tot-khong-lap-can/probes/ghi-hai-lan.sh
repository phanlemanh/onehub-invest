#!/usr/bin/env bash
# E5 (AC-5): hai lượt xếp hạng liền 0 mã đổi; phần gom hỏng thì hạng vẫn đủ, mã trống, một dòng cảnh báo.
. "$(dirname "$0")/khung.sh"
v ap $M189 || dung "không áp được 189"
xep mot; v chup "$X/mot.json"; xep hai; v chup "$X/hai.json"
dat "mã nhóm đổi giữa hai lượt" v so-nhom "$X/mot.json" "$X/hai.json"
dat "mã nhóm sai hình" v hinh-nhom
dat "phần gom quá 10 giây" v giay "$X/mot.log" "$X/hai.log" 10000
v xep-nem pipeline/xep-hang-gia.mjs > "$X/nem.log" 2>&1; ma=$?
v chup "$X/nem.json"
dat "phần gom hỏng làm bước xếp hạng thoát $ma" test $ma = 0
dat "thiếu dòng cảnh báo, hay nhiều hơn một" test "$(grep -c 'CẢNH BÁO nhóm cùng căn hỏng' "$X/nem.log")" = 1
dat "phần gom hỏng làm đổi hạng" v so-hang "$X/hai.json" "$X/nem.json"
dat "phần gom hỏng mà mã nhóm không trống" v nhom-trong
v bo-boc "$X/ban-sao.mjs" || dung "không dựng được bản sao bỏ bọc"
do_ghim "bản sao không bọc phần gom" "current transaction is aborted" v xep-nem "$X/ban-sao.mjs"
ket "ghi-hai-lan"
