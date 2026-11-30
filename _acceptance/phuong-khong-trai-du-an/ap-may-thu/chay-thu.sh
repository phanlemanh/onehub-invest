#!/usr/bin/env bash
# chay-thu.sh — số chạy thử DV5 trên BẢN CHÉP DB máy thu của riêng lượt (GS 30/11: không chạy trên DB sống, kể cả ROLLBACK —
# giao dịch giữ khoá dòng tin S03 làm lượt nạp nhanh bỏ transform). Chạy:
#   bash db/db-thu.sh oneinvest_suite_pkt --chay bash _acceptance/phuong-khong-trai-du-an/ap-may-thu/chay-thu.sh
# (db-thu.sh chép từ oneinvest, đặt DATABASE_URL, xoá bản chép khi lệnh dừng). Dưới khoá s4 của đợt.
# Một giao dịch rồi ROLLBACK: đếm trước → phân xử toàn S03 (luật hiện hành, đo giây) → áp 143 rồi 145 → phân xử (đo giây) → đếm →
# phân xử lần hai → lùi bằng 145-lui.sql rồi 143-lui.sql → đếm. Số giây đo trên bản chép. Ghi ra stdout; chép số vào chay-thu.md.
set -euo pipefail
DB="${DATABASE_URL:?thiếu DATABASE_URL — chạy qua db/db-thu.sh … --chay}"; DB="${DB%%\?*}"; DB="${DB##*/}"
[[ "$DB" =~ ^oneinvest_suite_[a-z0-9_]+$ ]] || { echo "chay-thu: chỉ chạy trên bản chép oneinvest_suite_* (đang trỏ $DB)" >&2; exit 2; }
GOC=$(git rev-parse --show-toplevel)
D="$GOC/_acceptance/phuong-khong-trai-du-an/ap-may-thu"
dem() { echo "\\echo '== $1'"; cat "$D/dem.sql"; }
phan_xu() { cat <<SQL
\\echo '== phan xu toan S03 ($1)'
SELECT clock_timestamp() AS t0 \\gset
SELECT resolve_offer_fields(array(SELECT offer_id FROM sale_offer_records WHERE source = 'S03')) AS doi;
SELECT round(extract(epoch FROM clock_timestamp() - :'t0'::timestamptz) * 1000) AS ms;
SQL
}
{
  echo "\\set ON_ERROR_STOP 1"
  echo "BEGIN;"
  echo "SELECT now() AS luc, current_database() AS db, (SELECT count(*) FROM sale_offer_records WHERE source = 'S03') AS ban_ghi_s03;"
  dem "truoc"
  phan_xu "luat hien hanh"
  dem "sau phan xu luat hien hanh"
  echo "\\echo '== ap 143 roi 145'"
  cat "$GOC/db/migrations/143_phuong_khong_trai_du_an.sql"
  cat "$GOC/db/migrations/145_giu_nhan_trai_tinh.sql"
  phan_xu "143+145"
  dem "sau 143+145"
  phan_xu "143+145 lan hai"
  echo "\\echo '== lui (145 roi 143)'"
  cat "$D/145-lui.sql"
  cat "$D/143-lui.sql"
  dem "sau lui"
  echo "ROLLBACK;"
  echo "SELECT position('resolve_offer_area_trai_tinh' IN pg_get_functiondef('resolve_offer_fields(text[])'::regprocedure)) = 0 AS db_khong_doi;"
} | docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "$DB" -X -q -P pager=off
