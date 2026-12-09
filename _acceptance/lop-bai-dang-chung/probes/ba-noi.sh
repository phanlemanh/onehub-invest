#!/usr/bin/env bash
# ba-noi.sh — E10 (AC-8): ba nơi đọc cùng lớp lần đăng, đo bằng pipeline/do-lan-dang.mjs trên đầu ra đã ghi của bản chép DB máy thu.
#   transform-media của nhánh ghi bảng media → lát gắn nhãn mới ghép bằng label-ghep (luat lan-dang@1) + lát cũ khuôn trước GT2
#   → do-lan-dang thoát 0, số so > 0 ở cả ba nơi, lát cũ in riêng.
#   Chiều đỏ: bản tạm cấy cửa sổ 60 s vào lời gọi lanDang của transform-media, ghi lại bảng media → do-lan-dang thoát 1,
#   ghim «transform» và post_id đầu tiên.
# Chạm DB (ghi trên DB thử): chạy trên M5 (soát) hoặc khi giữ s4.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
P=_acceptance/lop-bai-dang-chung/probes
. $P/dung-thu.sh; . $P/ban-tam.sh
DB=oneinvest_gt2_bn
DOT=$(ban_tam HEAD) || exit 1
trap 'rm -rf "$DOT"; xoa_thu $DB' EXIT
dung_thu $DB || exit 1
export DATABASE_URL; DATABASE_URL=$(url_thu $DB)
node pipeline/transform-media.mjs S03 || { echo "ĐỎ: transform-media của nhánh lỗi"; exit 1; }
d=$(node $P/gan-nhan.mjs dung) || exit 1; echo "$d"
# Vòng 6 (phát hiện E10 vòng 5): lát cũ phải có ảnh album thật, và phải khác lớp (đối chứng dương cho «không tính lệch»).
grep -q 'gt2-cu [1-9][0-9]* thẻ ([1-9][0-9]* lần đăng album)' <<<"$d" || { echo "ĐỎ: lát cũ không có lần đăng album nào — ca «lát cũ có ảnh album» không dựng được"; exit 1; }
node pipeline/label-ghep.mjs --lat gt2-moi >/dev/null || { echo "ĐỎ: label-ghep lát mới lỗi"; exit 1; }
o=$(node pipeline/do-lan-dang.mjs 2>&1); rc=$?; echo "$o"
[ $rc = 0 ] || { echo "ĐỎ: do-lan-dang thoát $rc trên đầu ra của nhánh"; exit 1; }
for noi in "transform: [1-9][0-9]* tin" "doc-anh: [1-9][0-9]* bài" "gan-nhan: [1-9][0-9]* thẻ" "lát cũ không luat: [1-9][0-9]* thẻ, [1-9][0-9]* khác lớp"; do
  grep -q "$noi" <<<"$o" || { echo "ĐỎ: không có số so > 0 ở «${noi%%:*}» — phép đo rỗng"; exit 1; }
done
echo "== chiều đỏ: transform-media gọi lanDang với cửa sổ 60 s"
F="$DOT/pipeline/transform-media.mjs"
sed -i '' 's/capAnhChu(lanDang(posts))/capAnhChu(lanDang(posts, { cuaSoGiay: 60 }))/' "$F"
grep -q 'lanDang(posts, { cuaSoGiay: 60 })' "$F" || { echo "ĐỎ: không cấy được đột biến"; exit 1; }
node "$F" S03 || { echo "ĐỎ: transform-media bản đột biến lỗi"; exit 1; }
o=$(node pipeline/do-lan-dang.mjs 2>&1); rc=$?; echo "$o" | tail -3
[ $rc = 1 ] || { echo "ĐỎ: do-lan-dang không bắt được transform lệch (thoát $rc)"; exit 1; }
grep -q 'lệch ở transform — đầu tiên post_id [0-9A-Za-z_-]' <<<"$o" || { echo "ĐỎ: thông điệp không ghim transform + post_id"; exit 1; }
echo "E10 xanh · chiều đỏ đúng"
