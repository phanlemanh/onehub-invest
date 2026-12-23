#!/usr/bin/env bash
# pham-vi.sh — E8 (AC-7): diff của nhánh không chạm đường đẩy cloud, migration chỉ đúng tệp 181; field_assertions, v_unit_thuoc_tinh không nằm trong danh
# sách đẩy (đọc CHỮ hằng FILL, không nạp sync-cloud.mjs). Chiều đỏ tự chạy: bản chép trong thư mục tạm có field_assertions phải thoát 1 nêu tên bảng.
# Rồi đo NỘI DUNG bản chiếu trước và sau --ghi trên cụm dùng một lần (db.sh DA77-AC-7), vì bản chiếu dựng từ phát biểu của căn mà tên bảng không lộ ra.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
source _acceptance/chuan-hoa-thuoc-tinh-can/probes/khong-cloud.sh
KIEM=_acceptance/chuan-hoa-thuoc-tinh-can/probes/pham-vi.mjs
GOC_NHANH=$(git merge-base HEAD origin/main) || exit 2
CHAM=$({ git diff --name-only "$GOC_NHANH"; git ls-files --others --exclude-standard; } | /usr/bin/grep -E '^(pipeline/(sync-cloud|push-ops-facts)\.mjs|db/migrations/)' | /usr/bin/grep -vFx db/migrations/181_ban_chieu_bo_so_bu.sql || true)
[ -z "$CHAM" ] || { echo "ĐỎ nhánh chạm: $CHAM" >&2; exit 1; }
echo "nhánh không chạm sync-cloud, push-ops-facts; migration chỉ có 181"
"${KHONG_CLOUD[@]}" node "$KIEM" pipeline/sync-cloud.mjs || exit $?
TAM="$(mktemp -d)"; trap 'rm -rf "$TAM" "$NHA_TRONG"' EXIT
sed 's/^export const FILL = \[/export const FILL = [ "field_assertions",/' pipeline/sync-cloud.mjs > "$TAM/ban-hong.txt"
RA=$("${KHONG_CLOUD[@]}" node "$KIEM" "$TAM/ban-hong.txt" 2>&1); MA=$?
[ "$MA" -eq 1 ] && [[ "$RA" == *"field_assertions"* ]] || { echo "chiều đỏ không đỏ (mã $MA): $RA" >&2; exit 1; }
echo "chiều đỏ: $RA"
bash _acceptance/chuan-hoa-thuoc-tinh-can/probes/db.sh DA77-AC-7
