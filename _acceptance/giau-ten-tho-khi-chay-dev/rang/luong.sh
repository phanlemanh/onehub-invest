#!/usr/bin/env bash
# luong.sh <phat-trien|san-xuat>: HT94 AC-1, AC-2, AC-6 (phát triển) và AC-5 (sản xuất). Chạy mã trước vòng (dd32358ba) và mã đang có, mỗi bản
# trong một thư mục tạm, trên cùng một cụm PostGIS dùng một lần; không chạm DB máy thu, không ghi vào worktree ngoài .acceptance-runs/.
# Thoát 0 đạt · 1 có lượt trượt · 2 không đo được · 3 phép đo rỗng.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
[[ "${1:-}" == phat-trien || "${1:-}" == san-xuat ]] || { echo "cách dùng: luong.sh <phat-trien|san-xuat>" >&2; exit 2; }
command -v playwright-cli >/dev/null || { echo "luong: KHÔNG ĐO ĐƯỢC — thiếu playwright-cli" >&2; exit 2; }
[ -d app/node_modules/next ] || { echo "luong: KHÔNG ĐO ĐƯỢC — app/node_modules chưa cài" >&2; exit 2; }
exec bash db/db-thu.sh oneinvest_suite_ht94 --chay-trong node _acceptance/giau-ten-tho-khi-chay-dev/rang/luong.mjs "$1"
