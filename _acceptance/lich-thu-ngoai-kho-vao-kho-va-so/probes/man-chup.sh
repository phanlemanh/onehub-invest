#!/usr/bin/env bash
# man-chup.sh — ZC37-AC-4 (E9): chụp năm khung trang Thu thập trên cụm PostGIS dùng một lần, chạy trọn trên một máy (M5). Không chạm DB máy thu.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
command -v playwright-cli >/dev/null || { echo "man-chup: thiếu playwright-cli" >&2; exit 2; }
exec bash db/db-thu.sh oneinvest_suite_lco_man --chay-trong node _acceptance/lich-thu-ngoai-kho-vao-kho-va-so/probes/man-chup.mjs
