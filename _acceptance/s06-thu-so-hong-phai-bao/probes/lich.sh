#!/usr/bin/env bash
# lich.sh loai | giu-nguyen — ZC40-AC-1, ZC40-AC-4 trên cụm PostGIS dùng một lần; phần đo ở lich.mjs.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
case "${1:-}" in loai|giu-nguyen) ;; *) echo "lich.sh loai | giu-nguyen" >&2; exit 2 ;; esac
exec bash db/db-thu.sh oneinvest_suite_zc40_lich --chay-trong node _acceptance/s06-thu-so-hong-phai-bao/probes/lich.mjs "$1"
