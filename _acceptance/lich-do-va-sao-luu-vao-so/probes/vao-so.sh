#!/usr/bin/env bash
# vao-so.sh — BT31 E5 (AC-3): chạy tệp bọc thật ở 29 cảnh do lịch gọi rồi nạp bằng bộ nạp thật, trên cụm PostGIS dùng một lần, DB trống từ
# migration; không chạm DB chung.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
exec bash db/db-thu.sh oneinvest_suite_bt31 --chay-trong node _acceptance/lich-do-va-sao-luu-vao-so/probes/vao-so.mjs
