#!/usr/bin/env bash
# pham-vi.sh — BT3-AC-9: mã của vòng chỉ là bộ kiểm và văn bản hợp đồng; không lượt thu nào gọi tới nó.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
GOC=bcb3bb0c3d529709d086390acf55fd6b2dd0d360 # main lúc nhánh lấy lần cuối
CUOI=6be290534fa88965692483eec7bee1aaad13adf2 # commit mã cuối của vòng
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
echo "BT3-AC-9 đạt: đúng sáu tệp; package.json chỉ đổi lệnh test và kiem-kho; không lượt thu, bước nạp hay cổng nào gọi bộ kiểm; bộ kiểm không có lệnh ghi"
