#!/usr/bin/env bash
# HT89 (AC-4): hàng này chỉ đổi thước và ghim lại GT5. Chưa gộp: soát origin/main...HEAD. Đã gộp: soát đúng merge commit đưa hồ sơ này vào main (cha thứ nhất → merge),
# không dò theo lời commit. Tệp được phép: tám tệp thước của GT5, hồ sơ này, thiết kế, lộ trình và bản đồ sinh từ máy, sổ giới hạn.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
H=_acceptance/sua-thuoc-gt5-gom-tin; G=_acceptance/khoa-gom-hai-tang/probes
loc() { grep -vE "^($G/((cong-tac|duong-noi|phan-khu|thuoc)\.sh|gt5-(cay-dot-bien|trung-ma)(\.test)?\.mjs)|$H/.*|_acceptance/khoa-gom-hai-tang/(evidence-report\.md|run-log\.jsonl)|docs/superpowers/specs/2026-12-24-sua-thuoc-gt5-gom-tin-design\.md|docs/plan/lo-trinh\.json|PRODUCT-MAP\.md|LO-TRINH\.html|_acceptance/so-gioi-han\.tsv)$"; }
for x in pipeline/transform-zalo.mjs _acceptance/khoa-gom-hai-tang/evals.yaml _acceptance/khoa-gom-hai-tang/contract.md $G/gt5-thuoc.mjs $G/gt5-db.mjs; do
  [ "$(printf '%s\n' "$x" | loc)" = "$x" ] || { echo "TỰ KIỂM HỎNG: bộ lọc cho qua $x"; exit 1; }; done
if git cat-file -e "origin/main:$H/contract.md" 2>/dev/null; then
  M=$(git log --first-parent -m --diff-filter=A --format=%H origin/main -- "$H/contract.md" | tail -1); [ -n "$M" ] || { echo "không tìm được merge commit"; exit 2; }
  GOC="$M^1"; SAU=$M; CHE="đã gộp ở $M"; TEP=$(git diff --name-only "$M^1" "$M") || exit 2
else G0=$(git merge-base origin/main HEAD) || exit 2; GOC=$G0; SAU=HEAD; CHE="chưa gộp, so với điểm rẽ $G0"; TEP=$(git diff --name-only "$G0" HEAD) || exit 2; fi
printf '%s\n' "$TEP" | sed 's/^/  đổi: /'
# Ba thước duong-noi, phan-khu, thuoc chỉ được thêm ngoặc nhọn quanh tên biến: bỏ mọi ngoặc nhọn ở hai phía thì phải trùng từng byte.
for t in duong-noi phan-khu thuoc; do
  [ "$(git show "$GOC:$G/$t.sh" | tr -d '{}' | shasum)" = "$(git show "$SAU:$G/$t.sh" | tr -d '{}' | shasum)" ] || { echo "NGOÀI PHẠM VI: $t.sh đổi nhiều hơn ngoặc nhọn quanh tên biến"; exit 1; }; done
# Hai tệp bằng chứng của GT5 chỉ được đổi theo đúng khuôn ghim lại.
node "$H/rang/ghim-lai.mjs" "$GOC" "$SAU" || exit 1
THUOC=$(printf '%s\n' "$TEP" | grep -c "^$G/")
[ "$THUOC" -gt 0 ] || { echo "không thấy tệp thước nào trong thay đổi ($CHE), không đo được"; exit 2; }
NGOAI=$(printf '%s\n' "$TEP" | loc || true)
[ -z "$NGOAI" ] || { echo "NGOÀI PHẠM VI ($CHE):"; printf '%s\n' "$NGOAI"; exit 1; }
echo "PHẠM VI ĐẠT ($CHE): $THUOC tệp thước của GT5, 0 tệp sản phẩm, hợp đồng, evals, chữ ký và kết quả cũ của GT5 không đổi"
