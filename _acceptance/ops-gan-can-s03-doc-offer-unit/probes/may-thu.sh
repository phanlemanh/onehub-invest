#!/usr/bin/env bash
# may-thu.sh — hồ sơ ops-gan-can-s03-doc-offer-unit, E6: chạy may-thu.mjs trên bản chép dữ liệu thật của riêng lượt (db/db-thu.sh
# oneinvest_suite_on26_that --chay — chép từ DB máy thu, xoá khi xong). Trên Mac mini cần khoá s4 của đợt. Chiều đỏ: ON26_SQL_DO=1.
set -euo pipefail
GOC="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$GOC/pipeline"
exec bash ../db/db-thu.sh oneinvest_suite_on26_that --chay node "$GOC/_acceptance/ops-gan-can-s03-doc-offer-unit/probes/may-thu.mjs"
