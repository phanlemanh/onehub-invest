#!/usr/bin/env bash
# chay.sh — px1-ac10-nhan-tin-trai-tinh E1, E2: chạy đích danh các ca PX1-AC-10 của pipeline/scripts/nap-dvhc-cu.test.mjs trên
# DB của riêng lượt chép từ DB máy thu (db/db-thu.sh --chay), không chạm DB `oneinvest`. Trần giờ (mặc định 900 giây,
# TRAN_GIAY để thử) dừng CẢ CÂY: db-thu.sh chạy trong nhóm tiến trình riêng, quá trần thì TERM cả nhóm (db-thu.sh bẫy TERM,
# dừng node rồi xoá DB của lượt), 30 giây chưa dừng thì KILL nhóm và tự xoá DB `oneinvest_suite_px1a10_<pid>`.
set -euo pipefail
TRAN="${TRAN_GIAY:-900}"
DB_TEN=oneinvest_suite_px1a10
goc="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$goc/pipeline"
echo "root $goc sha $(git -C "$goc" rev-parse HEAD)"
perl -e 'setpgrp(0, 0); exec @ARGV or die "exec: $!\n"' \
  bash ../db/db-thu.sh "$DB_TEN" --chay node --test --test-concurrency=1 --test-name-pattern="PX1-AC-10" \
  scripts/nap-dvhc-cu.test.mjs &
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
  if [ "$giay" -ge "$TRAN" ]; then echo "chay: quá trần ${TRAN} giây — dừng cả cây tiến trình, xoá DB thử của lượt"; dung_cay; exit 124; fi
  sleep 1; giay=$((giay + 1))
done
r=0; wait "$con" || r=$?; exit "$r"
