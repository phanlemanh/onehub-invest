#!/usr/bin/env bash
# cum-co-du-lieu.sh — chạy một lệnh trên cụm PostGIS dùng một lần CÓ dữ liệu thật và 141 (GS 03/12): db-thu --chay-trong dựng cụm, bước
# dựng ở dưới nạp bản chép oneinvest_may_thu rồi áp 141 NGAY TRONG cụm ấy. Không nạp 141 vào one-invest-db (141 tạo role cấp cụm).
#   bash cum-co-du-lieu.sh oneinvest_suite_<tên> <lệnh…>
# Nguồn là tên cố định, không có đường lùi: máy không có bản chép oneinvest_may_thu (Mac mini) thì thoát 3, không bao giờ đọc DB chung.
# Loại đúng lược đồ «topology» lúc dump (ảnh PostGIS đã có sẵn); pg_restore --exit-on-error: mọi lỗi nạp khác làm lệnh đỏ.
set -euo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
DK="${DB_THU_DOCKER:-docker}"
NGUON=oneinvest_may_thu
if [ "${1:-}" = "__nap" ]; then
  TEN="${DATABASE_URL##*/}"; TEN="${TEN%%\?*}"
  case "$TEN" in oneinvest_suite_*) ;; *) echo "cum-co-du-lieu: từ chối DB «$TEN»"; exit 9;; esac
  [ "${DB_THU_CONTAINER:?}" != "one-invest-db" ] || { echo "cum-co-du-lieu: từ chối container chung"; exit 9; }
  CT=("$DK" exec -i -e PGPASSWORD=oneinvest "$DB_THU_CONTAINER")
  "$DK" exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -h 127.0.0.1 -U oneinvest -d "$NGUON" -Fc -Z1 --no-owner --no-acl --exclude-schema=topology \
    | "${CT[@]}" pg_restore -h 127.0.0.1 -U oneinvest -d "$TEN" --no-owner --no-acl --exit-on-error
  "${CT[@]}" psql -h 127.0.0.1 -U oneinvest -d "$TEN" -v ON_ERROR_STOP=1 -q < "$GOC/db/migrations/141_khach_api.sql"
  so=$("${CT[@]}" psql -h 127.0.0.1 -U oneinvest -d "$TEN" -At -v ON_ERROR_STOP=1 <<< "SELECT (SELECT count(*) FROM sale_offers) || ' ' || (SELECT count(*) FROM listings) || ' ' || (SELECT count(*) FROM media) || ' ' || (to_regclass('public.api_keys') IS NOT NULL)")
  echo "cum-co-du-lieu: tin, căn ngắn hạn, ảnh, có 141 = $so" >&2
  read -r tin can anh co141 <<< "$so"
  [ "$tin" -gt 0 ] && [ "$can" -gt 0 ] && [ "$anh" -gt 0 ] && [ "$co141" = "true" ] || { echo "cum-co-du-lieu: dữ liệu nạp thiếu"; exit 8; }
  exit 0
fi
co=$("$DK" exec -i -e PGPASSWORD=oneinvest one-invest-db psql -h 127.0.0.1 -U oneinvest -d postgres -At <<< "SELECT count(*) FROM pg_database WHERE datname = '$NGUON'" 2>/dev/null || echo 0)
[ "$co" = "1" ] || { echo "cum-co-du-lieu: không có bản chép $NGUON ở máy này — lệnh không chạy"; exit 3; }
TEN="${1:?tên cụm}"; shift
export DB_THU_TRONG_INIT="bash '$GOC/_acceptance/data-api-kiem-khoa-khach-tu-db/probes/cum-co-du-lieu.sh' __nap >&2"
exec bash "$GOC/db/db-thu.sh" "$TEN" --chay-trong "$@"
