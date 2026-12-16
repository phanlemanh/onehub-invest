#!/usr/bin/env bash
# danh-ba-cloud-db.sh — DN4 danh bạ lên cloud: phép đo trên bản chép DB máy thu (DB của riêng lượt, xoá khi xong).
#   dem    E2, E14: áp migration 173, đếm năm view so luật trên bảng gốc, thuộc tính 200 căn mẫu, quét mã sống; rồi hai chiều đỏ
#          (--doi-chung: luật bỏ L4 phải lệch; --cay: cấy một mã làm tên toà phải bị quét ra). Thoát khác 0 khi một bước đỏ.
#   dung   E11: so route /v1/properties mới với route PB6 của origin/main trên cùng bản chép (pipeline/scripts/so-route-danh-ba.mjs).
# Nguồn chép theo db/db-thu.sh (máy thu: oneinvest; M5: oneinvest_may_thu). Chỉ in số đếm, không in mã hay tên.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
che_do="${1:?dùng: danh-ba-cloud-db.sh <dem|dung>}"
cd "$ROOT"
case "$che_do" in
  dem)
    exec bash db/db-thu.sh oneinvest_suite_dn4c --chay sh -c \
      'cd pipeline && node scripts/dem-danh-ba-cloud.mjs && node scripts/dem-danh-ba-cloud.mjs --doi-chung && node scripts/dem-danh-ba-cloud.mjs --cay'
    ;;
  dung)
    exec bash pipeline/scripts/so-route-danh-ba.sh
    ;;
  *)
    echo "danh-ba-cloud-db: chế độ không biết «$che_do» (dem | dung)" >&2
    exit 2
    ;;
esac
