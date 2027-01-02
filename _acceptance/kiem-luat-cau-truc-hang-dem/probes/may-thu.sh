#!/usr/bin/env bash
# may-thu.sh — LC3 E10b (AC-10): SAU KHI GỘP, trên máy thu, khi giữ khoá s4. Chỉ đọc: tám dòng của hôm nay đủ, không dòng nào không đo được, số bằng dem-so.sql.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
q() { docker exec -i -e PGPASSWORD=oneinvest -e PGOPTIONS='-c default_transaction_read_only=on' one-invest-db psql -U oneinvest -h localhost -d oneinvest -X -v ON_ERROR_STOP=1 "$@"; }
NGAY=$(TZ=Asia/Ho_Chi_Minh date +%F)
DONG=$(q -Atc "SELECT split_part(check_name, ':', 2) || ' ' || coalesce(detail::jsonb ->> 'so', 'khong-do-duoc') FROM dq_check_results
  WHERE check_name LIKE 'luat-danh-ba:L_' AND detail::jsonb ->> 'ngay' = '$NGAY' ORDER BY 1") || exit 2
DEM=$(q < _acceptance/kiem-luat-cau-truc-hang-dem/dem/dem-so.sql | awk -F'|' '/^luat /{gsub(/ /,"",$2); l=$2} /^so /{gsub(/ /,"",$2); print l, $2}' | sort) || exit 2
echo "dòng của $NGAY:"; echo "$DONG"; echo "câu đếm:"; echo "$DEM"
[ "$(echo "$DONG" | wc -l | tr -d ' ')" = 8 ] && [ "$DONG" = "$DEM" ] || { echo "may-thu: lệch hay thiếu dòng"; exit 1; }
echo "may-thu: đủ tám dòng, số bằng câu đếm"
