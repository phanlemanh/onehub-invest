#!/usr/bin/env bash
# man-them.sh — ZC36-AC-6 (E7): thêm lượt của năm lịch mới vào bản chạy do _acceptance/luot-chay-tren-ops/probes/man.sh dung khởi. Chỉ chạm
# cụm PostGIS dùng một lần của bản chạy ấy; chưa có bản chạy thì thoát 2.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
CT="$(cat .acceptance-runs/luot-chay-tren-ops/man/container 2>/dev/null)"
[[ "$CT" == one-invest-db-thu-* ]] || { echo "man-them: chưa có bản chạy, gọi man.sh dung trước" >&2; exit 2; }
CONG="$(docker port "$CT" 5432/tcp | sed -n 's/^127\.0\.0\.1://p' | head -1)"
[[ "$CONG" =~ ^[0-9]+$ && "$CONG" != 5433 ]] || { echo "man-them: không đọc được cổng của cụm dùng một lần" >&2; exit 2; }
DATABASE_URL="postgres://oneinvest:oneinvest@127.0.0.1:$CONG/oneinvest_suite_lco_man" exec node _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/man-them.mjs
