#!/usr/bin/env bash
# pham-vi.sh — ZC40-AC-5: tệp mã mà vòng này đổi, đo giữa hai sha ghi cứng; trần tin, ngưỡng xác minh, nhịp nghỉ, cách dựng địa chỉ và câu
# lấy hàng việc đọc từ mã đang chạy phải bằng bản trước vòng.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
GOC=9ea91f1cd
CUOI=8f41781bb8461fac69587bff0d02391abb54e8fe
MA=(app agent collector data-api db pipeline scripts tools)
BO_THU=pipeline/thu-so-s06.mjs
BOC=scripts/thu-so-s06-run.sh
DUOC="$BO_THU
pipeline/scripts/thu-so-s06-hong.itest.mjs
pipeline/scripts/thu-so-s06-hong.test.mjs
pipeline/test-nua.json
$BOC"
for s in $GOC $CUOI; do git cat-file -e "$s^{commit}" 2>/dev/null || { echo "ZC40-AC-5 vắng sha $s" >&2; exit 2; }; done
kiem() { local la; la="$(grep -vxF "$DUOC" <<<"$1")"; [ -z "$la" ] || { echo "ZC40-AC-5 vòng đổi tệp ngoài phạm vi: $la"; return 1; }; }
THAT="$(git diff --name-only $GOC $CUOI -- "${MA[@]}" | LC_ALL=C sort -u)"
grep -qxF "$BO_THU" <<<"$THAT" || { echo "ZC40-AC-5 khoảng sha không chứa bộ thu" >&2; exit 2; }
kiem "$THAT" || exit 1
RA="$(kiem "$THAT"$'\npipeline/import-chotot.mjs')" && { echo "ZC40-AC-5 chiều đỏ lọt: tệp ngoài phạm vi" >&2; exit 1; }
grep -q 'import-chotot.mjs' <<<"$RA" || { echo "ZC40-AC-5 chiều đỏ không gọi tên tệp" >&2; exit 1; }
git rev-parse -q --verify origin/main >/dev/null || { echo "ZC40-AC-5 vắng origin/main" >&2; exit 2; }
if ! git merge-base --is-ancestor $CUOI origin/main; then
  MOI="$(git log --no-merges --format=%h $CUOI..HEAD ^origin/main -- "${MA[@]}")"
  [ -z "$MOI" ] || { echo "ZC40-AC-5 còn commit mã sau CUOI: $MOI"; exit 1; }
  TAY="$(git log --merges --remerge-diff --name-only --format= $CUOI..HEAD ^origin/main -- "${MA[@]}" | sort -u)"
  [ -z "$TAY" ] || { echo "ZC40-AC-5 commit gộp mang sửa tay: $TAY"; exit 1; }
fi
# các con số và đoạn mã phải giữ nguyên, mỗi mục một dòng có tên
rut() { # chữ bộ thu, chữ tệp bọc
  sed -n -E 's/^const jitter = /nhịp nghỉ: &/p; s/^export const NGUONG_CAPTCHA_MAC_DINH/ngưỡng xác minh: &/p; s/^  if \(v !== "1"/khoảng ngưỡng: &/p; s/^    const url = |^  const url = |^  const loai = /địa chỉ: &/p; s/^export const canDungNgay/dừng ngay: &/p; s/^const LIMIT = /trần tin bộ thu: &/p' <<<"$1"
  sed -n '/^export function buocChanLienTiep/,/^}/p; /^export function truyViec/,/^}/p; /^const slug/,/;$/p' <<<"$1"
  sed -n -E 's/^TRAN_TIN=/trần tin: &/p; s/^NGUONG=/ngưỡng lượt: &/p; s/^if ! la_so_nho "\$(TRAN_TIN|NGUONG)"/khoảng: &/p' <<<"$2"
}
TRUOC="$(rut "$(git show $GOC:$BO_THU)" "$(git show $GOC:$BOC)")"
for ten in "nhịp nghỉ" "ngưỡng xác minh" "khoảng ngưỡng" "địa chỉ" "dừng ngay" "trần tin bộ thu" "trần tin" "ngưỡng lượt" "khoảng"; do
  grep -q "^$ten: " <<<"$TRUOC" || { echo "ZC40-AC-5 không rút được «$ten»" >&2; exit 2; }
done
giong() { [ "$TRUOC" = "$1" ] || { echo "ZC40-AC-5 con số hay đoạn mã phải giữ đã đổi:"; diff <(echo "$TRUOC") <(echo "$1"); return 1; }; }
giong "$(rut "$(git show $CUOI:$BO_THU)" "$(git show $CUOI:$BOC)")" || exit 1
NAY="$(rut "$(cat $BO_THU)" "$(cat $BOC)")"
giong "$NAY" || exit 1
RA="$(giong "${NAY/TRAN_TIN=460/TRAN_TIN=461}")" && { echo "ZC40-AC-5 chiều đỏ lọt: trần tin" >&2; exit 1; }
grep -q 'TRAN_TIN=461' <<<"$RA" || { echo "ZC40-AC-5 chiều đỏ không gọi tên trần tin" >&2; exit 1; }
echo "ZC40-AC-5 đạt: $(grep -c . <<<"$THAT") tệp mã, đều trong phạm vi; trần, ngưỡng, nhịp nghỉ, địa chỉ bằng bản trước vòng"
