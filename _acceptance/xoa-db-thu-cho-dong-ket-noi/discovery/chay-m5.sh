#!/usr/bin/env bash
# chay-m5.sh — HT134: chạy tai-hien.mjs trên cụm dùng một lần, CHỈ ở máy vai may-phat-trien. Lệnh bọc máy phụ rơi về máy thu khi M5
# hỏng; ở đó script này thoát 75 trước khi dựng container nào. Tải 1 phút từ 9 trở lên thì chờ tối đa 3 phút rồi thoát 75.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
vai=$(node --input-type=module -e 'import * as v from "./scripts/lib/vai-may.mjs"; const f = v.docVaiMay ?? v.vaiMay ?? v.docVai; console.log(f ? f() : "khong-ro")')
[ "$vai" = "may-phat-trien" ] || { echo "chay-m5: vai máy «${vai}», không phải máy phát triển — không chạy"; exit 75; }
tai() { sysctl -n vm.loadavg | tr -d '{}' | awk '{print $1}'; }
for _ in $(seq 1 12); do t=$(tai); awk -v t="$t" 'BEGIN{exit !(t<9)}' && break; t=""; sleep 15; done
[ -n "$t" ] || { echo "chay-m5: tải 1 phút vẫn từ 9 — không chạy"; exit 75; }
echo "chay-m5: tải 1 phút $t · $(date -u +%FT%TZ) · $(git rev-parse --short HEAD)"
bash db/db-thu.sh oneinvest_suite_ht134 --chay-trong node _acceptance/xoa-db-thu-cho-dong-ket-noi/discovery/tai-hien.mjs; ma=$?
echo "chay-m5: mã $ma · tải cuối $(tai) · $(date -u +%FT%TZ)"; exit $ma
