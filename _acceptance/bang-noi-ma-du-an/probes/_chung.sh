#!/usr/bin/env bash
# _chung.sh — hàm dùng chung cho probe DA3 bang-noi-ma-du-an. Mọi phép đo DB chạy trên DB của riêng lượt (db/db-thu.sh --chay:
# bản chép DB máy thu, xoá khi lệnh dừng); không ghi vào oneinvest. Tên DB mang PID để các probe chạy song song được.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
DB_THU="$ROOT/db/db-thu.sh"
dbt() { echo "oneinvest_suite_da3_$1_$$"; }
# Nguồn chép DB thử (cùng khuôn GT5_NGUON, NG0_NGUON):
#   DA3_NGUON vắng → db/db-thu.sh: chép DB oneinvest của chính máy (đúng trên máy thu).
#   DA3_NGUON=<db> → CREATE DATABASE <tên> TEMPLATE <db>. Trên M5 đặt DA3_NGUON=oneinvest_may_thu: bản chép DB máy thu đã đẩy sang
#   M5 (docs/ops/hai-may.md), không phải DB oneinvest riêng của M5. Chỉ nhận oneinvest_may_thu hoặc oneinvest_suite_*.
URL_THU() { echo "postgres://oneinvest:oneinvest@localhost:5433/$1"; }
psql_qt() { docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d postgres -v ON_ERROR_STOP=1 -q "$@"; }
# dung_thu <tên> — dựng DB thử <tên> (xoá nếu có) từ nguồn trên.
dung_thu() {
  [[ "$1" =~ ^oneinvest_suite_da3_[a-z0-9_]+$ ]] || { echo "ĐỎ: DB thử phải là oneinvest_suite_da3_* ($1)" >&2; return 2; }
  if [ -z "${DA3_NGUON:-}" ]; then bash "$DB_THU" "$1" >/dev/null; return; fi
  [[ "$DA3_NGUON" =~ ^oneinvest_(may_thu|suite_[a-z0-9_]+)$ ]] || { echo "ĐỎ: DA3_NGUON chỉ nhận oneinvest_may_thu hay oneinvest_suite_* ($DA3_NGUON)" >&2; return 2; }
  psql_qt -c "DROP DATABASE IF EXISTS $1 WITH (FORCE)" -c "CREATE DATABASE $1 TEMPLATE $DA3_NGUON" >/dev/null || return 1
  echo "  DB thử $1 dựng từ $DA3_NGUON" >&2
}
# xoa_thu <tên> — xoá DB thử, không lỗi khi vắng.
xoa_thu() {
  if [ -z "${DA3_NGUON:-}" ]; then bash "$DB_THU" "$1" --xoa >/dev/null 2>&1 || true; return 0; fi
  psql_qt -c "DROP DATABASE IF EXISTS $1 WITH (FORCE)" >/dev/null 2>&1 || true
}
# chay_db <nhãn> <thư mục> <lệnh…> — chạy lệnh trên DB của riêng lượt, in đuôi log; thoát theo mã của lệnh.
chay_db() {
  local nhan="$1" thu="$2"; shift 2
  if [ -z "${DA3_NGUON:-}" ]; then (cd "$ROOT/$thu" && bash "$DB_THU" "$(dbt "$nhan")" --chay "$@"); return; fi
  local t ma=0; t="$(dbt "$nhan")"
  dung_thu "$t" || return 1
  (cd "$ROOT/$thu" && DATABASE_URL="$(URL_THU "$t")" "$@") || ma=$?
  xoa_thu "$t"
  return "$ma"
}
