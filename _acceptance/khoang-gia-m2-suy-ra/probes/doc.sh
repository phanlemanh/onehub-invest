#!/usr/bin/env bash
# Chạy ca của một tiêu chí (doc.sh AC-3) hay mọi ca CG16 (doc.sh). Ca mang tên «CG16-AC-n …» nằm ở hai tệp:
#   pipeline/scripts/khoang-gia-suy-ra.test.mjs  — bước 425, bảng mới, kiểm ngược, hạng không đổi (AC-1..AC-3)
#   app/tests/khoang-gia-m2-suy-ra.test.tsx       — danh sách, trang một căn, cloud thiếu bảng, trạng thái (AC-5..AC-7)
# Không chạm DB máy thu: pipeline chạy trên DB của riêng lượt (db/db-thu.sh --chay); app tự dựng DB rỗng từ db/migrations.
# Chỉ nạp tệp có ca khớp tên (tệp không ca khớp vẫn dựng DB mà không dọn — bài học CG17 lượt 1).
set -euo pipefail
goc="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
mau="CG16-${1:-AC-}"
chay=0
p="scripts/khoang-gia-suy-ra.test.mjs"
if grep -q "\"$mau" "$goc/pipeline/$p" 2>/dev/null; then
  chay=1
  (cd "$goc/pipeline" && perl -e 'alarm shift; exec @ARGV or die' 600 \
    bash ../db/db-thu.sh oneinvest_suite_cg16 --chay node --test --test-concurrency=1 --test-name-pattern="$mau" "$p")
fi
# Tệp thứ hai (S4 vòng 1, finding t5, t6): ca AC-8 trên DOM dựng thật — cần DOM toàn cục nên tách tệp.
for a in tests/khoang-gia-m2-suy-ra.test.tsx tests/khoang-gia-m2-suy-ra-loi.test.tsx; do
  if grep -q "\"$mau" "$goc/app/$a" 2>/dev/null; then
    chay=1
    (cd "$goc/app" && DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_cg16_khong_dung" \
      perl -e 'alarm shift; exec @ARGV or die' 600 \
      node --import tsx --test --test-concurrency=1 --test-timeout=300000 --test-name-pattern="$mau" "$a")
  fi
done
[ "$chay" = 1 ] || { echo "doc.sh: không tệp nào có ca $mau" >&2; exit 2; }
