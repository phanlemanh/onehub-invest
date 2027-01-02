#!/usr/bin/env bash
# chay.sh <tre|quen|nhanh|bon-tep> — phép đo trên Postgres THẬT, cụm dùng một lần (db/db-thu.sh --chay-trong), chỉ ở máy phát triển (M5).
# Khung DB thử được trỏ sang cụm ấy bằng DBV_PG_SERVER: thiếu nó thì db-thu-dbv.mjs dùng cụm chung :5433.
# Mã: 0 đạt · 1 hỏng · 2 sai cách dùng hay không dựng được · 75 sai máy.
set -uo pipefail
case "${1:-}" in tre|quen|nhanh|bon-tep) ;; *) echo "cách dùng: chay.sh tre|quen|nhanh|bon-tep" >&2; exit 2;; esac
cd "$(dirname "$0")/../../.." || exit 2
vai=$(node --input-type=module -e 'import { vaiMay } from "./scripts/lib/vai-may.mjs"; console.log(vaiMay())')
[ "$vai" = may-phat-trien ] || { echo "chay: vai máy «${vai}», chỉ chạy ở máy phát triển" >&2; exit 75; }
if [ "$1" = bon-tep ]; then lenh=(bash _acceptance/xoa-db-thu-cho-dong-ket-noi/probes/bon-tep.sh); else lenh=(node _acceptance/xoa-db-thu-cho-dong-ket-noi/probes/that.mjs "$1"); fi
exec bash db/db-thu.sh "oneinvest_suite_ht134_${1//-/_}" --chay-trong bash -c 'export DBV_PG_SERVER="${DATABASE_URL%/*}"; exec "$@"' _ "${lenh[@]}"
