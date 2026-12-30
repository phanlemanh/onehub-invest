#!/usr/bin/env bash
# BT34 biểu đồ số thu theo ngày — lệnh của từng phép đo. Chạy từ gốc kho: bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh <E1..E10> [thư mục ra] [tệp dừng]
# E2, E3, E4: hàm và hình trong jsdom, không chạm DB. E1, E5–E8: DB dùng một lần dựng từ migration. E10: máy thu thật, dưới khoá s4; chỉ thêm một phiên đăng nhập của tài khoản ops thử.
# E9 (người chấm nhìn): bản chạy trên DB dùng một lần với dữ liệu giả, chụp bốn khổ vào thư mục ra; có tệp dừng thì giữ bản chạy tới khi tệp ấy xuất hiện.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
R=_acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang
TSX=(node --import ./app/node_modules/tsx/dist/loader.mjs)
HINH=app/tests/so-thu-theo-ngay.test.tsx DB=app/tests/so-thu-theo-ngay-db.test.tsx CU=scripts/so-thu-cu.test.mjs
thuan() { local may="x:x@127.0.0.1:1"; DATABASE_URL="postgres://$may/x" node "$R/chay-ca.mjs" "$HINH" "BT34-AC-$1/" "$2"; }
db() { bash db/db-thu.sh "oneinvest_suite_bt34_e$1" --chay-trong node "$R/chay-ca.mjs" "$2" "BT34-AC-$1/" "$3"; }
E=${1:-}
case "$E" in
  E1) thuan 1 1; db 1 "$DB" 2 ;;
  E2) thuan 2 4 ;;
  E3) thuan 3 5 ;;
  E4) thuan 4 7 ;;
  E5) thuan 5 1; db 5 "$CU" 4; db 5 "$DB" 1 ;;
  E6) db 6 "$DB" 2 ;;
  E7) thuan 7 6; db 7 "$DB" 2 ;;
  E8) db 8 "$DB" 2 ;;
  E9) bash db/db-thu.sh oneinvest_suite_bt34_e9 --chay-trong "${TSX[@]}" "$R/man-hinh.mts" "${2:?thiếu thư mục ra}" ${3:+"$3"} ;;
  E10) "${TSX[@]}" "$R/do-that.mts" ;;
  *) echo "dùng: chay.sh <E1..E10>" >&2; exit 2 ;;
esac
echo "$E đạt"
