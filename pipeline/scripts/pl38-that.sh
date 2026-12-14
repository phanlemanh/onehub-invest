#!/usr/bin/env bash
# pl38-that.sh — PL38 E8: lượt nhỏ S06 trên bản chép DB máy thu dùng một lần; không chạm DB nguồn. Xoá bản chép khi xong.
# Nguồn chép: PL38_NGUON → tệp vai máy (VAI=may-phat-trien và có oneinvest_may_thu) → oneinvest. Khuôn gan-tin-db.sh (VT1).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
TEN="oneinvest_p2_pl38_that"
chon_nguon() {
  if [ -n "${PL38_NGUON:-}" ]; then echo "$PL38_NGUON"; return; fi
  local tep="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" vai="" co
  [ -f "$tep" ] && vai=$(sed -n 's/^VAI=//p' "$tep" | tail -1 | tr -d "\"' ")
  co=$("${DX[@]}" psql -U oneinvest -h localhost -At -d postgres -c "SELECT 1 FROM pg_database WHERE datname = 'oneinvest_may_thu'" 2>/dev/null || true)
  if [ "$vai" = may-phat-trien ] && [ "$co" = 1 ]; then echo oneinvest_may_thu; else echo oneinvest; fi
}
NGUON="$(chon_nguon)"
[[ "$NGUON" =~ ^oneinvest(_[a-z0-9_]+)?$ ]] && [ "$NGUON" != "$TEN" ] || { echo "pl38-that: nguồn chép lạ «$NGUON»" >&2; exit 2; }
echo "pl38-that: nguồn chép $NGUON"
trap '"${DX[@]}" dropdb -U oneinvest -h localhost --force --if-exists "$TEN" >/dev/null 2>&1 || echo "pl38-that: chưa xoá được $TEN"' EXIT
if [ "$NGUON" = oneinvest ]; then
  bash "$ROOT/db/db-thu.sh" "$TEN"
else
  "${DX[@]}" dropdb -U oneinvest -h localhost --force --if-exists "$TEN"
  "${DX[@]}" createdb -U oneinvest -h localhost "$TEN"
  "${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
    --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights $NGUON \
    | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $TEN" >/dev/null
  "${DX[@]}" psql -U oneinvest -h localhost -q -d "$TEN" -c "ANALYZE" >/dev/null
fi
cd "$ROOT/pipeline"
DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN" node scripts/so-luot-nho-s06.mjs
