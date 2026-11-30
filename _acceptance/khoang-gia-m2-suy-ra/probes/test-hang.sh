#!/usr/bin/env bash
# Lệnh hẹp cho E13 (S4 vòng 2 BLOCKED: `cd pipeline && npm test` cả bộ bị cắt ở trần 90′, cùng lỗi DV5 vòng 1 — GS phán 30/11
# cho DV5, áp cùng cách ở đây): chỉ chạy các tệp trong `npm test` của pipeline có đọc offer_price_rank hay project_area_band,
# trên DB của riêng lượt (db/db-thu.sh --chay).
#   scripts/khoang-gia-suy-ra.test.mjs — CG16 (bước 425, bảng 121)
#   scripts/hang-gia.test.mjs          — CG9 (offer_price_rank, 420)
#   scripts/gia-tot-du-an.test.mjs     — CG10 (project_area_band, nhãn giá tốt theo dự án)
#   scripts/do-lech-s03-s06.test.mjs   — CG15 (đọc offer_price_rank)
#   sync-cloud.test.mjs                — đường đồng bộ đọc hai bảng
# Hồi quy cả bộ pipeline đã có suite pipeline_a/b/that gác. Không chạm DB máy thu.
set -euo pipefail
goc="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$goc/pipeline"
exec perl -e 'alarm shift; exec @ARGV or die' 1500 \
  bash ../db/db-thu.sh oneinvest_suite_cg16_hang --chay node --test --test-concurrency=1 \
  scripts/khoang-gia-suy-ra.test.mjs scripts/hang-gia.test.mjs scripts/gia-tot-du-an.test.mjs scripts/do-lech-s03-s06.test.mjs sync-cloud.test.mjs
