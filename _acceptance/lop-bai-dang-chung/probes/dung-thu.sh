# dung-thu.sh — DB thử của các phép đo GT2 (source từ khop-cu.sh, ba-noi-truoc-sau.sh, ba-noi.sh, so-truoc-sau.sh). Khuôn chép từ
# khoa-gom-hai-tang/probes/dung-thu.sh (GT5).
# dung_thu <oneinvest_gt2_*>:
#   GT2_NGUON vắng → bash db/db-thu.sh: chép DB oneinvest của chính máy (đúng trên máy thu, chỉ khi giữ s4).
#   GT2_NGUON=<db> → CREATE DATABASE <tên> TEMPLATE <db>. Trên M5 đặt GT2_NGUON=oneinvest_may_thu (bản chép DB máy thu).
#   Chỉ nhận oneinvest_may_thu hoặc oneinvest_suite_*.
# ANALYZE ngay sau khi dựng: bản nhân TEMPLATE không mang thống kê (bài học GT5 E10, 04/12).
phan_tich() { local t0=$SECONDS; docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "$1" -q -v ON_ERROR_STOP=1 -c "ANALYZE" >/dev/null || { echo "ĐỎ: ANALYZE $1 lỗi"; return 1; }; echo "  ANALYZE $1: $((SECONDS - t0))s"; }
dung_thu() {
  [[ "$1" =~ ^oneinvest_gt2_[a-z0-9_]+$ ]] || { echo "ĐỎ: DB thử phải là oneinvest_gt2_* ($1)"; return 2; }
  if [ -z "${GT2_NGUON:-}" ]; then bash db/db-thu.sh "$1" >/dev/null || return; phan_tich "$1"; return; fi
  [[ "$GT2_NGUON" =~ ^oneinvest_(may_thu|suite_[a-z0-9_]+)$ ]] || { echo "ĐỎ: GT2_NGUON chỉ nhận oneinvest_may_thu hay oneinvest_suite_* ($GT2_NGUON)"; return 2; }
  docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d postgres -v ON_ERROR_STOP=1 -q \
    -c "DROP DATABASE IF EXISTS $1 WITH (FORCE)" -c "CREATE DATABASE $1 TEMPLATE $GT2_NGUON" >/dev/null || return 1
  echo "  DB thử $1 dựng từ $GT2_NGUON"; phan_tich "$1"
}
xoa_thu() { docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d postgres -q -c "DROP DATABASE IF EXISTS $1 WITH (FORCE)" >/dev/null 2>&1 || true; }
url_thu() { echo "postgres://oneinvest:oneinvest@localhost:5433/$1"; }
