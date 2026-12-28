#!/usr/bin/env bash
# s06-dung-som AC-6: lưới soát tên nguồn (tầng A) trên PHẦN HÀNG NÀY THÊM lúc gộp (HT99,
# d-20261228T121914Z-10: khoảng cố định be9fc94cd, không so nhánh đang đứng với main) — tên tệp + mọi dòng
# thêm + lời commit. Tệp pipeline/thu-so-s06.mjs đã trúng lưới ngay trên main (nợ cũ, ghi Known limits) nên soát cả tệp
# sẽ đỏ vì lý do không thuộc nhánh; đối chứng: in thêm kết quả soát cả tệp trên main để thấy nợ cũ vẫn là nợ cũ.
# Lưới ở kho phối hợp riêng tư (TIN_SOAT); thiếu lưới = ĐỎ (fail-closed).
set -uo pipefail
S="${TIN_SOAT:-$HOME/dev/onehub-coord/bin/tin-soat.mjs}"
[ -f "$S" ] || { echo "THIEU LUOI SOAT: $S"; exit 2; }
P="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/soat-ten.sh"
cd "$(git rev-parse --show-toplevel)"
# PHAM_VI_KHOANG=<gốc>..<đầu>: chỉ dành cho ca gài lỗi và soat-ten-chieu-do.mjs
KHOANG="${PHAM_VI_KHOANG:-be9fc94cd^1..be9fc94cd}"
BASE=$(git rev-parse --verify --quiet "${KHOANG%%..*}^{commit}") || { echo "KHONG CO COMMIT «${KHOANG%%..*}» — bản chép kho thiếu lịch sử?"; exit 2; }
DAU=$(git rev-parse --verify --quiet "${KHOANG##*..}^{commit}") || { echo "KHONG CO COMMIT «${KHOANG##*..}» — bản chép kho thiếu lịch sử?"; exit 2; }
# Từ điển rỗng thì mọi tệp đều «sạch»: đỏ thay vì xanh (HT99). Chỉ in số đếm, không in tên.
CUM=$(LUOI="$S" node --input-type=module -e 'import { pathToFileURL } from "node:url";
const { napTuDien } = await import(pathToFileURL(process.env.LUOI).href); const t = napTuDien(() => {});
console.log(Array.isArray(t) ? t.length : t.brands.length + t.domains.length);' </dev/null 2>/dev/null) || CUM=0
[ "${CUM:-0}" -gt 0 ] || { echo "TU DIEN RONG: lưới không nạp được tên nguồn nào"; exit 2; }
echo "từ điển: $CUM cụm"
n=0; trung=0
while IFS= read -r f; do
  n=$((n+1))
  case "$f" in LO-TRINH.html|PRODUCT-MAP.md)   # máy sinh, dòng rất dài: soát theo mảnh (GS phán 03/12)
    if ! printf '%s\0' "$f" | node "$S" >/dev/null 2>&1 || ! node "$(dirname "$P")/soat-manh.mjs" "$S" "$BASE" "$f" "$DAU"; then
      echo "TRUNG (phần thêm, theo mảnh) $f"; trung=$((trung+1)); fi
    continue;;
  esac
  if ! { printf '%s\0' "$f"; git diff -U0 "$BASE" "$DAU" -- "$f" | grep '^+' | grep -v '^+++' | tr '\0' ' '; printf '\0'; } | node "$S" >/dev/null 2>&1; then
    echo "TRUNG (phần thêm) $f"; trung=$((trung+1)); fi
done < <(git diff --name-only "$BASE" "$DAU")
if ! { git log --format=%B "$BASE".."$DAU" | tr '\0' ' '; printf '\0'; } | node "$S" >/dev/null 2>&1; then echo "TRUNG lời commit"; trung=$((trung+1)); fi
for f in $(git diff --name-only "$BASE" "$DAU"); do
  if git cat-file -e "$BASE:$f" 2>/dev/null && ! { git show "$BASE:$f" | tr '\0' ' '; printf '\0'; } | node "$S" >/dev/null 2>&1; then
    echo "đối chứng: $f đã trúng lưới ngay ở gốc khoảng (nợ cũ)"; fi
done
[ "$n" -gt 0 ] || echo "KHOANG RONG: không có tệp nào để soát"
echo "$n tệp soát phần thêm · $trung trúng"
[ "$trung" = 0 ] && [ "$n" -gt 0 ] && echo "SOAT TEN OK"; [ "$trung" = 0 ] && [ "$n" -gt 0 ]
