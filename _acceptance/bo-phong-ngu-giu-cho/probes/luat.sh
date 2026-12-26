#!/usr/bin/env bash
# luat.sh — E1 (AC-1): luật phòng ngủ S16 trên mọi mã kiểu nhà, so bảy trường còn lại với bản luật ở commit gốc. Không DB.
set -euo pipefail
cd "$(dirname "$0")/../../.."
source _acceptance/bo-phong-ngu-giu-cho/probes/khong-cloud.sh
trap 'rm -rf "$NHA_TRONG"' EXIT
"${KHONG_CLOUD[@]}" node _acceptance/bo-phong-ngu-giu-cho/probes/luat.mjs
"${KHONG_CLOUD[@]}" node --test --test-reporter=spec pipeline/tests/thuoc-tinh-can-s16.test.mjs pipeline/tests/thuoc-tinh-can-chuan.test.mjs
