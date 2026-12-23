#!/usr/bin/env bash
# ban-chep.sh <ba-o|the-s08|do-tuoi|s11-s07|test-so-nguon|s07-con-nguyen|chon-nguon> — đo 179 trên bản chép DB máy thu của riêng lượt,
# xoá khi xong. Không bao giờ ghi vào DB nguồn. Khuôn: _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh.
# Nguồn chép: HT11_NGUON có thì dùng; tệp vai máy VAI=may-phat-trien → oneinvest_may_thu (M5; thiếu DB ấy thì thoát 2, không rơi về
# oneinvest của M5); còn lại → oneinvest (Mac mini, qua db-thu.sh --chay, cần khoá s4 của đợt). Sai đối số thoát 2.
set -uo pipefail
LENH="${1:-}"
case "$LENH" in ba-o|the-s08|do-tuoi|s11-s07|test-so-nguon|s07-con-nguyen|chon-nguon) ;; *)
  echo "cách dùng: ban-chep.sh <ba-o|the-s08|do-tuoi|s11-s07|test-so-nguon|s07-con-nguyen>" >&2; exit 2 ;; esac
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$GOC" || exit 2
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
TEP="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}"; VAI=""
[ -f "$TEP" ] && VAI=$(sed -n 's/^VAI=//p' "$TEP" | tail -1 | tr -d "\"' ")
if [ -n "${HT11_NGUON:-}" ]; then NGUON="$HT11_NGUON"; elif [ "$VAI" = may-phat-trien ]; then NGUON=oneinvest_may_thu; else NGUON=oneinvest; fi
echo "ban-chep: nguồn chép $NGUON"
[ "$LENH" = chon-nguon ] && exit 0
CHAY=(app/node_modules/.bin/tsx --tsconfig app/tsconfig.json _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.mts "$LENH")
[ -x "${CHAY[0]}" ] || { echo "ban-chep: thiếu ${CHAY[0]}" >&2; exit 2; }
if [ "$NGUON" = oneinvest ]; then exec bash db/db-thu.sh oneinvest_suite_ht11_mt --chay "${CHAY[@]}"; fi
[[ "$NGUON" =~ ^oneinvest_[a-z0-9_]+$ ]] || { echo "ban-chep: nguồn phải dạng oneinvest_<…>, có «$NGUON»" >&2; exit 2; }
"${DX[@]}" psql -U oneinvest -h localhost -At -d postgres -c "SELECT 1 FROM pg_database WHERE datname = '$NGUON'" | /usr/bin/grep -q 1 \
  || { echo "ban-chep: không có DB $NGUON" >&2; exit 2; }
TEN="oneinvest_suite_ht11_mt_$$"
trap '"${DX[@]}" dropdb -U oneinvest -h localhost --force --if-exists "$TEN" >/dev/null 2>&1 || echo "ban-chep: chưa xoá được $TEN"' EXIT
"${DX[@]}" createdb -U oneinvest -h localhost "$TEN" || exit 2
"${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
  --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights $NGUON | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $TEN" >/dev/null || exit 2
"${DX[@]}" psql -U oneinvest -h localhost -q -d "$TEN" -c ANALYZE >/dev/null || exit 2
DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN" "${CHAY[@]}"
