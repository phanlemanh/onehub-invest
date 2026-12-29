#!/usr/bin/env bash
# pham-vi.sh — BT31 E10 (AC-5): tệp mã vòng này đổi, đo giữa hai sha ghi cứng (kết quả như nhau trên nhánh lẫn sau khi gộp); tài liệu cảnh báo chỉ
# đúng tệp nhật ký; rồi soát chữ mọi tệp vòng thêm hoặc đổi bằng soat-chu.mjs. Sửa mã sau CUOI thì phải ghi lại CUOI.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
# GOC là main có PL22, đúng commit đã lấy vào nhánh; CUOI là commit mã cuối của vòng.
GOC=c63664b5d08bb6d8c1d38be8591ab0f26930b450
CUOI=ecb6ba1a3abc9610754c4daff927c18cf249e2f0
MA=(app agent collector data-api db pipeline scripts tools)
MONG="app/src/components/ops/collections/luot-chay.tsx
app/src/lib/luot-chay-danh-muc.ts
app/tests/luot-chay-thuan.test.tsx
app/tests/luot-chay.test.tsx
pipeline/CLAUDE.md
pipeline/scripts/so-luot-chay-moi-job-thuan.test.mjs
pipeline/scripts/so-luot-chay-moi-job.test.mjs
pipeline/scripts/so-luot-chay-tep-boc.mjs
pipeline/so-luot-chay/job-theo-lich.mjs
scripts/do-chi-tieu-thu.sh
scripts/do-chi-tieu-thu.test.mjs
scripts/sao-luu-ssd.sh"
for s in $GOC $CUOI; do git cat-file -e "$s^{commit}" 2>/dev/null || { echo "BT31-AC-5 vắng sha $s" >&2; exit 2; }; done
xep() { LC_ALL=C sort -u; }
kiem() { [ "$1" = "$MONG" ] || { echo "BT31-AC-5 vòng đổi tệp ngoài phạm vi:"; diff <(echo "$MONG") <(echo "$1"); return 1; }; }
THAT="$(git diff --no-renames --name-only $GOC $CUOI -- "${MA[@]}" | xep)"
kiem "$THAT" || exit 1
for cay in scripts/lib/job-step.sh scripts/lib/sao-luu-ngoai-may.mjs scripts/com.oneinvest.sao-luu-ssd.plist db/migrations/999_thu.sql; do
  kiem "$(printf '%s\n%s\n' "$THAT" "$cay" | xep)" >/dev/null && { echo "BT31-AC-5 chiều đỏ lọt: $cay" >&2; exit 1; }
done
if ! git merge-base --is-ancestor $CUOI origin/main 2>/dev/null; then
  git merge-base --is-ancestor $CUOI HEAD || { echo "BT31-AC-5 CUOI không nằm trên nhánh" >&2; exit 2; }
  MOI="$(git log --first-parent --no-merges --format=%h $CUOI..HEAD -- "${MA[@]}")"
  [ -z "$MOI" ] || { echo "BT31-AC-5 còn commit mã sau CUOI: $MOI"; exit 1; }
  # Commit gộp sau CUOI: chỉ được là kết quả git tự ra, không kèm sửa tay ở mã.
  TAY="$(git log --first-parent --merges --remerge-diff --name-only --format= $CUOI..HEAD -- "${MA[@]}" | xep)" || exit 2
  [ -z "$TAY" ] || { echo "BT31-AC-5 commit gộp sau CUOI mang sửa tay: $TAY"; exit 1; }
fi
# Dòng của lịch sao lưu chỉ tệp đầu ra trước, tệp lỗi sau, script trong kho; hai dòng kiểm trỏ về nó.
nhat_ky() {
  local d; d="$(/usr/bin/grep -F '| `sao-luu-ssd` |' "$1")" || return 1
  [[ "$d" == *'<nhãn>.out.log'*'<nhãn>.err.log'* && "$d" == *'`scripts/sao-luu-ssd.sh`'* && "$d" != *'ngoài kho này'* ]] || return 1
  for l in sao-luu-ssd-kiem sao-luu-ssd-kiem-db; do /usr/bin/grep -F "| \`$l\` |" "$1" | /usr/bin/grep -qF 'như dòng `sao-luu-ssd`' || return 1; done
}
TL=docs/ops/canh-bao-day.md
nhat_ky $TL || { echo "BT31-AC-5 $TL chưa chỉ đúng tệp nhật ký của ba lịch sao lưu"; exit 1; }
CU="$(mktemp)"; trap 'rm -f "$CU"' EXIT
git show "$GOC:$TL" > "$CU" || exit 2
nhat_ky "$CU" && { echo "BT31-AC-5 chiều đỏ lọt: tài liệu trước vòng cũng qua" >&2; exit 1; }
if git merge-base --is-ancestor $CUOI origin/main 2>/dev/null; then node _acceptance/lich-do-va-sao-luu-vao-so/probes/soat-chu.mjs $GOC; else node _acceptance/lich-do-va-sao-luu-vao-so/probes/soat-chu.mjs; fi || exit $?
echo "BT31-AC-5 đạt: đúng $(echo "$MONG" | wc -l | tr -d ' ') tệp mã; không đổi job-step.sh, sao-luu-ngoai-may.mjs, tệp lịch hay migration nào; tài liệu cảnh báo chỉ đúng nhật ký; soát chữ sạch"
