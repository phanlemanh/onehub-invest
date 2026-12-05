#!/usr/bin/env bash
# may-thu.sh — NG1 E5 (mot-tin) và E6 (ca-tap) trên bản chép DB máy thu dùng một lần (khuôn pipeline/scripts/gan-tin-db.sh: nguồn
# theo vai máy, không chạm DB nguồn), áp migration mới qua apGanTin, đo, xoá bản chép khi xong (trap EXIT).
# Chạm DB: chỉ chạy dưới s4 trên Mac mini hay ở soát M5.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
che_do="${1:?dùng: may-thu.sh <mot-tin|ca-tap>}"
case "$che_do" in mot-tin) TEN=oneinvest_suite_ng1m ;; ca-tap) TEN=oneinvest_suite_ng1c ;; *) echo "may-thu.sh: chế độ lạ «$che_do»"; exit 2 ;; esac
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
read -r NGUON NGUON_TU < <(bash "$ROOT/pipeline/scripts/gan-tin-db.sh" chon-nguon | sed -n 's/^gan-tin-db: nguồn chép \([^ ]*\) (từ \(.*\))$/\1 \2/p')
[ -n "${NGUON:-}" ] || { echo "may-thu: không chọn được nguồn chép"; exit 1; }
echo "may-thu: nguồn chép $NGUON (từ $NGUON_TU) → $TEN"
trap '"${DX[@]}" dropdb -U oneinvest -h localhost --force --if-exists "$TEN" >/dev/null 2>&1 || echo "may-thu: chưa xoá được $TEN"' EXIT
if [ "$NGUON" = oneinvest ]; then
  bash "$ROOT/db/db-thu.sh" "$TEN"
  # pg_dump không mang thống kê: thiếu ANALYZE thì lần áp đầu chọn kế hoạch tệ (Mac mini 05/12: 462,8 s, M5 có ANALYZE: 26,7 s).
  "${DX[@]}" psql -U oneinvest -h localhost -q -d "$TEN" -c "ANALYZE" >/dev/null
else
  [[ "$NGUON" =~ ^oneinvest_[a-z0-9_]+$ ]] || { echo "may-thu: nguồn phải dạng oneinvest_<…>, có «$NGUON»" >&2; exit 2; }
  "${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$TEN"
  "${DX[@]}" createdb -U oneinvest -h localhost "$TEN"
  "${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
    --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights $NGUON \
    | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $TEN" >/dev/null
  "${DX[@]}" psql -U oneinvest -h localhost -q -d "$TEN" -c "ANALYZE" >/dev/null
fi
export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"
if [ "$che_do" = mot-tin ]; then
  node "$ROOT/_acceptance/noi-gan-doc-theo-mot-tin/probes/may-thu.mjs" mot-tin
else
  node "$ROOT/_acceptance/noi-gan-doc-theo-mot-tin/probes/may-thu.mjs" ap
  (cd "$ROOT/app" && node --import tsx "$ROOT/_acceptance/noi-gan-doc-theo-mot-tin/probes/may-thu-ca-tap.mts")
fi
