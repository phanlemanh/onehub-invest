#!/usr/bin/env bash
# pham-vi.sh — ZC37-AC-5: tệp mã mà vòng này đổi, đo giữa hai sha ghi cứng (kết quả như nhau trên nhánh lẫn sau khi gộp), và tệp bọc sạch địa chỉ.
# Sửa mã sau CUOI thì phải ghi lại CUOI: chưa gộp mà còn commit mã mới hơn là đỏ.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
GOC=2a9cebdb71dd85b4874b88a8e8ff3d14b9e97af3
CUOI=575d8354648af22f5a5f1c6bfc76f0240b40c882
MA=(app agent collector data-api db pipeline scripts tools)
BOC=(scripts/s09-danh-ba-run.sh scripts/s10-bang-hang-run.sh scripts/thu-so-s06-run.sh)
MONG="app/src/lib/luot-chay-danh-muc.ts
app/tests/luot-chay-thuan.test.tsx
app/tests/luot-chay.test.tsx
pipeline/CLAUDE.md
pipeline/kiem-ban-kho.mjs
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
# GOC là main 2a9cebdb7 (có BT33, HT7, BT7), CUOI là commit lấy đúng main ấy vào nhánh: phép so ra đúng phần của vòng, gồm cả chỗ gỡ xung đột.
# Ghi lại hai mốc 27/12 vì BT7 và vòng này cùng thêm dòng vào một bảng của pipeline/CLAUDE.md; mốc trước: 9cfc1e675, a10ed37dd.
THAT="$(git diff --name-only $GOC $CUOI -- "${MA[@]}" | LC_ALL=C sort -u)"
kiem "$THAT" || exit 1
kiem "$THAT"$'\nscripts/lib/job-step.sh' >/dev/null && { echo "ZC37-AC-5 chiều đỏ lọt: tệp ngoài phạm vi" >&2; exit 1; }
if ! git merge-base --is-ancestor $CUOI origin/main 2>/dev/null; then
  MOI="$(git log --first-parent --no-merges --format=%h $CUOI..HEAD -- "${MA[@]}")"
  [ -z "$MOI" ] || { echo "ZC37-AC-5 còn commit mã sau CUOI: $MOI"; exit 1; }
  # Commit gộp sau CUOI: chỉ được là kết quả git tự ra, không kèm sửa tay ở mã.
  sua_tay() { git log --first-parent --merges --remerge-diff --name-only --format= "$1..$2" -- "${MA[@]}" | sort -u; }
  TAY="$(sua_tay $CUOI HEAD)" || exit 2
  [ -z "$TAY" ] || { echo "ZC37-AC-5 commit gộp sau CUOI mang sửa tay: $TAY"; exit 1; }
  # Chiều đỏ: lấy một commit gộp của chính nhánh, đổi job-step.sh trong cây gộp thì phải bị gọi tên.
  G=be8043cd84950f23f368ab347f102e1a2ea31e9e
  I="$(mktemp -u)"
  C="$(export GIT_INDEX_FILE="$I"; git read-tree $G && git update-index --cacheinfo "100644,$(git rev-parse $G:AGENTS.md),scripts/lib/job-step.sh" &&
    git -c user.name=thu -c user.email=thu@vi-du.invalid commit-tree "$(git write-tree)" -p $G^1 -p $G^2 -m thu)"; rm -f "$I"
  [ "$(sua_tay $G^1 "$C")" = scripts/lib/job-step.sh ] || { echo "ZC37-AC-5 chiều đỏ lọt: sửa tay trong commit gộp" >&2; exit 1; }
fi
# Địa chỉ DB máy thu (localhost) là chỗ duy nhất được có dạng địa chỉ; dòng rào của S06 so khuôn «^https://[» không phải địa chỉ.
dia_chi() { grep -nE 'https?://[A-Za-z0-9]|[A-Za-z0-9-]+\.(com|vn|net|org|io)([^A-Za-z0-9.]|$)|(TOKEN|SECRET|PASSWORD|COOKIE)="?[^$"[:space:]]' "$@"; }
[ -z "$(dia_chi "${BOC[@]}")" ] || { echo "ZC37-AC-5 tệp bọc mang địa chỉ hay khoá:"; dia_chi "${BOC[@]}"; exit 1; }
for b in "${BOC[@]}"; do for cay in 'BASE=https://vi-du/x' 'MAY=goc.vi-du.com' 'X_TOKEN="abc123"' 'X_SECRET=abc'; do
  dia_chi <(cat "$b"; echo "$cay") >/dev/null || { echo "ZC37-AC-5 chiều đỏ lọt: $cay ở $b" >&2; exit 1; }
done; done
echo "ZC37-AC-5 đạt: đúng $(echo "$MONG" | wc -l | tr -d ' ') tệp mã; không đổi job-step.sh, bộ nạp, tệp lịch hay migration nào; ba tệp bọc sạch địa chỉ"
