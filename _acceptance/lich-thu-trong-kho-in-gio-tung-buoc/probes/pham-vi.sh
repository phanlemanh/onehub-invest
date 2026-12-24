#!/usr/bin/env bash
# pham-vi.sh — ZC36-AC-5: tệp mã mà vòng này đổi, đo giữa hai sha ghi cứng (kết quả như nhau trên nhánh lẫn sau khi gộp).
# Sửa mã sau CUOI thì phải ghi lại CUOI: chưa gộp mà còn commit mã mới hơn là đỏ.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
GOC=f2457e785158c4f4f9d44983dd5d27db4493b506
ZCODE=2f38205410bd80d71416576591d1e9d263709110
LAY_MAIN=225a391e8419d25fffaf28affc756c7bcb526385
CUOI_SO=5faf73c7c21bb3f3fd3a66e503f72342f2a452bc
LAY_MAIN_2=593e336a8202e938285973eac6c14302d2c7167a
CUOI=24e219d4b610cc6e02320ddeec02382a477b2bc5
MA=(app agent collector data-api db pipeline scripts tools)
MONG="app/src/lib/luot-chay-danh-muc.ts
app/tests/luot-chay-thuan.test.tsx
app/tests/luot-chay.test.tsx
pipeline/scripts/cong-tac-that-v2.test.mjs
pipeline/scripts/so-luot-chay-moi-job-thuan.test.mjs
pipeline/scripts/so-luot-chay-moi-job.test.mjs
pipeline/scripts/so-luot-chay-tep-boc.mjs
pipeline/scripts/thu-duoi-chon-nap-e2e.test.mjs
pipeline/scripts/thu-duoi-nhuong-luot.test.mjs
pipeline/scripts/weekly-with-jitter.sh
pipeline/so-luot-chay/job-theo-lich.mjs
pipeline/so-luot-chay/job.mjs
scripts/airdna-daily.sh
scripts/in-gio-tung-buoc.test.mjs
scripts/job-exit.test.mjs
scripts/s08-danh-muc/s08-weekly.sh
scripts/smoke-daily.sh
scripts/thu-duoi-s06.sh
scripts/thu-duoi-s06.test.mjs"
for s in $GOC $ZCODE $LAY_MAIN $CUOI_SO $LAY_MAIN_2 $CUOI; do git cat-file -e "$s^{commit}" 2>/dev/null || { echo "ZC36-AC-5 vắng sha $s" >&2; exit 2; }; done
kiem() { [ "$1" = "$MONG" ] || { echo "ZC36-AC-5 vòng đổi tệp ngoài phạm vi:"; diff <(echo "$MONG") <(echo "$1"); return 1; }; }
# Ba đoạn: làn ZCode; làn Claude phần sổ, sau lần lấy main thứ nhất; làn Claude phần nhãn trên Ops, sau khi lấy main có BT6b.
THAT="$( { git diff --name-only $GOC $ZCODE -- "${MA[@]}"; git diff --name-only $LAY_MAIN $CUOI_SO -- "${MA[@]}"; git diff --name-only $LAY_MAIN_2 $CUOI -- "${MA[@]}"; } | LC_ALL=C sort -u)"
kiem "$THAT" || exit 1
kiem "$THAT"$'\nscripts/lib/job-step.sh' >/dev/null && { echo "ZC36-AC-5 chiều đỏ lọt" >&2; exit 1; }
if ! git merge-base --is-ancestor $CUOI origin/main 2>/dev/null; then
  MOI="$(git log --first-parent --no-merges --format=%h $CUOI..HEAD -- "${MA[@]}")"
  [ -z "$MOI" ] || { echo "ZC36-AC-5 còn commit mã sau CUOI: $MOI"; exit 1; }
fi
echo "ZC36-AC-5 đạt: đúng 19 tệp mã; không đổi job-step.sh, tệp lịch hay migration nào"
