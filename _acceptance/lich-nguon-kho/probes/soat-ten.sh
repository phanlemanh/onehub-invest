#!/usr/bin/env bash
# lich-nguon-kho AC-7: lưới soát tên nguồn (tầng A) trên PHẦN NHÁNH THÊM so với origin/main — tên tệp + mọi dòng thêm của
# MỌI tệp đổi (kể cả _acceptance) + lời commit (Mạnh «Đồng ý» 03/12, trước đó soát cả tệp). LO-TRINH.html, PRODUCT-MAP.md
# máy sinh, dòng rất dài đã mang tên cũ: soát theo mảnh (soat-manh.mjs). Chiều đỏ: soat-ten-chieu-do.mjs.
# Lưới ở kho phối hợp riêng tư (TIN_SOAT, mặc định ~/dev/onehub-coord/bin/tin-soat.mjs); thiếu lưới = ĐỎ (fail-closed).
set -uo pipefail
S="${TIN_SOAT:-$HOME/dev/onehub-coord/bin/tin-soat.mjs}"
[ -f "$S" ] || { echo "THIEU LUOI SOAT: $S"; exit 2; }
P="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$(git rev-parse --show-toplevel)"
BASE=$(git merge-base HEAD origin/main) && [ -n "$BASE" ] || { echo "KHONG CO BASE"; exit 2; }
n=0; trung=0
while IFS= read -r f; do
  n=$((n+1))
  case "$f" in LO-TRINH.html|PRODUCT-MAP.md)
    if ! printf '%s\0' "$f" | node "$S" >/dev/null 2>&1 || ! node "$P/soat-manh.mjs" "$S" "$BASE" "$f"; then
      echo "TRUNG (phần thêm, theo mảnh) $f"; trung=$((trung+1)); fi
    continue;;
  esac
  if ! { printf '%s\0' "$f"; git diff -U0 "$BASE" HEAD -- "$f" | grep '^+' | grep -v '^+++ ' | tr '\0' ' '; printf '\0'; } | node "$S" >/dev/null 2>&1; then
    echo "TRUNG (phần thêm) $f"; trung=$((trung+1)); fi
done < <(git diff --name-only "$BASE" HEAD)
if ! { git log --format=%B "$BASE"..HEAD | tr '\0' ' '; printf '\0'; } | node "$S" >/dev/null 2>&1; then echo "TRUNG lời commit"; trung=$((trung+1)); fi
echo "$n tệp soát phần thêm · $trung trúng"
[ "$trung" = 0 ] && [ "$n" -gt 0 ] && echo "SOAT TEN OK"; [ "$trung" = 0 ] && [ "$n" -gt 0 ]
