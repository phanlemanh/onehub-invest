#!/usr/bin/env bash
# ba-ben.sh — E7 (AC-7): trên bản chép DB máy thu của riêng lượt (db-thu.sh --chay, xoá khi xong) đã áp 146, so từng tin ba bên.
set -uo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$GOC" || exit 2
bash db/db-thu.sh oneinvest_suite_b1_bb --chay node --import "$GOC/app/node_modules/tsx/dist/loader.mjs" _acceptance/bac-b1-chi-khu-cap-phuong/probes/ba-ben.mjs
