#!/usr/bin/env bash
# may-thu.sh — E10 (AC-8): đo trên bản chép DB máy thu của riêng lượt (db-thu.sh --chay: chép từ oneinvest, xoá khi xong).
# Không chạy trên DB oneinvest dùng chung. Trên Mac mini lệnh chép cần khoá s4 của đợt — chạy ở M5.
set -uo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$GOC" || exit 2
mkdir -p .acceptance-runs/chi-so-muc-gan
bash db/db-thu.sh oneinvest_suite_dg14_mt --chay node _acceptance/chi-so-muc-gan/probes/may-thu.mjs
