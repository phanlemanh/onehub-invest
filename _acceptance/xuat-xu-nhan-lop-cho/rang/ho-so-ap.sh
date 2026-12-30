#!/usr/bin/env bash
# ho-so-ap.sh: chạy nguyên văn các khối lệnh của ap-may-thu.md trên cụm dùng một lần (E11). Bảng nhãn chép từ bản DB máy thu ở M5, nguồn chỉ được đọc.
# Thoát 0 đạt · 1 đỏ · 2 thiếu tệp rút gọn hay không có bản DB để đọc.
set -uo pipefail
goc=$(cd "$(dirname "$0")/../../.." && pwd) || exit 2
export NB2_TEP_RUT_GON="${NB2_TEP_RUT_GON:-$HOME/.local/share/onehub/nb2/xuat-xu-rut-gon.csv}"
[ -f "$NB2_TEP_RUT_GON" ] || { echo "ho-so-ap: không thấy tệp rút gọn" >&2; exit 2; }
vai="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}"
NB2_NGUON="${DB_THU_NGUON:-}"
[ -n "$NB2_NGUON" ] || NB2_NGUON=$(sed -nE 's/^(export[[:space:]]+)?DB_THU_NGUON=//p' "$vai" 2>/dev/null | tail -1 | tr -d "\"' \r")
export NB2_NGUON="${NB2_NGUON:-oneinvest}"
[ "$(docker inspect -f '{{.State.Running}}' one-invest-db 2>/dev/null || true)" = true ] || { echo "ho-so-ap: không có bản DB để đọc" >&2; exit 2; }
unset DATABASE_URL
bash "$goc/db/db-thu.sh" oneinvest_suite_nb2ap --chay-trong node "$goc/_acceptance/xuat-xu-nhan-lop-cho/rang/ho-so-ap.mjs"
