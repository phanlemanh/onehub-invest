#!/usr/bin/env bash
# Chạy ca của một tiêu chí (doc.sh AC-2, doc.sh AC-4-ve) hay mọi ca CG22 (doc.sh). Ca mang tên «CG22-AC-n …» ở hai tệp:
#   app/tests/can-cung-tieu-chi-suy-ra.test.tsx     — tab đọc tập có tin suy ra (AC-1..AC-5), DB rỗng của riêng lượt (fixture CG16)
#   app/tests/can-cung-tieu-chi-suy-ra-ve.test.tsx  — ô giá/m² của tab vẽ trên DOM (AC-4-ve), không DB
# Không ghi DB máy thu `oneinvest`. Chỉ nạp tệp có ca khớp tên (tệp không ca khớp vẫn dựng DB mà không dọn — bài học CG17).
set -euo pipefail
goc="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
mau="CG22-${1:-AC-}"
chay=0
for a in tests/can-cung-tieu-chi-suy-ra.test.tsx tests/can-cung-tieu-chi-suy-ra-ve.test.tsx; do
  if grep -q "\"$mau" "$goc/app/$a" 2>/dev/null; then
    chay=1
    (cd "$goc/app" && DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_cg22_khong_dung" \
      perl -e 'alarm shift; exec @ARGV or die' 900 \
      node --import tsx --test --test-concurrency=1 --test-timeout=600000 --test-name-pattern="$mau" "$a")
  fi
done
[ "$chay" = 1 ] || { echo "doc.sh: không tệp nào có ca $mau" >&2; exit 2; }
