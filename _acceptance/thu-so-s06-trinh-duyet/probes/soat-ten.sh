#!/usr/bin/env bash
# thu-so-s06-trinh-duyet AC-4: lưới soát tên nguồn (tầng A) trên PHẦN NHÁNH THÊM so với origin/main — tên tệp + mọi dòng
# thêm + lời commit. Tệp pipeline/thu-so-s06.mjs đã trúng lưới ngay trên main (nợ cũ, ghi Known limits) nên soát cả tệp
# sẽ đỏ vì lý do không thuộc nhánh; đối chứng: in thêm kết quả soát cả tệp trên main để thấy nợ cũ vẫn là nợ cũ.
# Lưới ở kho phối hợp riêng tư (TIN_SOAT); thiếu lưới = ĐỎ (fail-closed).
set -uo pipefail
S="${TIN_SOAT:-$HOME/dev/onehub-coord/bin/tin-soat.mjs}"
[ -f "$S" ] || { echo "THIEU LUOI SOAT: $S"; exit 2; }
P="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/soat-ten.sh"
cd "$(git rev-parse --show-toplevel)"
BASE=$(git merge-base HEAD origin/main)
n=0; trung=0
while IFS= read -r f; do
  n=$((n+1))
  case "$f" in LO-TRINH.html|PRODUCT-MAP.md)   # máy sinh, dòng rất dài: soát theo mảnh (GS phán 03/12)
    if ! printf '%s\0' "$f" | node "$S" >/dev/null 2>&1 || ! node "$(dirname "$P")/soat-manh.mjs" "$S" "$BASE" "$f"; then
      echo "TRUNG (phần thêm, theo mảnh) $f"; trung=$((trung+1)); fi
    continue;;
  esac
  if ! { printf '%s\0' "$f"; git diff -U0 "$BASE" HEAD -- "$f" | grep '^+' | grep -v '^+++' | tr '\0' ' '; printf '\0'; } | node "$S" >/dev/null 2>&1; then
    echo "TRUNG (phần thêm) $f"; trung=$((trung+1)); fi
done < <(git diff --name-only "$BASE" HEAD -- . ':(exclude)_acceptance')
if ! { git log --format=%B "$BASE"..HEAD | tr '\0' ' '; printf '\0'; } | node "$S" >/dev/null 2>&1; then echo "TRUNG lời commit"; trung=$((trung+1)); fi
for f in $(git diff --name-only "$BASE" HEAD -- . ':(exclude)_acceptance'); do
  if git cat-file -e "origin/main:$f" 2>/dev/null && ! { git show "origin/main:$f" | tr '\0' ' '; printf '\0'; } | node "$S" >/dev/null 2>&1; then
    echo "đối chứng: $f đã trúng lưới ngay trên origin/main (nợ cũ)"; fi
done
echo "$n tệp soát phần thêm · $trung trúng"
[ "$trung" = 0 ] && [ "$n" -gt 0 ] && echo "SOAT TEN OK"; [ "$trung" = 0 ] && [ "$n" -gt 0 ]
