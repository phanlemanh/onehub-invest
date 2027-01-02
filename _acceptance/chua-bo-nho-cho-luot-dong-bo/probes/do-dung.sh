#!/usr/bin/env bash
# do-dung.sh — HT130 E4: số `giu` của dòng BO NHO so với mức sống thật, trên mô hình một phần mười. Không DB, không cloud. Khoảng một phút.
# Thoát 0 mọi cặp trong khoảng và chiều đỏ thấy được · 1 lệch.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset NODE_OPTIONS CLOUD_SYNC_HEAP_MB
exec node _acceptance/chua-bo-nho-cho-luot-dong-bo/probes/do-dung.mjs
