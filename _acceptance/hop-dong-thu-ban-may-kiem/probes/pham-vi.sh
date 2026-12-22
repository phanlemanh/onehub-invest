#!/usr/bin/env bash
# pham-vi.sh — BT3-AC-9: mã của vòng chỉ là bộ kiểm và văn bản hợp đồng; không lượt thu nào gọi tới nó.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
GOC=ed59a0926db9c999daab40b75dc4b9dcfe233ecd # main lúc nhánh lấy lần cuối
CUOI=61dafca14be05b5031f24520895f31a63a469789 # commit mã cuối của vòng
CHO='collector/contract/contract-kho.test.mjs
collector/contract/contract.test.mjs
collector/contract/hop-dong.mjs
collector/contract/kiem.mjs
collector/docs/DATA-CONTRACT.md
collector/package.json'
THAY="$(git diff --name-only "$GOC...$CUOI" -- . ':(exclude)_acceptance' ':(exclude)docs' ':(exclude)PRODUCT-MAP.md' ':(exclude)LO-TRINH.html' | sort)"
[ "$THAY" = "$CHO" ] || { echo "ĐỎ BT3-AC-9 tệp đổi khác sáu tệp đã khai:"; diff <(echo "$CHO") <(echo "$THAY") || true; exit 1; }
DOI="$(git diff "$GOC...$CUOI" -- collector/package.json | grep -E '^[+-] ' | grep -vE '"(test|kiem-kho)":' || true)"
[ -z "$DOI" ] || { echo "ĐỎ BT3-AC-9 package.json đổi ngoài hai lệnh test, kiem-kho"; echo "$DOI"; exit 1; }
GOI="$(git grep -lE 'contract/(kiem|hop-dong)' "$CUOI" -- collector/src pipeline scripts app/src agent/src data-api/src || true)"
[ -z "$GOI" ] || { echo "ĐỎ BT3-AC-9 có mã chạy thật gọi bộ kiểm:"; echo "$GOI"; exit 1; }
GHI="$(git show "$CUOI:collector/contract/kiem.mjs" | grep -nE 'writeFile|appendFile|unlink|rmSync|rename|mkdir|INSERT|UPDATE |DELETE ' || true)"
[ -z "$GHI" ] || { echo "ĐỎ BT3-AC-9 bộ kiểm có lệnh ghi:"; echo "$GHI"; exit 1; }
# bản đang chấm phải chính là bản đã ghim, tới khi vòng vào main
if ! git merge-base --is-ancestor "$CUOI" origin/main; then
  LECH="$(git diff --name-only "$CUOI" HEAD -- collector/contract collector/package.json; git diff --name-only HEAD -- collector/contract collector/package.json)"
  [ -z "$LECH" ] || { echo "ĐỎ BT3-AC-9 mã đổi sau commit đã ghim:"; echo "$LECH"; exit 1; }
  GOI="$(git grep -lE 'contract/(kiem|hop-dong)' HEAD -- collector/src pipeline scripts app/src agent/src data-api/src || true)"
  [ -z "$GOI" ] || { echo "ĐỎ BT3-AC-9 có mã chạy thật gọi bộ kiểm:"; echo "$GOI"; exit 1; }
fi
echo "BT3-AC-9 đạt: đúng sáu tệp; package.json chỉ đổi lệnh test và kiem-kho; không lượt thu, bước nạp hay cổng nào gọi bộ kiểm; bộ kiểm không có lệnh ghi"
