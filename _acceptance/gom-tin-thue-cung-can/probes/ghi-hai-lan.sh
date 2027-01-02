#!/usr/bin/env bash
# E5 (AC-5): hai lượt liền 0 mã đổi, hạng bằng mã trước GT21, gom thuê hỏng thì nhóm bán còn, thiếu cột ảnh thì chỉ mất dấu ảnh.
. "$(dirname "$0")/khung.sh"
ma_goc
xep goc "$X/goc/pipeline/xep-hang-gia.mjs"; v chup "$X/goc.json"
xep mot; v chup "$X/mot.json"; xep hai; v chup "$X/hai.json"
grep -E "nhóm cùng căn|nhóm tin thuê|ảnh để gom" "$X/hai.log"
dat "mã nhóm đổi giữa hai lượt" v so-nhom "$X/mot.json" "$X/hai.json"
dat "gom làm đổi cột hạng" v so-hang "$X/goc.json" "$X/hai.json"
dat "phần gom quá 15 giây" t giay "$X/mot.log" "$X/hai.log" 15000
t xep-nem-thue pipeline/xep-hang-gia.mjs > "$X/nem.log" 2>&1; ma=$?; v chup "$X/nem.json"
dat "gom thuê hỏng làm bước xếp hạng thoát $ma" test $ma = 0
dat "gom thuê hỏng mà không đúng một dòng cảnh báo" test "$(grep -c 'CẢNH BÁO' "$X/nem.log")" = 1
dat "dòng cảnh báo không nói tin thuê" grep -q 'CẢNH BÁO nhóm tin thuê hỏng' "$X/nem.log"
dat "gom thuê hỏng làm đổi nhóm bán" t so-loai sale "$X/hai.json" "$X/nem.json"
dat "gom thuê hỏng mà tin thuê còn mã nhóm" t loai-trong rent_lt
dat "gom thuê hỏng làm đổi hạng" v so-hang "$X/hai.json" "$X/nem.json"
t ban-pha "$X/mot-luu/pipeline" mot-diem-luu || dung "không dựng được bản một điểm lưu"
t xep-nem-thue "$X/mot-luu/pipeline/xep-hang-gia.mjs" > "$X/luu.log" 2>&1 || dung "bản một điểm lưu không chạy"
[ "$(grep -c "CẢNH BÁO" "$X/luu.log")" = 1 ] && grep -q "CẢNH BÁO nhóm tin thuê hỏng" "$X/luu.log" || { grep "CẢNH BÁO" "$X/luu.log"; dung "bản một điểm lưu hỏng ở chỗ khác"; }
v chup "$X/luu.json"
do_ghim "gom bán và thuê chung một điểm lưu" "tin sale đổi mã nhóm" t so-loai sale "$X/hai.json" "$X/luu.json"
node -e 'const f = require("fs"), j = JSON.parse(f.readFileSync(process.argv[1], "utf8")); j.nhom = {}; f.writeFileSync(process.argv[2], JSON.stringify(j))' "$X/hai.json" "$X/trong.json"
t bo-cot-anh || dung "không bỏ được cột ảnh"
CHO_CANH_BAO=1 xep thieu-anh; grep -E "nhóm cùng căn|nhóm tin thuê" "$X/thieu-anh.log"; v chup "$X/thieu-anh.json"
dat "thiếu cột ảnh mà không đúng một dòng cảnh báo" test "$(grep -c 'CẢNH BÁO' "$X/thieu-anh.log")" = 1
dat "dòng cảnh báo không nói về ảnh" grep -q 'CẢNH BÁO không đọc được ảnh' "$X/thieu-anh.log"
dat "thiếu cột ảnh làm mất nhóm bán" t con-cap sale "$X/hai.json" "$X/thieu-anh.json"
dat "thiếu cột ảnh làm đổi hạng" v so-hang "$X/hai.json" "$X/thieu-anh.json"
do_ghim "thiếu cột ảnh mà gom bán cũng hỏng" "cặp tin sale thôi chung nhóm" t con-cap sale "$X/hai.json" "$X/trong.json"
dat "thiếu cột ảnh mà không còn nhóm thuê nào" grep -qE 'nhóm tin thuê: [1-9]' "$X/thieu-anh.log"
v doi-mot-hang "$X/doi.txt" || dung "không đổi được một hạng"
v chup "$X/doi.json"
do_ghim "đổi một hạng" "$(cat "$X/doi.txt")" v so-hang "$X/goc.json" "$X/doi.json"
ket "ghi-hai-lan"
