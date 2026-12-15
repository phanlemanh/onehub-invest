#!/usr/bin/env bash
# label-nhap-ghep-hoi-quy.sh — va-nhap-ghep-luu-dang-tra-loi E8 (AC-8): hai tệp test cũ của PL35 chỉ được thêm dòng, trừ đúng một
# dòng ghim trần cũ; rồi chạy hai tệp cũ + tệp test mới. Gốc so sánh: main lúc cắt nhánh (8d5b77da5).
#   bash pipeline/scripts/label-nhap-ghep-hoi-quy.sh [<gốc>]
set -euo pipefail
cd "$(dirname "$0")/../.."
GOC="${1:-8d5b77da5a8c1ccd4efca04e861a066c33584729}"
CU=(pipeline/scripts/tap-nhan-hai-khu.test.mjs pipeline/scripts/goi-thang-anthropic.test.mjs)
DUOC_SUA='assert.equal(sv.ghi[0].body.max_tokens, 600);'
XOA="$(git diff "$GOC" -- "${CU[@]}" | grep '^-[^-]' | sed -E 's/^-[[:space:]]*//' || true)"
LA="$(printf '%s\n' "$XOA" | grep -vxF "$DUOC_SUA" | grep -v '^$' || true)"
if [ -n "$LA" ]; then
  echo "HOI QUY: test cũ mất dòng ngoài dòng được sửa:" >&2
  printf '%s\n' "$LA" >&2
  exit 1
fi
node --test "${CU[@]}" pipeline/scripts/label-nhap-ghep-dang.test.mjs
