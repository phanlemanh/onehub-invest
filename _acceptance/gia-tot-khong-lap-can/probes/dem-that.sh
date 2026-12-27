#!/usr/bin/env bash
# E3 (AC-3): số tin, số dòng trên dữ liệu thật, và 0 cặp trái nhau trong mọi nhóm theo phép đếm viết riêng.
. "$(dirname "$0")/khung.sh"
v ap $M189 || dung "không áp được 189"
xep mot; grep "nhóm cùng căn" "$X/mot.log"
dat "số trên màn ngoài khoảng" man --ti-le 72.6 78.6
dat "có cặp trái nhau trong nhóm" node $P/kiem-nhom.mjs --ghi-luot
# Bài cho hai người đọc tay (E4) phải ra từ đúng DB vừa đếm.
[ -z "${GT19_BAI_DOC:-}" ] || dat "không xuất được bài đọc tay" node $P/doc-tay.mjs --xuat "$GT19_BAI_DOC"
v cay-trai "$X/cay.txt" || dung "không cấy được cặp trái mã căn"
do_ghim "cấy hai tin trái mã căn vào một nhóm" "$(cat "$X/cay.txt")" node $P/kiem-nhom.mjs
ket "dem-that"
