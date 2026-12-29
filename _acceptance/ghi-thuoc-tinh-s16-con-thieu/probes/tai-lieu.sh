#!/usr/bin/env bash
# tai-lieu.sh — E10 (AC-9): ap.md đủ năm mục, lệnh áp, câu lùi, mục kiểm sau; không lộ tên lần thu. Không DB.
set -euo pipefail
cd "$(dirname "$0")/../../.."
source _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/khong-cloud.sh
trap 'rm -rf "$NHA_TRONG"' EXIT
"${KHONG_CLOUD[@]}" node _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/tai-lieu.mjs
