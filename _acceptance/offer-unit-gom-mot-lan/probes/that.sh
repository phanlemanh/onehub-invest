#!/usr/bin/env bash
# that.sh — phép đo trên bản chép DB máy thu (E2 view, E3 so-600, E4 toc-do, E5 noi-doc). Chạy ở M5, không chạy trên Mac mini.
#   DATABASE_URL=postgres://…/oneinvest_suite_<tên> bash _acceptance/offer-unit-gom-mot-lan/probes/that.sh view|so-600|noi-doc|toc-do
# Chỉ nhận DATABASE_URL trỏ bản chép oneinvest_suite_*; không thì mã 2. Mã thoát: 0 đạt · 1 đỏ · 2 không đủ điều kiện đo.
set -euo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
u="${DATABASE_URL:-}"; u="${u%%\?*}"
[[ "$u" =~ /oneinvest_suite_[a-z0-9_]+$ ]] || { echo "that.sh: DATABASE_URL phải trỏ bản chép oneinvest_suite_* (nhận «${u##*@}»)"; exit 2; }
case "${1:-}" in view|so-600|noi-doc|toc-do) ;; *) echo "that.sh: cần view | so-600 | noi-doc | toc-do"; exit 2 ;; esac
exec node "$GOC/_acceptance/offer-unit-gom-mot-lan/probes/that.mjs" "$1"
