#!/usr/bin/env bash
# tai-lieu.sh <ap|quy-uoc> — E9 (AC-7), E10 (AC-8). Không DB.
set -euo pipefail
cd "$(dirname "$0")/../../.."
source _acceptance/bo-phong-ngu-giu-cho/probes/khong-cloud.sh
trap 'rm -rf "$NHA_TRONG"' EXIT
"${KHONG_CLOUD[@]}" node _acceptance/bo-phong-ngu-giu-cho/probes/tai-lieu.mjs "${1:-}"
