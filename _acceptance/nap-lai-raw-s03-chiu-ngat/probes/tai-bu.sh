#!/usr/bin/env bash
# tai-bu.sh — ZC25 AC-6: lệnh tải bù gặp bước nạp hỏng thì dừng, thoát 4, chỉ dòng lệnh nạp lại. Lệnh thật, module tải ảnh thật của
# collector/dist, máy chủ ảnh giả ở localhost, DB dùng một lần. Không gọi nguồn thật, không chạm DB máy thu. Thoát 0 đạt · 1 đỏ.
set -uo pipefail
source "$(dirname "$0")/chung.sh"
lay_cay_cu
(cd collector && npm run build) > "$T/dung" 2>&1 || { tail -20 "$T/dung"; echo "không dựng được collector/dist"; exit 2; }
bash db/db-thu.sh oneinvest_suite_zc25_bu --chay-trong node _acceptance/nap-lai-raw-s03-chiu-ngat/probes/tai-bu.mjs && dat "tải bù" || hong "tải bù"
exit $FAIL
