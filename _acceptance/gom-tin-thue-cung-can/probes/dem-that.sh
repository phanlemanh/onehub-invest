#!/usr/bin/env bash
# E3 (AC-3): dòng trên tin ở mục Thuê và Bán theo câu của màn; 0 dòng lặp có bằng chứng và 0 cặp trái nhau theo phép đếm viết riêng.
. "$(dirname "$0")/khung.sh"
[ -z "${GT21_BAI_DOC:-}" ] || { ma_goc; xep goc "$X/goc/pipeline/xep-hang-gia.mjs"; v chup "$X/goc.json"; } # nhóm theo luật GT19, để biết nhóm bán nào có tin mới vào
xep mot; grep -E "nhóm cùng căn|nhóm tin thuê|ảnh để gom" "$X/mot.log"
dat "số trên màn ngoài khoảng" dem 90.9 96.9 70.2 76.2
dat "còn dòng lặp có bằng chứng, có cặp trái nhau trong nhóm, hay lượt này khác bảng đọc tay" lap --ghi-luot
# Bài cho hai người đọc tay (E4) phải ra từ đúng DB vừa đếm.
if [ -n "${GT21_BAI_DOC:-}" ]; then
  node $P19/kiem-nhom.mjs --ghi-luot && node $P19/doc-tay.mjs --xuat "$GT21_BAI_DOC/gt19" || dung "không xuất được bài đọc tay của GT19"
  dat "không xuất được bài đọc tay" node $P/doc-tay.mjs --xuat "$GT21_BAI_DOC" "$X/goc.json"
fi
t ban-pha "$X/bo-anh/pipeline" bo-anh || dung "không dựng được bản bỏ dấu ảnh"
xep bo-anh "$X/bo-anh/pipeline/xep-hang-gia.mjs"
do_ghim "hàm gom bỏ dấu ảnh" "ĐỎ: ([2-9][0-9]|[1-9][0-9]{2,}) dòng lặp thuê" lap
xep lai
t cay-trai "$X/cay.txt" "cho thuê S9.0812" "cho thuê S9.1015" || dung "không cấy được cặp trái mã"
do_ghim "cấy hai tin trái mã căn vào một nhóm" "$(cat "$X/cay.txt")" lap
xep lai2
t cay-trai "$X/cay.txt" "mã ZZZ12345 cho thuê S5.0812" "mã ZZZ12345 cho thuê S5.0912" || dung "không cấy được cặp chung mã môi giới"
do_ghim "cấy hai tin chung mã môi giới mà khác căn" "$(cat "$X/cay.txt")" lap
ket "dem-that"
