#!/usr/bin/env bash
# ho-so-ap.sh — BT7 E12 (AC-9): lệnh sao lưu, áp, bật, kiểm, lùi ghi trong ap-may-thu.md chạy được nguyên văn. Cụm PostGIS dùng một lần.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
exec bash db/db-thu.sh oneinvest_suite_hvbap --chay-trong node _acceptance/hang-viec-chay-bong-s06/probes/ho-so-ap.mjs
