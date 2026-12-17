#!/usr/bin/env bash
# sua-loc-ca-cg16-chua-ap-121 E3 — phạm vi: so gốc nhánh, chỉ tệp test CG16 đổi đúng một dòng (dòng lọc), cộng hồ sơ của việc này,
# tệp sinh và tài liệu thiết kế; không mã sản phẩm, không tệp của hồ sơ đã ký khoang-gia-m2-suy-ra; lưới trước-merge không báo
# hồ sơ ấy cũ. Thoát 0 đạt · 1 không đạt · 2 hạ tầng.
set -u
cd "$(dirname "$0")/../../.." || exit 2
BASE="${BASE:-origin/main}"
G=$(git merge-base "$BASE" HEAD) || { echo "pham-vi: không tìm được gốc nhánh với $BASE" >&2; exit 2; }
T=pipeline/scripts/khoang-gia-suy-ra.test.mjs
loi=0
while IFS= read -r f; do
  case "$f" in
    "$T"|_acceptance/sua-loc-ca-cg16-chua-ap-121/*|PRODUCT-MAP.md|LO-TRINH.html|docs/superpowers/specs/*sua-loc-ca-cg16*|docs/superpowers/plans/*sua-loc-ca-cg16*|_acceptance/config.yaml) ;;
    *) echo "KHÔNG ĐẠT phạm vi: tệp ngoài phạm vi $f"; loi=1 ;;
  esac
done < <(git diff --name-only "$G" HEAD)
# config.yaml chỉ được thêm dòng executor của việc này.
if git diff "$G" HEAD -- _acceptance/config.yaml | grep -E '^[-+][^-+]' | grep -v 'sua-loc-ca-cg16-chua-ap-121' | grep -q .; then
  echo "KHÔNG ĐẠT phạm vi: _acceptance/config.yaml đổi dòng không thuộc việc này"; loi=1
fi
bo=$(git diff "$G" HEAD -- "$T" | grep -cE '^-[^-]'); them=$(git diff "$G" HEAD -- "$T" | grep -cE '^\+[^+]')
dong=$(git diff "$G" HEAD -- "$T" | grep -E '^\+[^+]')
echo "tệp test: bỏ $bo dòng, thêm $them dòng"
if [ "$bo" != 1 ] || [ "$them" != 1 ] || ! printf '%s' "$dong" | grep -q 'nhat.filter((s) => /chưa áp 121/.test(s))'; then
  echo "KHÔNG ĐẠT phạm vi: tệp test phải đổi đúng một dòng lọc thành /chưa áp 121/"; loi=1
fi
if ! printf '%s' "$dong" | grep -q '"xep-hang-gia: chưa áp 121 — bỏ khoảng giá suy ra"'; then
  echo "KHÔNG ĐẠT phạm vi: chuỗi kỳ vọng của ca không còn nguyên"; loi=1
fi
out=$(bash scripts/pre-merge-check.sh . --slug khoang-gia-m2-suy-ra --base "$BASE" 2>&1)
if printf '%s' "$out" | grep -q 'VIOLATION \[khoang-gia-m2-suy-ra\]'; then
  echo "KHÔNG ĐẠT phạm vi: lưới trước-merge báo hồ sơ đã ký khoang-gia-m2-suy-ra"; printf '%s\n' "$out" | grep 'khoang-gia-m2-suy-ra' | head -3; loi=1
else
  echo "lưới trước-merge: không báo hồ sơ khoang-gia-m2-suy-ra"
fi
[ "$loi" = 0 ] && echo "ĐẠT phạm vi" || exit 1
