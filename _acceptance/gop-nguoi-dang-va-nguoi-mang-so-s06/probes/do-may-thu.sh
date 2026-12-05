#!/usr/bin/env bash
# E8 (AC-8) của NG0: đo trên DB thử chép từ DB máy thu (db/db-thu.sh), không ghi DB `oneinvest`. Dựng DB thử riêng
# oneinvest_ng0_do_<pid>, chạy probes/do-may-thu.mjs (đếm độc lập trước giao dịch → BEGIN → dựng đuổi kịp → bật công tắc S06 +
# dungNguoi → đếm sau → ROLLBACK, in bảng, xét điều kiện E8 và năm mục của ap-may-thu.md). Xoá DB thử khi xong (trap EXIT).
# Đối chứng: `--khong-s06` (bộ dựng từ bản chép lib bỏ S06 khỏi NGUON_GOP) phải thoát khác 0, thông điệp nêu số sau = trước.
set -euo pipefail
# Nguồn chép: $NG0_NGUON (mặc định oneinvest — Mac mini; M5 dùng oneinvest_may_thu). Tên DB thử giữ nguyên rào của probe.
NGUON="${NG0_NGUON:-oneinvest}"
goc="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
TEN=oneinvest_ng0_do_$$
# Máy chủ Postgres cho probe: $DBV_PG_SERVER (URL đầy đủ, không tên DB — cùng biến của pipeline/scripts/db-thu-dbv.mjs);
# mặc định :5433 của Mac mini. M5: cổng 5433 không ổn định, đặt biến này trỏ cổng đang mở (P2 soát 04/12).
MAY_CHU="${DBV_PG_SERVER:-postgres://oneinvest:oneinvest@localhost:5433}"
export DATABASE_URL="${MAY_CHU%/}/$TEN"
trap 'bash "$goc/db/db-thu.sh" "$TEN" --xoa >/dev/null 2>&1 || echo "do-may-thu: chưa xoá được $TEN"' EXIT
if [ "$NGUON" = oneinvest ]; then
  bash "$goc/db/db-thu.sh" "$TEN"
  # pg_dump không mang thống kê; db-thu.sh đường chép thẳng không ANALYZE. Lượt 05/12 02:20Z: câu đếm chạy 80 phút trên bản chép
  # chưa thống kê (active, không chờ khoá) — GS phán 05/12: ANALYZE ở lệnh bọc, không đổi dem-doc-lap.sql.
  docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -q -d "$TEN" -c "ANALYZE" >/dev/null
  echo "do-may-thu: ANALYZE $TEN xong"
else
  # Nguồn khác (M5: bản chép oneinvest_may_thu, GS 01/12): chép bằng pg_dump như db-thu.sh — db-thu.sh chỉ chép từ oneinvest.
  [[ "$NGUON" =~ ^oneinvest_[a-z0-9_]+$ ]] || { echo "do-may-thu: nguồn chép phải dạng oneinvest_<…>, có «$NGUON»" >&2; exit 2; }
  DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
  "${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$TEN"
  "${DX[@]}" createdb -U oneinvest -h localhost "$TEN"
  "${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
    --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights $NGUON \
    | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $TEN" >/dev/null
  "${DX[@]}" psql -U oneinvest -h localhost -q -d "$TEN" -c "ANALYZE" >/dev/null
  echo "do-may-thu: chép $NGUON sang $TEN xong"
fi
# Trần 45 phút cho mỗi câu của probe (gồm câu đếm): câu chậm tự chết thay vì giữ khoá s4 (GS 05/12). pg đọc PGOPTIONS.
export PGOPTIONS="${PGOPTIONS:+$PGOPTIONS }-c statement_timeout=45min"
node "$goc/_acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/do-may-thu.mjs" "$@"
