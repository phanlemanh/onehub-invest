#!/usr/bin/env bash
# tai-lieu.sh — HT85 E10 (AC-10): tờ áp đủ mục, lệnh trong đó chạy được, không nêu tên nguồn thật hay khoá. Thoát 0 đạt · 1 thiếu · 3 không đọc được sổ nguồn.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL
exec node _acceptance/bat-lai-dong-bo-tang-dan/probes/tai-lieu.mjs
