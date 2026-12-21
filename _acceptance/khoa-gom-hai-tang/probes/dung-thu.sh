# dung-thu.sh — nguồn chép DB thử của các phép đo GT5 (source từ cong-tac.sh, phan-khu.sh, chay-thu.sh).
# dung_thu <oneinvest_gt5_*>:
#   GT5_NGUON vắng → bash db/db-thu.sh: chép DB oneinvest của chính máy (đúng trên máy thu).
#   GT5_NGUON=<db> → CREATE DATABASE <tên> TEMPLATE <db>. Trên M5 đặt GT5_NGUON=oneinvest_may_thu: bản chép DB máy thu đã đẩy
#   sang M5 (docs/ops/hai-may.md), không phải DB oneinvest riêng của M5. Chỉ nhận oneinvest_may_thu hoặc oneinvest_suite_*.
# pg_dump không mang thống kê, và bản nhân TEMPLATE của một DB chưa ANALYZE cũng không có; autovacuum không tự phân tích bản nhân
# (bộ đếm thay đổi không đi theo) → câu đọc offer_building của transform chọn kế hoạch treo (E10 lát 0 kẹt 31′, 04/12). ANALYZE ngay sau
# khi dựng để mọi bản nhân TEMPLATE về sau mang sẵn pg_statistic.
phan_tich() { local t0=$SECONDS; docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "$1" -q -v ON_ERROR_STOP=1 -c "ANALYZE" >/dev/null || { echo "ĐỎ: ANALYZE $1 lỗi"; return 1; }; echo "  ANALYZE $1: $((SECONDS - t0))s"; }
# Chủ sổ DB thử (gt5-db.mjs ghi-so/quet): pid của probe ngoài cùng, để probe con (cong-tac.sh gọi từ duong-noi.sh, thuoc.sh) không
# làm DB của probe cha thành «chủ đã thoát». Trước mỗi lần chép: quét DB thử mồ côi, rồi kiểm ổ còn ≥ 2 lần cỡ DB nguồn (sự cố 18/12).
export GT5_CHU_PID="${GT5_CHU_PID:-$$}"
GT5_DB=_acceptance/khoa-gom-hai-tang/probes/gt5-db.mjs
dung_thu() {
  [[ "$1" =~ ^oneinvest_gt5_[a-z0-9_]+$ ]] || { echo "ĐỎ: DB thử phải là oneinvest_gt5_* ($1)"; return 2; }
  node $GT5_DB quet || true
  if [ -z "${GT5_NGUON:-}" ]; then node $GT5_DB du-cho --bo-staging oneinvest || return 2; else node $GT5_DB du-cho "$GT5_NGUON" || return 2; fi
  if [ -z "${GT5_NGUON:-}" ]; then node $GT5_DB ghi-so "$1"; bash db/db-thu.sh "$1" >/dev/null || return; phan_tich "$1"; return; fi
  [[ "$GT5_NGUON" =~ ^oneinvest_(may_thu|suite_[a-z0-9_]+)$ ]] || { echo "ĐỎ: GT5_NGUON chỉ nhận oneinvest_may_thu hay oneinvest_suite_* ($GT5_NGUON)"; return 2; }
  node $GT5_DB ghi-so "$1"
  docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d postgres -v ON_ERROR_STOP=1 -q \
    -c "DROP DATABASE IF EXISTS $1 WITH (FORCE)" -c "CREATE DATABASE $1 TEMPLATE $GT5_NGUON" >/dev/null || return 1
  echo "  DB thử $1 dựng từ $GT5_NGUON"; phan_tich "$1"
}
