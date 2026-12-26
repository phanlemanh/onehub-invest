#!/usr/bin/env bash
# tai-lieu.sh — HT98 E8 (AC-7): ap.md đủ năm mục và các câu buộc phải có; số ở mục 2 khớp đầu ra gốc của lượt chạy thử. Không DB, không mạng.
set -euo pipefail
cd "$(dirname "$0")/../../.."
exec node _acceptance/do-xa-cu-nhanh/probes/tai-lieu.mjs
