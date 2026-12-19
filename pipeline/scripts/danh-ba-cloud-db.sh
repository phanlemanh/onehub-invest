#!/usr/bin/env bash
# danh-ba-cloud-db.sh — DN4 danh bạ lên cloud: phép đo trên bản chép DB máy thu (DB của riêng lượt, xoá khi xong).
#   dem    E2, E14: áp migration 173, đếm năm view so luật trên bảng gốc, thuộc tính 200 căn mẫu, quét mã sống; rồi hai chiều đỏ
#          (--doi-chung: luật bỏ L4 phải lệch; --cay: cấy một mã làm tên toà phải bị quét ra). Thoát khác 0 khi một bước đỏ.
#   dung   E11: so route /v1/properties mới với route PB6 của origin/main trên cùng bản chép (pipeline/scripts/so-route-danh-ba.mjs).
#   do-sync  DN8 E6: ước một lượt sync trọn có năm bảng chiếu (pipeline/scripts/do-sync-ban-chieu.mjs, ghi .acceptance-runs/<slug>/do-sync-m5.txt),
#          rồi chiều đỏ --tran 1 --khong-ghi phải thoát 1 với «quá trần». Không gọi cloud.
# Nguồn chép theo db/db-thu.sh (máy thu: oneinvest; M5: oneinvest_may_thu). Chỉ in số đếm, không in mã hay tên.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
che_do="${1:?dùng: danh-ba-cloud-db.sh <dem|dung|do-sync>}"
cd "$ROOT"
case "$che_do" in
  dem)
    exec bash db/db-thu.sh oneinvest_suite_dn4c --chay sh -c \
      'cd pipeline && node scripts/dem-danh-ba-cloud.mjs && node scripts/dem-danh-ba-cloud.mjs --doi-chung && node scripts/dem-danh-ba-cloud.mjs --cay'
    ;;
  dung)
    # Bản route cũ: data-api của origin/main chép ra thư mục tạm, dùng chung node_modules của data-api/ (symlink).
    git fetch -q origin main || true
    TAM="$(mktemp -d "${TMPDIR:-/tmp}/dn4-route-cu.XXXXXX")"
    trap 'rm -rf "$TAM"' EXIT
    git archive origin/main data-api | tar -x -C "$TAM"
    ln -s "$ROOT/data-api/node_modules" "$TAM/data-api/node_modules"
    export DN4_ROUTE_CU="$TAM/data-api"
    # Chạy xanh, rồi chiều đỏ (--cay-lech) phải thoát 1 và gọi đúng khoá bị cấy. Cả hai trên cùng một DB lượt.
    bash db/db-thu.sh oneinvest_suite_dn4d --chay sh -c '
      cd data-api || exit 2
      node --import tsx ../pipeline/scripts/so-route-danh-ba.mjs --cu "$DN4_ROUTE_CU" --moi . || exit 1
      ra="$(node --import tsx ../pipeline/scripts/so-route-danh-ba.mjs --cu "$DN4_ROUTE_CU" --moi . --cay-lech 2>&1)" && {
        echo "so-route-danh-ba: chiều đỏ --cay-lech lại thoát 0" >&2; exit 1; }
      printf "%s\n" "$ra" | grep -q "CHẶN toa unitCount" || {
        printf "%s\n" "$ra" >&2; echo "so-route-danh-ba: chiều đỏ không gọi tên khoá bị cấy (toa unitCount)" >&2; exit 1; }
      echo "so-route-danh-ba: chiều đỏ --cay-lech đỏ đúng khoá"'
    ;;
  do-sync)
    exec bash db/db-thu.sh oneinvest_suite_dn4o --chay sh -c '
      node pipeline/scripts/do-sync-ban-chieu.mjs || exit 1
      ra="$(node pipeline/scripts/do-sync-ban-chieu.mjs --tran 1 --khong-ghi 2>&1)" && {
        echo "do-sync-ban-chieu: chiều đỏ --tran 1 lại thoát 0" >&2; exit 1; }
      printf "%s\n" "$ra" | grep -q "quá trần" || {
        printf "%s\n" "$ra" >&2; echo "do-sync-ban-chieu: chiều đỏ không có chữ «quá trần»" >&2; exit 1; }
      echo "do-sync-ban-chieu: chiều đỏ đỏ đúng"'
    ;;
  *)
    echo "danh-ba-cloud-db: chế độ không biết «$che_do» (dem | dung | do-sync)" >&2
    exit 2
    ;;
esac
