#!/usr/bin/env bash
# khop-cu.sh — E2 (AC-1): lớp lần đăng ra đúng cặp ảnh → chữ như luật PL28 (ganBaiAnh) trên bản chép DB máy thu.
# Xanh: số cặp so > 0, lệch 0. Chiều đỏ: bên ganBaiAnh chạy cửa sổ 60 s → lệch > 0, thoát 1, ghim post_id.
# Chạm DB (chỉ đọc, trên DB thử): chạy trên M5 (soát) hoặc khi giữ s4.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
P=_acceptance/lop-bai-dang-chung/probes
. $P/dung-thu.sh
DB=oneinvest_gt2_kc
trap 'xoa_thu $DB' EXIT
dung_thu $DB || exit 1
export DATABASE_URL; DATABASE_URL=$(url_thu $DB)
node $P/khop-cu.mjs || { echo "ĐỎ: lanDang lệch ganBaiAnh (hay không cặp nào để so)"; exit 1; }
echo "== chiều đỏ: cửa sổ 60 s một bên"
o=$(node $P/khop-cu.mjs --cua-so-mot-ben 60); rc=$?; echo "$o"
[ $rc = 1 ] || { echo "ĐỎ: đột biến cửa sổ không làm lệch (thoát $rc) — phép so không phân biệt"; exit 1; }
grep -q 'post_id đầu [0-9A-Za-z_-]' <<<"$o" || { echo "ĐỎ: chiều đỏ không ghim post_id"; exit 1; }
echo "E2 xanh · chiều đỏ đúng"
