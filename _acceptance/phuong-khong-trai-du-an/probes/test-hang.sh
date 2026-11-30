#!/usr/bin/env bash
# Lệnh hẹp cho E1–E7 (GS phán 30/11 sau S4 vòng 1 BLOCKED vì `cd pipeline && npm test` cả bộ vượt trần 30′):
# chỉ chạy hai tệp test mà expected của E1–E7 gọi tên, trên DB của riêng lượt (db/db-thu.sh --chay).
#   pipeline/scripts/phuong-khong-trai-du-an.test.mjs — mọi ca PKT-AC-1..8 (E1–E7)
#   pipeline/scripts/phuong-tu-du-an.test.mjs         — E7 «phuong-tu-du-an.test.mjs không sửa» vẫn xanh
# Hồi quy cả bộ pipeline đã có suite pipeline_a/b/that gác. Không chạm DB máy thu.
set -euo pipefail
goc="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$goc/pipeline"
exec perl -e 'alarm shift; exec @ARGV or die' 1200 \
  bash ../db/db-thu.sh oneinvest_suite_pkt --chay node --test --test-concurrency=1 \
  scripts/phuong-khong-trai-du-an.test.mjs scripts/phuong-tu-du-an.test.mjs
