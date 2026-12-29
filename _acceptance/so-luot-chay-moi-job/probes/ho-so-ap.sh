#!/usr/bin/env bash
# ho-so-ap.sh — BT6 E11 (AC-8): lệnh sao lưu, áp, lùi ghi trong ap-may-thu.md chạy được nguyên văn. Cụm PostGIS dùng một lần.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
exec bash db/db-thu.sh oneinvest_suite_slmap --chay-trong node _acceptance/so-luot-chay-moi-job/probes/ho-so-ap.mjs
