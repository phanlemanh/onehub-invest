#!/usr/bin/env bash
# luot-thuong.sh — ZC25 AC-7: lượt 15 phút và lượt 00:00 bình thường không đổi gì, không chậm đi quá 10%. DB dùng một lần.
set -uo pipefail
source "$(dirname "$0")/chung.sh"
lay_cay_cu
bash db/db-thu.sh oneinvest_suite_zc25_thuong --chay-trong node _acceptance/nap-lai-raw-s03-chiu-ngat/probes/luot-thuong.mjs && dat "lượt thường" || hong "lượt thường"
exit $FAIL
