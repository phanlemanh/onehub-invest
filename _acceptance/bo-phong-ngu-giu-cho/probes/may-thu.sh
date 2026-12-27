#!/usr/bin/env bash
# may-thu.sh [chon-nguon] — E2, E5, E8, E13 (AC-2, AC-5, AC-7, AC-10): đo trên bản chép DB máy thu của riêng lượt, xoá khi xong. Không chạy trên DB dùng chung.
# Nguồn chép (khuôn pipeline/scripts/gan-tin-db.sh): TTC_NGUON có thì dùng; không thì tệp vai máy VAI=may-phat-trien → oneinvest_may_thu
# (M5; thiếu DB ấy thì thoát 2, không rơi về oneinvest của M5); còn lại → oneinvest (Mac mini, qua db-thu.sh --chay, cần khoá s4 của đợt).
set -uo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$GOC" || exit 2
# Bỏ khoá cloud khỏi môi trường của mọi lệnh dưới đây; HOME giữ nguyên vì docker cần, còn lệnh S16 và lệnh bù chạy với HOME không có (may-thu.mjs).
while IFS= read -r b; do unset "$b"; done < <(env | sed -nE 's/^((SUPABASE|CLOUD|VERCEL)_[A-Za-z0-9_]*)=.*/\1/p')
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
TEP="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}"; VAI=""
[ -f "$TEP" ] && VAI=$(sed -n 's/^VAI=//p' "$TEP" | tail -1 | tr -d "\"' ")
if [ -n "${TTC_NGUON:-}" ]; then NGUON="$TTC_NGUON"; elif [ "$VAI" = may-phat-trien ]; then NGUON=oneinvest_may_thu; else NGUON=oneinvest; fi
echo "may-thu: nguồn chép $NGUON"
[ "${1:-}" = chon-nguon ] && exit 0
mkdir -p .acceptance-runs/bo-phong-ngu-giu-cho
LENH=(node _acceptance/bo-phong-ngu-giu-cho/probes/may-thu.mjs)
if [ "$NGUON" = oneinvest ]; then exec bash db/db-thu.sh oneinvest_suite_da84_mt --chay "${LENH[@]}"; fi
[[ "$NGUON" =~ ^oneinvest_[a-z0-9_]+$ ]] || { echo "may-thu: nguồn phải dạng oneinvest_<…>, có «$NGUON»" >&2; exit 2; }
"${DX[@]}" psql -U oneinvest -h localhost -At -d postgres -c "SELECT 1 FROM pg_database WHERE datname = '$NGUON'" | /usr/bin/grep -q 1 \
  || { echo "may-thu: không có DB $NGUON" >&2; exit 2; }
# Ổ của cụm phải còn hơn hai lần cỡ DB nguồn, không thì chép giữa chừng làm đầy ổ của mọi lượt khác.
CO=$("${DX[@]}" psql -U oneinvest -h localhost -At -d postgres -c "SELECT pg_database_size('$NGUON') / 1024") || exit 2
O_DB=$("${DX[@]}" psql -U oneinvest -h localhost -At -d postgres -c "SHOW data_directory") || exit 2
CON=$("${DX[@]}" df -Pk "$O_DB" | awk 'NR == 2 { print $4 }')
[[ "$CON" =~ ^[0-9]+$ ]] || { echo "may-thu: không đọc được chỗ trống của ổ DB" >&2; exit 2; }
echo "may-thu: DB nguồn $((CO / 1048576)) GB, ổ còn $((CON / 1048576)) GB"
[ "$CON" -gt $((CO * 2)) ] || { echo "may-thu: ổ DB không đủ chỗ để chép, chưa chép gì" >&2; exit 2; }
TEN="oneinvest_suite_da84_mt_$$"
trap '"${DX[@]}" dropdb -U oneinvest -h localhost --force --if-exists "$TEN" >/dev/null 2>&1 || echo "may-thu: chưa xoá được $TEN"' EXIT
"${DX[@]}" createdb -U oneinvest -h localhost "$TEN" || exit 2
"${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
  --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights $NGUON | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $TEN" >/dev/null || exit 2
"${DX[@]}" psql -U oneinvest -h localhost -q -d "$TEN" -c ANALYZE >/dev/null || exit 2
DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN" "${LENH[@]}"
