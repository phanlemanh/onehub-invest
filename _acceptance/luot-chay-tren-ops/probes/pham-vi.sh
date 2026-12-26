#!/usr/bin/env bash
# pham-vi.sh — BT6b AC-8 (E9): nhánh không chạm đường lên máy chủ, migration hay API Ops. So với điểm rẽ nhánh từ origin/main (vắng thì main).
# Đối chứng chạy trước: cùng hàm kiểm trên danh sách tệp cấy sync-cloud.mjs phải đỏ và nêu tệp.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
CAM='^(pipeline/push-ops-facts\.mjs|pipeline/sync-cloud\.mjs|scripts/cloud-sync\.sh|db/migrations/|app/src/app/api/v1/ops/)'
kiem() { local cham; cham="$(/usr/bin/grep -E "$CAM" || true)"; [ -z "$cham" ] || { echo "pham-vi: nhánh chạm tệp cấm: $cham"; return 1; }; }
DC="$(printf 'app/x.tsx\npipeline/sync-cloud.mjs\n' | kiem)" && { echo "pham-vi: đối chứng hỏng, tệp cấy không bị bắt" >&2; exit 3; }
echo "đối chứng: $DC"
MOC="$(git merge-base HEAD origin/main 2>/dev/null || git merge-base HEAD main 2>/dev/null)" && [ -n "$MOC" ] \
  || { echo "pham-vi: không tính được điểm rẽ nhánh" >&2; exit 3; }
TEP="$(git diff --name-only "$MOC" HEAD)" || exit 3
[ -n "$TEP" ] || { echo "pham-vi: nhánh không có tệp nào đổi, không có gì để kiểm" >&2; exit 3; }
printf '%s\n' "$TEP" | kiem || exit 1
echo "pham-vi: sạch — $(printf '%s\n' "$TEP" | wc -l | tr -d ' ') tệp đổi từ ${MOC:0:9}, không tệp nào thuộc đường lên máy chủ, migration hay API Ops"
