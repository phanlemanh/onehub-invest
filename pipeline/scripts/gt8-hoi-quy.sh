#!/usr/bin/env bash
# GT8 (ro-quang-cao-ngoai-so-tin) AC-9 (E10): hồi quy luật đọc S03.
# Tệp test của RM1, PL42, PL43, PL44, PL46 (các hồ sơ s03-nhan-loai-tin-rong, yeu-cau-khong-thanh-tin-thue, s03-thu-lai-tin-roi-oan,
# s03-loc-gia-thue-sai, s03-chu-in-dam-unicode-doc-nham-thue): so với gốc cắt nhánh không được mất dòng assert nào, rồi node --test.
#   bash pipeline/scripts/gt8-hoi-quy.sh [<gốc>]       (mặc định 2fedfce9e)
# Thoát 1 in dòng assert bị xoá; thoát 2 khi không đọc được gốc (không cho qua lặng lẽ).
set -euo pipefail
cd "$(dirname "$0")/../.."
GOC="${1:-2fedfce9e}"
TEP=(
  pipeline/scripts/transform-zalo-loai-tin.test.mjs
  pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs
  pipeline/scripts/yeu-cau-khong-thanh-tin-thue.test.mjs
  pipeline/scripts/s03-thu-lai-tin-roi-oan.test.mjs
  pipeline/scripts/s03-loc-gia-thue-sai.test.mjs
  pipeline/scripts/s03-chu-in-dam-unicode.test.mjs
)
git cat-file -e "${GOC}^{commit}" 2>/dev/null || { echo "gt8-hoi-quy: không có gốc ${GOC} trong kho (clone nông?)"; exit 2; }
DIFF="$(git diff "$GOC" -- "${TEP[@]}")"
# Miễn có tên (Mạnh chọn A, câu h-…-324): dòng ghim PL46-AC-9 đổi đích đột biến DF6-AC-1 sang dòng quyết nhánh mới của GT8.
MIEN='-  assert.ok(nay.includes(DONG_QUYET), "dòng quyết nhánh của nhanh-bai-s03.mjs đã đổi");'
XOA="$(printf '%s\n' "$DIFF" | grep -E '^-[^-]' | grep -E 'assert|expect' | grep -vxF -- "$MIEN" || true)"
if [ -n "$XOA" ]; then
  echo "gt8-hoi-quy: test cũ mất dòng assert so với ${GOC}:"
  printf '%s\n' "$XOA"
  exit 1
fi
echo "gt8-hoi-quy: ${#TEP[@]} tệp test cũ, 0 dòng assert bị xoá so với ${GOC}"
# Tệp đối chiếu SLT-DC chạm DB máy thu bằng giao dịch dài — không chạy lẻ ở đây (luật «test đối chiếu không chạy lẻ trên máy thu»,
# GS phán 01/12); nó chạy trong suite pipeline_that qua db-thu (E11). Năm tệp còn lại là test thuần.
THUAN=()
for f in "${TEP[@]}"; do [ "$f" = pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs ] || THUAN+=("$f"); done
node --test "${THUAN[@]}"
