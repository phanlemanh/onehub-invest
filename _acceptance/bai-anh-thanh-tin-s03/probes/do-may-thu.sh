#!/usr/bin/env bash
# do-may-thu.sh — GT9 E10 (AC-10): đo trên BẢN CHÉP DB máy thu. db-thu --chay chép oneinvest của máy đang chạy sang DB của
# riêng lượt rồi xoá khi xong — số chỉ có nghĩa khi chạy trên MÁY THU (Mac mini); trên máy khác bản chép không phải dữ liệu thu.
# Chép DB lượt trên máy thu cần khoá s4 của đợt (xin trước, ước ~25′); kết quả ở .acceptance-runs/bai-anh-thanh-tin-s03/.
#
# M5 (vòng 5, GS 04/12, cùng khuôn E8 của NG0): DB oneinvest của M5 không phải dữ liệu thu; bản chép máy thu nằm ở
# oneinvest_may_thu. Đặt GT9_NGUON=oneinvest_may_thu để chép từ đó bằng pg_dump (như db-thu.sh), chạy probe, xoá DB lượt
# (trap EXIT). Máy chủ Postgres cho probe lấy từ DBV_PG_SERVER (URL đầy đủ, không tên DB), mặc định :5433 — cổng 5433 của
# M5 không ổn định. Vắng GT9_NGUON thì đường cũ y nguyên (db-thu.sh --chay trên Mac mini).
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$ROOT"
NGUON="${GT9_NGUON:-}"
if [ -z "$NGUON" ]; then
  exec bash db/db-thu.sh oneinvest_suite_gt9m --chay node _acceptance/bai-anh-thanh-tin-s03/probes/do-may-thu.mjs
fi
[[ "$NGUON" =~ ^oneinvest_[a-z0-9_]+$ ]] || { echo "do-may-thu: GT9_NGUON phải dạng oneinvest_<…>, có «$NGUON»" >&2; exit 2; }
TEN=oneinvest_suite_gt9m_$$
MAY_CHU="${DBV_PG_SERVER:-postgres://oneinvest:oneinvest@localhost:5433}"
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
trap '"${DX[@]}" dropdb -U oneinvest -h localhost --if-exists --force "$TEN" >/dev/null 2>&1 || echo "do-may-thu: chưa xoá được $TEN" >&2' EXIT
"${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$TEN"
"${DX[@]}" createdb -U oneinvest -h localhost "$TEN"
"${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
  --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights $NGUON \
  | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $TEN" >/dev/null
"${DX[@]}" psql -U oneinvest -h localhost -q -d "$TEN" -c "ANALYZE" >/dev/null
echo "do-may-thu: chép $NGUON sang $TEN xong"
DATABASE_URL="${MAY_CHU%/}/$TEN" node _acceptance/bai-anh-thanh-tin-s03/probes/do-may-thu.mjs "$@"
