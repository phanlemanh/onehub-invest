#!/usr/bin/env bash
# Lệnh hẹp cho E1–E7 (GS phán 30/11 sau S4 vòng 1 BLOCKED vì `cd pipeline && npm test` cả bộ vượt trần 30′):
# chỉ chạy hai tệp test mà expected của E1–E7 gọi tên, trên DB của riêng lượt (db/db-thu.sh --chay).
#   pipeline/scripts/phuong-khong-trai-du-an.test.mjs — mọi ca PKT-AC-1..8 (E1–E7)
#   pipeline/scripts/phuong-tu-du-an.test.mjs         — E7 «phuong-tu-du-an.test.mjs không sửa» vẫn xanh
# Hồi quy cả bộ pipeline đã có suite pipeline_a/b/that gác. Không chạm DB máy thu.
# Trần giờ (mặc định 1200 giây, TRAN_GIAY để thử) dừng CẢ CÂY: db-thu.sh chạy trong nhóm tiến trình riêng, quá trần thì TERM
# cả nhóm (db-thu.sh bẫy TERM, dừng node rồi xoá DB của lượt), 30 giây chưa dừng thì KILL nhóm và tự xoá DB
# `oneinvest_suite_pkt_<pid>`. Bản trước dùng `perl alarm` chỉ giết vỏ bash: node test mồ côi, DB thử còn lại
# (finding S4 vòng 2, GS 30/11). Lệnh này bị TERM/INT thì dọn cùng cách.
set -euo pipefail
TRAN="${TRAN_GIAY:-1200}"
DB_TEN=oneinvest_suite_pkt
goc="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$goc/pipeline"
perl -e 'setpgrp(0, 0); exec @ARGV or die "exec: $!\n"' \
  bash ../db/db-thu.sh "$DB_TEN" --chay node --test --test-concurrency=1 \
  scripts/phuong-khong-trai-du-an.test.mjs scripts/phuong-tu-du-an.test.mjs &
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
