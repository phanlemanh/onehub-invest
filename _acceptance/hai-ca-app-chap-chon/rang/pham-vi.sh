#!/usr/bin/env bash
# AC-5: vòng này chỉ đổi hai tệp test, cùng hồ sơ, bản thiết kế và trang lộ trình.
# Chưa gộp (origin/main chưa có hồ sơ này): soát trọn diff của nhánh. Đã gộp: soát các commit mang tên hồ sơ, để lượt
# ghim lại về sau trên nhánh khác vẫn đo đúng vòng này chứ không đo nhánh đang đứng.
set -euo pipefail
cd "$(dirname "$0")/../../.."
SLUG=hai-ca-app-chap-chon
MA='^app/tests/(api-surface-tep-an|do-lam-giau)[.]test[.]tsx$'
HO_SO='^(_acceptance/|docs/superpowers/specs/2026-12-24-hai-ca-app-chap-chon-design[.]md$|docs/plan/lo-trinh[.]json$|PRODUCT-MAP[.]md$|LO-TRINH[.]html$)'
ngoai() { grep -Ev "$MA" | grep -Ev "$HO_SO" || true; }
[ "$(printf 'app/src/lib/deals.ts\npipeline/scripts/do3-dung-thu.mjs\napp/tests/do-lam-giau.test.tsx\n' | ngoai | tr '\n' ' ')" = "app/src/lib/deals.ts pipeline/scripts/do3-dung-thu.mjs " ] || { echo "TỰ KIỂM HỎNG"; exit 1; }
git rev-parse -q --verify origin/main >/dev/null || { echo "PHẠM VI KHÔNG ĐO ĐƯỢC: không có origin/main"; exit 1; }
if git cat-file -e "origin/main:_acceptance/$SLUG/contract.md" 2>/dev/null; then
  kieu="đã gộp, soát theo commit"
  ds=$(git log --no-merges --format= --name-only --fixed-strings --grep="$SLUG" HEAD | sort -u | sed '/^$/d')
else
  kieu="chưa gộp, soát diff của nhánh"
  ds=$(git diff --name-only "$(git merge-base HEAD origin/main)" HEAD)
fi
la=$(printf '%s\n' "$ds" | sed '/^$/d' | ngoai)
[ -z "$la" ] || { echo "NGOÀI PHẠM VI ($kieu):"; echo "$la"; exit 1; }
n=$(printf '%s\n' "$ds" | grep -Ec "$MA" || true)
[ "$n" = 2 ] || { echo "PHẠM VI THIẾU ($kieu): $n tệp test, cần 2"; exit 1; }
echo "PHẠM VI ĐẠT ($kieu): 2 tệp test"; printf '%s\n' "$ds" | grep -E "$MA"
