# dung-thu.sh — nguồn chép DB thử của các phép đo GT5 (source từ cong-tac.sh, phan-khu.sh, chay-thu.sh).
# dung_thu <oneinvest_gt5_*>:
#   GT5_NGUON vắng → bash db/db-thu.sh: chép DB oneinvest của chính máy (đúng trên máy thu).
#   GT5_NGUON=<db> → CREATE DATABASE <tên> TEMPLATE <db>. Trên M5 đặt GT5_NGUON=oneinvest_may_thu: bản chép DB máy thu đã đẩy
#   sang M5 (docs/ops/hai-may.md), không phải DB oneinvest riêng của M5. Chỉ nhận oneinvest_may_thu hoặc oneinvest_suite_*.
dung_thu() {
  [[ "$1" =~ ^oneinvest_gt5_[a-z0-9_]+$ ]] || { echo "ĐỎ: DB thử phải là oneinvest_gt5_* ($1)"; return 2; }
  if [ -z "${GT5_NGUON:-}" ]; then bash db/db-thu.sh "$1" >/dev/null; return; fi
  [[ "$GT5_NGUON" =~ ^oneinvest_(may_thu|suite_[a-z0-9_]+)$ ]] || { echo "ĐỎ: GT5_NGUON chỉ nhận oneinvest_may_thu hay oneinvest_suite_* ($GT5_NGUON)"; return 2; }
  docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d postgres -v ON_ERROR_STOP=1 -q \
    -c "DROP DATABASE IF EXISTS $1 WITH (FORCE)" -c "CREATE DATABASE $1 TEMPLATE $GT5_NGUON" >/dev/null || return 1
  echo "  DB thử $1 dựng từ $GT5_NGUON"
}
