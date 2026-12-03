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
# Trần giờ (mặc định 1500 giây, TRAN_GIAY để thử) dừng CẢ CÂY: db-thu.sh chạy trong nhóm tiến trình riêng, quá trần thì TERM
# cả nhóm (db-thu.sh bẫy TERM, dừng node rồi xoá DB của lượt), 30 giây chưa dừng thì KILL nhóm và tự xoá DB
# `oneinvest_suite_cg16_hang_<pid>`. Bản trước dùng `perl alarm` chỉ giết vỏ bash: node test mồ côi, DB thử còn lại
# (finding DV5 vòng 2, GS 30/11). Lệnh này bị TERM/INT thì dọn cùng cách.
set -euo pipefail
TRAN="${TRAN_GIAY:-1500}"
DB_TEN=oneinvest_suite_cg16_hang
goc="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$goc/pipeline"
perl -e 'setpgrp(0, 0); exec @ARGV or die "exec: $!\n"' \
  bash ../db/db-thu.sh "$DB_TEN" --chay node --test --test-concurrency=1 \
  scripts/khoang-gia-suy-ra.test.mjs scripts/hang-gia.test.mjs scripts/gia-tot-du-an.test.mjs scripts/do-lech-s03-s06.test.mjs sync-cloud.test.mjs &
con=$!
dung_cay() {
  kill -TERM -- "-$con" 2>/dev/null || true
  for _ in $(seq 1 30); do kill -0 "$con" 2>/dev/null || break; sleep 1; done
  kill -KILL -- "-$con" 2>/dev/null || true
  docker exec -i -e PGPASSWORD=oneinvest one-invest-db dropdb -U oneinvest -h localhost --force --if-exists "${DB_TEN}_$con" >/dev/null 2>&1 || true
}
trap 'dung_cay; exit 143' TERM
trap 'dung_cay; exit 130' INT
giay=0
while kill -0 "$con" 2>/dev/null; do
  if [ "$giay" -ge "$TRAN" ]; then
    echo "test-hang: quá trần ${TRAN} giây — dừng cả cây tiến trình, xoá DB thử của lượt"
    dung_cay
    exit 124
  fi
  sleep 1; giay=$((giay + 1))
done
r=0
wait "$con" || r=$?
exit "$r"
