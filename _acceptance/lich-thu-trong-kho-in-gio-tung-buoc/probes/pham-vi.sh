#!/usr/bin/env bash
# pham-vi.sh — ZC36-AC-5: tệp mã mà vòng này đổi, đo giữa hai sha ghi cứng (kết quả như nhau trên nhánh lẫn sau khi gộp).
# Sửa mã sau CUOI thì phải ghi lại CUOI: chưa gộp mà còn commit mã mới hơn là đỏ.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
GOC=1f4b312d6fcaba338af1e375039ce4980f9e51b4
CUOI=2c774ab52bc982bb661a7129eff68b28ec097427
MA=(app agent collector data-api db pipeline scripts tools)
MONG="app/src/lib/luot-chay-danh-muc.ts
app/tests/luot-chay-thuan.test.tsx
app/tests/luot-chay.test.tsx
pipeline/CLAUDE.md
pipeline/scripts/cong-tac-that-v2.test.mjs
pipeline/scripts/so-luot-chay-moi-job-thuan.test.mjs
pipeline/scripts/so-luot-chay-moi-job.test.mjs
pipeline/scripts/so-luot-chay-tep-boc.mjs
pipeline/scripts/weekly-with-jitter.sh
pipeline/so-luot-chay/job-theo-lich.mjs
pipeline/so-luot-chay/job.mjs
scripts/airdna-daily.sh
scripts/in-gio-tung-buoc.test.mjs
scripts/s08-danh-muc/s08-weekly.sh
scripts/smoke-daily.sh
scripts/thu-duoi-s06-in-gio.test.mjs
scripts/thu-duoi-s06.sh"
for s in $GOC $CUOI; do git cat-file -e "$s^{commit}" 2>/dev/null || { echo "ZC36-AC-5 vắng sha $s" >&2; exit 2; }; done
kiem() { [ "$1" = "$MONG" ] || { echo "ZC36-AC-5 vòng đổi tệp ngoài phạm vi:"; diff <(echo "$MONG") <(echo "$1"); return 1; }; }
# GOC là đỉnh main mà nhánh đã lấy trước CUOI, nên phép so này ra đúng phần của vòng.
THAT="$(git diff --name-only $GOC $CUOI -- "${MA[@]}" | LC_ALL=C sort -u)"
kiem "$THAT" || exit 1
kiem "$THAT"$'\nscripts/lib/job-step.sh' >/dev/null && { echo "ZC36-AC-5 chiều đỏ lọt" >&2; exit 1; }
if ! git merge-base --is-ancestor $CUOI origin/main 2>/dev/null; then
  MOI="$(git log --first-parent --no-merges --format=%h $CUOI..HEAD -- "${MA[@]}")"
  [ -z "$MOI" ] || { echo "ZC36-AC-5 còn commit mã sau CUOI: $MOI"; exit 1; }
fi
echo "ZC36-AC-5 đạt: đúng 17 tệp mã; không đổi job-step.sh, tệp lịch hay migration nào"
