#!/usr/bin/env bash
# pham-vi.sh — ZC39-AC-3: tệp mã mà vòng này đổi, đo giữa hai sha ghi cứng, và script trình duyệt (nhịp nghỉ, trần, câu hỏi gửi nguồn, khuôn
# bản ghi) không đổi một ký tự. Chấm sau khi ZC37 vào main: trước lúc ấy các commit của ZC37 nằm trên nhánh này và bị kể ra.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
GOC=2a9cebdb71dd85b4874b88a8e8ff3d14b9e97af3
CUOI=19a8efcbd9c7b916312681f3a3d7c25846e872f2
MA=(app agent collector data-api db pipeline scripts tools)
BO_THU=collector/src/collectors/s10-bang-hang.ts
MONG="$BO_THU
collector/src/test/s10-bang-hang.test.ts"
for s in $GOC $CUOI; do git cat-file -e "$s^{commit}" 2>/dev/null || { echo "ZC39-AC-3 vắng sha $s" >&2; exit 2; }; done
kiem() { [ "$1" = "$MONG" ] || { echo "ZC39-AC-3 vòng đổi tệp ngoài phạm vi:"; diff <(echo "$MONG") <(echo "$1"); return 1; }; }
THAT="$(git diff --name-only $GOC $CUOI -- "${MA[@]}" | LC_ALL=C sort -u)"
kiem "$THAT" || exit 1
RA="$(kiem "$THAT"$'\nscripts/s10-bang-hang-run.sh')" && { echo "ZC39-AC-3 chiều đỏ lọt: tệp ngoài phạm vi" >&2; exit 1; }
grep -q 's10-bang-hang-run.sh' <<<"$RA" || { echo "ZC39-AC-3 chiều đỏ không gọi tên tệp" >&2; exit 1; }
if ! git merge-base --is-ancestor $CUOI origin/main 2>/dev/null; then
  MOI="$(git log --first-parent --no-merges --format=%h $CUOI..HEAD ^origin/main -- "${MA[@]}")"
  [ -z "$MOI" ] || { echo "ZC39-AC-3 còn commit mã sau CUOI: $MOI"; exit 1; }
  TAY="$(git log --first-parent --merges --remerge-diff --name-only --format= $CUOI..HEAD ^origin/main -- "${MA[@]}" | sort -u)"
  [ -z "$TAY" ] || { echo "ZC39-AC-3 commit gộp sau CUOI mang sửa tay: $TAY"; exit 1; }
fi
ham() { git show "$1:$BO_THU" | sed -n '/^export function sinhScriptTrong(/,/^}$/p'; }
TRUOC="$(ham $GOC)" SAU="$(ham $CUOI)" NAY="$(ham HEAD)"
[ "$(wc -l <<<"$TRUOC")" -gt 40 ] || { echo "ZC39-AC-3 không rút được hàm sinh script" >&2; exit 2; }
giong() { [ "$1" = "$2" ] || { echo "ZC39-AC-3 script trình duyệt đổi:"; diff <(echo "$1") <(echo "$2"); return 1; }; }
giong "$TRUOC" "$SAU" || exit 1
giong "$TRUOC" "$NAY" || exit 1
RA="$(giong "$TRUOC" "${SAU/sleep(8000/sleep(3000}")" && { echo "ZC39-AC-3 chiều đỏ lọt: nhịp nghỉ" >&2; exit 1; }
grep -q 'sleep(3000' <<<"$RA" || { echo "ZC39-AC-3 chiều đỏ không gọi tên nhịp nghỉ" >&2; exit 1; }
echo "ZC39-AC-3 đạt: đúng 2 tệp mã; script trình duyệt không đổi ký tự nào"
