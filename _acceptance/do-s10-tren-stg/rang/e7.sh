#!/bin/bash
# E7 (AC-6) của FR1: khối freshness của bản tin ops-facts. Chạy trên DB của riêng lượt:
#   bash db/db-thu.sh oneinvest_suite_fr1 --chay bash _acceptance/do-s10-tren-stg/rang/e7.sh
# Bước 1 chạy trọn ba tệp của khoá s08l_do; trên máy phát triển, ca chỉ chạy được ở máy thu bị bỏ và được gọi tên (HT35).
# Bước 1 chỉ in dòng đếm và dòng đỏ, nên bước 2 chạy lại riêng các ca mà E7 đòi thấy tên.
set -euo pipefail
cd "$(dirname "$0")/../../.."
node scripts/kiem-ht35.mjs s08l
node --test --test-reporter=spec --test-name-pattern='ON22-AC-2 |FR1-AC-6' pipeline/scripts/ops-facts-so-tong-hop.test.mjs
