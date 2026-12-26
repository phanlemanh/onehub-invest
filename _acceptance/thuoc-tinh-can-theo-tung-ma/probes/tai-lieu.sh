#!/usr/bin/env bash
# tai-lieu.sh — E9 (AC-8): ap.md, tài liệu quy ước, pipeline/CLAUDE.md nêu đủ cách áp và luật mới; không lộ tên lần thu. Không DB.
set -euo pipefail
cd "$(dirname "$0")/../../.."
source _acceptance/thuoc-tinh-can-theo-tung-ma/probes/khong-cloud.sh
trap 'rm -rf "$NHA_TRONG"' EXIT
"${KHONG_CLOUD[@]}" node _acceptance/thuoc-tinh-can-theo-tung-ma/probes/tai-lieu.mjs
