#!/usr/bin/env bash
# luong.sh [--giu-chay [--so-rong] | --chup]: HT95 E1, E2, E3, E12. Dựng bản sản xuất của cây đang chấm và của cây không che (chính cây ấy, hàm che
# trả nguyên chữ) trên một cụm PostGIS dùng một lần; không chạm DB máy thu, chỉ ghi vào .acceptance-runs/. In bốn dòng che, cloud, toc-do, luu.
# --giu-chay: chỉ dựng cây đang chấm rồi giữ máy chủ chạy tới khi bị ngắt; --chup: dựng cây đang chấm, chụp chín ảnh của E10, E13, E14 rồi dừng.
# Thoát 0 đạt · 1 có phép trượt · 2 không đo được · 3 phép đo rỗng.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
case "$*" in ""|--giu-chay|"--giu-chay --so-rong"|--chup) ;; *) echo "cách dùng: luong.sh [--giu-chay [--so-rong] | --chup]" >&2; exit 2;; esac
command -v playwright-cli >/dev/null || { echo "luong: KHÔNG ĐO ĐƯỢC — thiếu playwright-cli" >&2; exit 2; }
[ -d app/node_modules/next ] || { echo "luong: KHÔNG ĐO ĐƯỢC — app/node_modules chưa cài" >&2; exit 2; }
node --test _acceptance/che-ten-nguon-trong-chu-bai/rang/luat-do.test.mjs >/dev/null || { echo "luong: PHÉP ĐO RỖNG — luat-do.test.mjs đỏ" >&2; exit 3; }
exec bash db/db-thu.sh oneinvest_suite_ht95 --chay-trong node _acceptance/che-ten-nguon-trong-chu-bai/rang/luong.mjs "$@"
