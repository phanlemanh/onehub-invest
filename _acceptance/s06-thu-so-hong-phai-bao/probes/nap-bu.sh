#!/usr/bin/env bash
# nap-bu.sh — ZC40-AC-3 trên cụm PostGIS dùng một lần; phần đo ở nap-bu.mjs.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
exec bash db/db-thu.sh oneinvest_suite_zc40_nap --chay-trong node _acceptance/s06-thu-so-hong-phai-bao/probes/nap-bu.mjs
