#!/usr/bin/env bash
# GT5 E8 (AC-8): lệnh của eval. Dựng DB thử oneinvest_gt5_db8_<pid> từ nguồn chép (dung-thu.sh; M5: GT5_NGUON=oneinvest_may_thu), rồi chạy
# dang-bai.mjs trên nó: nhãn dạng bài do bộ ghi thật sinh, lượt nạp bật gom trong ROLLBACK, lượt đột biến nhanBai rỗng (chiều đỏ).
# Sửa sau vòng 6 (hội đồng): eval gọi thẳng dang-bai.mjs không có DB lượt nên probe từ chối và thoát 2 mà không đo gì; tác tử chấm
# không nhận biến môi trường của phiên, nên lệnh phải tự dựng bản chép như E1, E5, E7, E9, E10. Dọn: trap EXIT xoá có chờ; sót thì
# sổ DB thử (gt5-db.mjs quet) dọn ở lượt sau.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT"
. _acceptance/khoa-gom-hai-tang/probes/dung-thu.sh
DB=oneinvest_gt5_db8_$$
trap 'node $GT5_DB xoa --cho 300 $DB >/dev/null 2>&1 || true' EXIT; trap 'exit 130' INT TERM
dung_thu "$DB" || { echo "ĐỎ: không dựng được DB thử $DB, không chấm được"; exit 2; }
DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$DB" node _acceptance/khoa-gom-hai-tang/probes/dang-bai.mjs
