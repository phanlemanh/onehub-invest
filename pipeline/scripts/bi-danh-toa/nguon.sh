# nguon.sh — DA75: chọn DB nguồn của phép đo dữ liệu thật và chép nó (source từ do-that-kiem.sh và dien-tap.sh; khuôn chon_nguon của GCQ1).
# DA75_NGUON có thì dùng; không thì tệp vai máy (HAI_MAY_ENV, mặc định ~/.config/onehub/hai-may.env) VAI=may-phat-trien và DB
# oneinvest_may_thu tồn tại → oneinvest_may_thu (M5); còn lại → oneinvest (máy thu).
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
chon_nguon() {
  if [ -n "${DA75_NGUON:-}" ]; then echo "$DA75_NGUON"; return; fi
  local tep="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" vai=""
  [ -f "$tep" ] && vai=$(sed -n 's/^VAI=//p' "$tep" | tail -1 | tr -d "\"' ")
  if [ "$vai" = may-phat-trien ] && "${DX[@]}" psql -U oneinvest -h localhost -At -d postgres \
      -c "SELECT 1 FROM pg_database WHERE datname = 'oneinvest_may_thu'" 2>/dev/null | grep -q 1; then echo oneinvest_may_thu; return; fi
  echo oneinvest
}
# chep_nguon <nguồn> <DB đích oneinvest_suite_*>
chep_nguon() {
  [[ "$2" =~ ^oneinvest_suite_[a-z0-9_]+$ && "$1" != "$2" ]] || { echo "DB đích phải dạng oneinvest_suite_<…>, có «$2»" >&2; return 2; }
  if [ "$1" = oneinvest ]; then bash db/db-thu.sh "$2" >/dev/null; return; fi
  [[ "$1" =~ ^oneinvest_[a-z0-9_]+$ ]] || { echo "nguồn chép phải dạng oneinvest_<…>, có «$1»" >&2; return 2; }
  "${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$2" && "${DX[@]}" createdb -U oneinvest -h localhost "$2" &&
  "${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
    --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights $1 | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $2" >/dev/null &&
  "${DX[@]}" psql -U oneinvest -h localhost -q -d "$2" -c "ANALYZE" >/dev/null
}
