#!/usr/bin/env bash
# vao-db.sh — ZC37 E5 (AC-2, AC-3): bộ LNK trên cụm PostGIS dùng một lần, DB trống từ migration; không chạm DB chung.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
exec bash db/db-thu.sh oneinvest_suite_zc37 --chay-trong node --test --test-reporter=spec pipeline/scripts/lich-nguon-kho-vao-db.test.mjs
