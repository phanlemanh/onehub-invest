#!/usr/bin/env bash
# lich-nguon-kho AC-7: lưới soát tên nguồn (tầng A) trên MỌI tệp nhánh đổi so với origin/main — tên tệp + nội dung.
# Lưới ở kho phối hợp riêng tư (TIN_SOAT, mặc định ~/dev/onehub-coord/bin/tin-soat.mjs); thiếu lưới = ĐỎ (fail-closed).
set -uo pipefail
S="${TIN_SOAT:-$HOME/dev/onehub-coord/bin/tin-soat.mjs}"
[ -f "$S" ] || { echo "THIEU LUOI SOAT: $S"; exit 2; }
cd "$(git rev-parse --show-toplevel)"
BASE=$(git merge-base HEAD origin/main)
n=0; trung=0
while IFS= read -r f; do
  [ -f "$f" ] || continue; n=$((n+1))
  if ! { printf '%s\0' "$f"; tr '\0' ' ' < "$f"; printf '\0'; } | node "$S" >/dev/null 2>&1; then echo "TRUNG $f"; trung=$((trung+1)); fi
done < <(git diff --name-only "$BASE" HEAD)
echo "$n tệp soát · $trung trúng"
[ "$trung" = 0 ] && [ "$n" -gt 0 ] && echo "SOAT TEN OK"; [ "$trung" = 0 ] && [ "$n" -gt 0 ]
