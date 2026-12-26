#!/usr/bin/env bash
# pham-vi.sh — ZC37-AC-5: tệp mã mà vòng này đổi, đo giữa hai sha ghi cứng (kết quả như nhau trên nhánh lẫn sau khi gộp), và tệp bọc sạch địa chỉ.
# Sửa mã sau CUOI thì phải ghi lại CUOI: chưa gộp mà còn commit mã mới hơn là đỏ.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
GOC=61d2edf740480a24739a4da1a020f1e9e95bbcb0
CUOI=5d43ab52bea68db577c6cb0ad957fb32fabb3519
MA=(app agent collector data-api db pipeline scripts tools)
BOC=(scripts/s09-danh-ba-run.sh scripts/s10-bang-hang-run.sh scripts/thu-so-s06-run.sh)
MONG="app/src/lib/luot-chay-danh-muc.ts
app/tests/luot-chay-thuan.test.tsx
app/tests/luot-chay.test.tsx
pipeline/CLAUDE.md
pipeline/scripts/lich-nguon-kho-vao-db.test.mjs
pipeline/scripts/so-luot-chay-ket-luot.test.mjs
pipeline/scripts/so-luot-chay-moi-job-thuan.test.mjs
pipeline/scripts/so-luot-chay-moi-job.test.mjs
pipeline/scripts/so-luot-chay-tep-boc.mjs
pipeline/so-luot-chay/job-theo-lich.mjs
pipeline/test-nua.json
scripts/lich-nguon-kho-run.test.mjs
scripts/s09-danh-ba-run.sh
scripts/s10-bang-hang-run.sh
scripts/thu-so-s06-run.sh"
for s in $GOC $CUOI; do git cat-file -e "$s^{commit}" 2>/dev/null || { echo "ZC37-AC-5 vắng sha $s" >&2; exit 2; }; done
kiem() { [ "$1" = "$MONG" ] || { echo "ZC37-AC-5 vòng đổi tệp ngoài phạm vi:"; diff <(echo "$MONG") <(echo "$1"); return 1; }; }
# GOC là main df5dabcc1 cộng nhánh BT33 (ed615b97e), thứ nhánh đã lấy trước CUOI: phép so ra đúng phần của vòng, gồm cả chỗ gỡ xung đột.
THAT="$(git diff --name-only $GOC $CUOI -- "${MA[@]}" | LC_ALL=C sort -u)"
kiem "$THAT" || exit 1
kiem "$THAT"$'\nscripts/lib/job-step.sh' >/dev/null && { echo "ZC37-AC-5 chiều đỏ lọt: tệp ngoài phạm vi" >&2; exit 1; }
if ! git merge-base --is-ancestor $CUOI origin/main 2>/dev/null; then
  MOI="$(git log --first-parent --no-merges --format=%h $CUOI..HEAD -- "${MA[@]}")"
  [ -z "$MOI" ] || { echo "ZC37-AC-5 còn commit mã sau CUOI: $MOI"; exit 1; }
fi
# Địa chỉ DB máy thu (localhost) là chỗ duy nhất được có dạng địa chỉ; dòng rào của S06 so khuôn «^https://[» không phải địa chỉ.
dia_chi() { grep -nE 'https?://[A-Za-z0-9]|[A-Za-z0-9-]+\.(com|vn|net|org|io)([^A-Za-z0-9.]|$)|(TOKEN|SECRET|PASSWORD|COOKIE)="?[^$"[:space:]]' "$@"; }
[ -z "$(dia_chi "${BOC[@]}")" ] || { echo "ZC37-AC-5 tệp bọc mang địa chỉ hay khoá:"; dia_chi "${BOC[@]}"; exit 1; }
for b in "${BOC[@]}"; do for cay in 'BASE=https://vi-du/x' 'MAY=goc.vi-du.com' 'X_TOKEN="abc123"' 'X_SECRET=abc'; do
  dia_chi <(cat "$b"; echo "$cay") >/dev/null || { echo "ZC37-AC-5 chiều đỏ lọt: $cay ở $b" >&2; exit 1; }
done; done
echo "ZC37-AC-5 đạt: đúng $(echo "$MONG" | wc -l | tr -d ' ') tệp mã; không đổi job-step.sh, bộ nạp, tệp lịch hay migration nào; ba tệp bọc sạch địa chỉ"
