#!/usr/bin/env bash
# pham-vi.sh — ZC33-AC-6: tệp mã mà vòng này đổi, đo giữa hai sha ghi cứng (kết quả như nhau trên nhánh lẫn sau khi gộp).
# Sửa mã sau CUOI thì phải ghi lại CUOI: chưa gộp mà còn commit mã mới hơn là đỏ.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
GOC=b94ffcba4f72aad33cabc724a44809a9ff96be19
CUOI=8d5e6db92c4e8792739c72b335347943c4b9b085
MONG="pipeline/apify-facebook-collector.mjs
pipeline/scripts/s05-ma-tam-dung.test.mjs
pipeline/test-nua.json
scripts/apify-facebook-daily.sh
scripts/apify-facebook-daily.test.mjs
scripts/s05-khoa-nap.test.mjs"
MA=(app agent collector data-api db pipeline scripts tools)
for s in "$GOC" "$CUOI"; do git cat-file -e "$s^{commit}" 2>/dev/null || { echo "ZC33-AC-6 vắng sha $s" >&2; exit 2; }; done
kiem() { [ "$1" = "$MONG" ] || { echo "ZC33-AC-6 vòng đổi tệp ngoài phạm vi:"; diff <(echo "$MONG") <(echo "$1"); return 1; }; }
THAT="$(git diff --name-only "$GOC" "$CUOI" -- "${MA[@]}")"
kiem "$THAT" || exit 1
kiem "$THAT"$'\nscripts/lib/job-step.sh' >/dev/null && { echo "ZC33-AC-6 chiều đỏ lọt" >&2; exit 1; }
if ! git merge-base --is-ancestor "$CUOI" origin/main 2>/dev/null; then
  MOI="$(git log --first-parent --no-merges --format=%h "$CUOI"..HEAD -- "${MA[@]}")"
  [ -z "$MOI" ] || { echo "ZC33-AC-6 còn commit mã sau CUOI: $MOI"; exit 1; }
fi
bash -n scripts/apify-facebook-daily.sh || exit 1
echo "ZC33-AC-6 đạt: đúng 6 tệp mã, không job khác, không lịch, không migration"
