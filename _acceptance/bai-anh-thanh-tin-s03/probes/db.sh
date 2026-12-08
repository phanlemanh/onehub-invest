#!/usr/bin/env bash
# db.sh GT9-AC-<n> — GT9 Task 4 bước 1: chạy đúng các ca của một tiêu chí, không ca nào khớp thì thoát 1.
# AC-3 là ma trận hàm thuần (pipeline/lib/bai-anh-thanh-tin.test.mjs, không cần DB). Mọi AC khác chạy ca itest trên DB của
# riêng lượt chép từ bản mẫu (db/db-thu.sh oneinvest_suite_gt9 --chay): bản chép giữ khuôn DB thật mà ca cần (stg_zalo_posts,
# silver_labels, sale_offers…); mỗi ca tự BEGIN … ROLLBACK.
# Chạy từ bất kỳ đâu: bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-2
set -euo pipefail

CA="${1:-}"
if [[ ! "$CA" =~ ^GT9-AC-([0-9]+)$ ]]; then
  echo "db.sh: cần đúng một đối số GT9-AC-<n>, nhận «$CA»" >&2
  exit 2
fi
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$ROOT"

LOG="$(mktemp -t gt9-db-XXXXXX)"
trap 'rm -f "$LOG"' EXIT

if [ "$CA" = "GT9-AC-3" ]; then
  # AC-3 hai nửa (vòng 2, 30/11): ma trận hàm thuần + ca itest «GT9-AC-3 …» chạy qua transform thật trên DB của lượt.
  TEP="pipeline/lib/bai-anh-thanh-tin.test.mjs + pipeline/tests/bai-anh-thanh-tin.itest.mjs"
  node --test pipeline/lib/bai-anh-thanh-tin.test.mjs 2>&1 | tee "$LOG"
  KQ=${PIPESTATUS[0]}
  if [ "$KQ" -eq 0 ]; then
    bash db/db-thu.sh oneinvest_suite_gt9 --chay node --test --test-concurrency=1 \
      --test-name-pattern="^${CA} " pipeline/tests/bai-anh-thanh-tin.itest.mjs 2>&1 | tee -a "$LOG"
    KQ=${PIPESTATUS[0]}
    if [ "$KQ" -eq 0 ] && [ "$(grep -c "^✔ ${CA} " "$LOG" || true)" -eq 0 ]; then
      echo "db.sh: ĐỎ ${CA} — không ca itest «${CA} …» nào chạy qua transform" >&2
      exit 1
    fi
  fi
else
  TEP=pipeline/tests/bai-anh-thanh-tin.itest.mjs
  # Mẫu neo tên ca kèm dấu cách: «GT9-AC-1» không được khớp «GT9-AC-10».
  bash db/db-thu.sh oneinvest_suite_gt9 --chay node --test --test-concurrency=1 \
    --test-name-pattern="^${CA} " "$TEP" 2>&1 | tee "$LOG"
  KQ=${PIPESTATUS[0]}
fi

# Đếm ca theo TÊN: «ℹ pass N» của node:test tính cả nút tệp, nên mẫu không khớp ca nào vẫn ra pass 1 (đo 30/11).
# AC-3 chạy cả tệp hàm thuần: đếm mọi ca đạt cấp đầu; các AC khác: chỉ ca mang đúng tên «<CA> …».
if [ "$CA" = "GT9-AC-3" ]; then
  PASS="$(grep -c '^✔ ' "$LOG" || true)"
else
  PASS="$(grep -c "^✔ ${CA} " "$LOG" || true)"
fi
FAIL="$(sed -n 's/^ℹ fail \([0-9][0-9]*\)$/\1/p' "$LOG" | tail -1)"
if [ "$KQ" -ne 0 ]; then
  echo "db.sh: ĐỎ ${CA} — lệnh thoát ${KQ} (fail ${FAIL:-?})" >&2
  exit "$KQ"
fi
if [ -z "$PASS" ] || [ "$PASS" -eq 0 ]; then
  echo "db.sh: ĐỎ ${CA} — không ca nào khớp trong ${TEP}" >&2
  exit 1
fi
echo "db.sh: XANH ${CA} — ${PASS} ca đạt, 0 ca hỏng (${TEP})"
