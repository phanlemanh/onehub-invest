#!/usr/bin/env bash
# E10 (AC-8): xếp hạng bằng mã trước GT19 rồi bằng mã đang chấm trên cùng bản chép: mọi thứ có sẵn bằng nhau.
. "$(dirname "$0")/khung.sh"
GOC=$(git merge-base origin/main HEAD) || dung "không tìm được gốc nhánh"
# Sau khi gộp, gốc nhánh đã có mã GT19: lùi về ngay trước lúc tệp luật được thêm, không thì so mã với chính nó.
if git cat-file -e "$GOC:pipeline/lib/nhom-cung-can.mjs" 2>/dev/null; then GOC=$(git log --diff-filter=A --format=%H -- pipeline/lib/nhom-cung-can.mjs | tail -1)^; GOC=$(git rev-parse "$GOC") || dung "không tìm được mã trước GT19"; fi
echo "  mã gốc: $GOC"
git archive "$GOC" pipeline | tar -x -C "$X" || dung "không lấy được mã gốc"
ln -s "$PWD/pipeline/node_modules" "$X/pipeline/node_modules"
! grep -q same_home_group "$X/pipeline/xep-hang-gia.mjs" || dung "mã gốc đã có GT19"
v ap $M189 || dung "không áp được 189"
v dong-ho || dung "không đặt được đồng hồ cố định"
cong() { PGOPTIONS="-c search_path=dong_ho,pg_catalog,public,topology" man --cong; }
xep goc "$X/pipeline/xep-hang-gia.mjs"; v chup "$X/goc.json" rong; cong > "$X/goc.cong" || dung "không đếm được cổng Invest"
dat "mã gốc mà có mã nhóm" v nhom-trong
xep moi; v chup "$X/moi.json" rong; cong > "$X/moi.cong" || dung "không đếm được cổng Invest"
grep -q "nhóm cùng căn" "$X/moi.log" || dung "mã đang chấm không gom — phép so không đo được gì"
dat "hạng hay bảng khác đổi" v so-hang "$X/goc.json" "$X/moi.json"
sed 's/^/  /' "$X/moi.cong"; dat "số trên cổng Invest đổi" cmp "$X/goc.cong" "$X/moi.cong"
v doi-mot-hang "$X/doi.txt" || dung "không đổi được một hạng"
v chup "$X/doi.json" rong
do_ghim "đổi một hạng" "$(cat "$X/doi.txt")" v so-hang "$X/goc.json" "$X/doi.json"
ket "khong-dung"
