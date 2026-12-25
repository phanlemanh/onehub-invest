#!/usr/bin/env bash
# pham-vi.sh — NK2 AC-5 (E8): nhánh không chạm đường cloud (push-ops-facts, sync-cloud, cloud-sync.sh, cloud-sync-do.sh) và không thêm migration. So với merge-base với
# origin/main (vắng thì main). Đối chứng chạy trước: cùng hàm kiểm trên danh sách tệp cấy sync-cloud.mjs phải thoát 1 nêu tên tệp.
set -uo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$GOC" || exit 2
CAM='^(pipeline/push-ops-facts\.mjs|pipeline/sync-cloud\.mjs|scripts/cloud-sync\.sh|scripts/cloud-sync-do\.sh|db/migrations/)'
kiem() { local cham; cham="$(/usr/bin/grep -E "$CAM" || true)"; [ -z "$cham" ] || { echo "pham-vi: nhánh chạm tệp cấm: $cham" >&2; return 1; }; }
printf 'app/x.tsx\npipeline/sync-cloud.mjs\n' | kiem 2>/dev/null && { echo "pham-vi: đối chứng hỏng — danh sách cấy sync-cloud.mjs không bị bắt" >&2; exit 3; }
BASE="$(git merge-base HEAD origin/main 2>/dev/null || git merge-base HEAD main)" || { echo "pham-vi: không tìm được merge-base" >&2; exit 2; }
git diff --name-only "$BASE" HEAD | kiem || exit 1
echo "pham-vi: sạch — $(git diff --name-only "$BASE" HEAD | wc -l | tr -d ' ') tệp đổi từ ${BASE:0:9}, không tệp nào thuộc đường cloud hay migration"
