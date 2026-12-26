#!/usr/bin/env bash
# do-that.sh — E14 (AC-11) của hồ sơ do-mot-can-nha: thước dữ liệu thật trên BẢN CHÉP DB máy thu, không bao giờ DB chung.
# Dựng DB thử (mặc định oneinvest_p4_do2_that) bằng db/db-thu.sh (nguồn DB_THU_NGUON: M5 đặt oneinvest_may_thu, máy thu để
# mặc định oneinvest), chạy pipeline/do-hang-ngay.mjs --write ngày D trên bản chép, rồi rang/do-that.mjs soát số (chỉ in số đếm).
# Xoá DB thử khi xong, kể cả khi đỏ. Chỉ chạy dưới khoá s4 hoặc khe phụ M5 (luật đợt).
#   DO2_DB_THAT=<tên>   đổi tên DB thử (phải dạng oneinvest_<…>, khác oneinvest; sai dạng thoát 2)
#   DO2_NGAY=YYYY-MM-DD ngày đo (mặc định hôm nay giờ VN)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
TEN="${DO2_DB_THAT:-oneinvest_p4_do2_that}"
if [[ ! "$TEN" =~ ^oneinvest_[a-z0-9_]+$ ]]; then echo "do-that: DB đích «$TEN» không dạng oneinvest_<…> — dừng"; exit 2; fi
NGAY="${DO2_NGAY:-$(TZ=Asia/Ho_Chi_Minh date +%F)}"
URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"
trap 'bash "$ROOT/db/db-thu.sh" "$TEN" --xoa >/dev/null 2>&1 || true' EXIT
bash "$ROOT/db/db-thu.sh" "$TEN" >/dev/null
cd "$ROOT/pipeline"
DATABASE_URL="$URL" node do-hang-ngay.mjs --write --ngay "$NGAY" | sed -E 's/[0-9]{9,}/#/g'
DATABASE_URL="$URL" node "$ROOT/_acceptance/do-mot-can-nha/rang/do-that.mjs" "$NGAY"
