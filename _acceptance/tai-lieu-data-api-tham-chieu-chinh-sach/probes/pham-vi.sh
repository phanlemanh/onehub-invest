#!/usr/bin/env bash
# PB30 E13 (AC-10): nhánh không chạm năm tệp mà PB28 (/v1/me) đang sửa. Hàm soát nhận danh sách tệp đổi trên stdin.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
CAM=(data-api/src/app.ts data-api/src/contract/route-layers.ts data-api/src/contract/openapi.ts data-api/test/bang-duong-lop.test.ts data-api/test/khoa-khach.test.ts)
soat() { local loi=0 f c; while IFS= read -r f; do for c in "${CAM[@]}"; do [ "$f" = "$c" ] && { echo "PB30 chạm tệp của PB28: $f"; loi=1; }; done; done; return $loi; }
# Chiều đỏ trên cùng hàm soát: danh sách giả có app.ts phải đỏ đúng thông điệp.
do=$(printf 'data-api/src/docs/pages.ts\ndata-api/src/app.ts\n' | soat || true)
[ "$do" = "PB30 chạm tệp của PB28: data-api/src/app.ts" ] || { echo "PB30 hàm soát phạm vi không bắt tệp cấm"; exit 1; }
BASE=$(git merge-base HEAD origin/main)
git diff --name-only "$BASE" HEAD | soat || exit 1
echo "ĐẠT phạm vi (gốc $BASE)"
