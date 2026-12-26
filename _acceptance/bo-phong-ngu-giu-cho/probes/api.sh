#!/usr/bin/env bash
# api.sh — E6 (AC-5): route thật của data-api trước và sau khi rút, trên cụm PostGIS dùng một lần.
set -euo pipefail
cd "$(dirname "$0")/../../../data-api"
source ../_acceptance/bo-phong-ngu-giu-cho/probes/khong-cloud.sh
trap 'rm -rf "$NHA_TRONG"' EXIT
bash ../db/db-thu.sh oneinvest_suite_da84_api --chay-trong "${KHONG_CLOUD[@]}" node --import tsx ../_acceptance/bo-phong-ngu-giu-cho/probes/api.mts
