#!/usr/bin/env bash
# vao-so.sh — ZC36 E5 (AC-4): vao-so.mjs trên cụm PostGIS dùng một lần, DB trống từ migration; không chạm DB chung.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
exec bash db/db-thu.sh oneinvest_suite_zc36 --chay-trong node _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/vao-so.mjs
