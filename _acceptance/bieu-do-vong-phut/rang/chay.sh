#!/usr/bin/env bash
# BT37 biểu đồ vòng phút — lệnh của từng phép đo. Chạy từ gốc kho: bash _acceptance/bieu-do-vong-phut/rang/chay.sh <E1..E11|sau-ap> [thư mục ra] [tệp dừng]
# Phần «thuan» chạy trong jsdom với DATABASE_URL hỏng, không chạm DB. Phần «db» chạy trên cụm dùng một lần dựng từ migration.
# E9 (người chấm nhìn): bản chạy trên cụm dùng một lần với dữ liệu giả, chụp sáu ảnh vào thư mục ra; có tệp dừng thì giữ bản chạy tới khi tệp ấy xuất hiện.
# E10: ở M5; đọc bản chép DB máy thu trong giao dịch chỉ đọc, mở trang trên cụm dùng một lần. sau-ap: Ops máy thu, dưới khoá s4, thuộc hồ sơ áp.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
R=_acceptance/bieu-do-vong-phut/rang
TSX=(node --import ./app/node_modules/tsx/dist/loader.mjs)
HINH=app/tests/vong-phut-theo-ngay.test.tsx TRANG=app/tests/vong-phut-theo-ngay-db.test.tsx LENH=scripts/vong-phut/do-ngay.db.test.mjs
thuan() { local may="x:x@127.0.0.1:1"; DATABASE_URL="postgres://$may/x" node "$R/chay-ca.mjs" "${3:-$HINH}" "BT37-AC-$1/" "$2"; }
db() { bash db/db-thu.sh "oneinvest_suite_bt37_e$1" --chay-trong node "$R/chay-ca.mjs" "$2" "BT37-AC-$1/" "$3"; }
E=${1:-}
tuyet() { case "$1" in /*) echo "$1" ;; *) echo "$PWD/$1" ;; esac; }  # lệnh chạy trong cây tạm, đường dẫn kết quả tính từ cây gốc
case "$E" in
  E1) db 1 "$LENH" 5 ;;
  E2) thuan 2 3; db 2 "$TRANG" 1 ;;
  E3) thuan 3 2; db 3 "$TRANG" 1 ;;
  E4) db 4 "$LENH" 5 ;;
  E5) db 5 "$LENH" 2; db 5 "$TRANG" 1 ;;
  E6) thuan 6 3; db 6 "$LENH" 1; db 6 "$TRANG" 1 ;;
  E7) thuan 7 3 ;;
  E8) thuan 8 1; db 8 "$TRANG" 4 ;;
  E9) bash "$R/voi-app-that.sh" bash db/db-thu.sh oneinvest_suite_bt37_e9 --chay-trong "${TSX[@]}" "$R/man-hinh.mts" "$(tuyet "${2:?thiếu thư mục ra}")" ${3:+"$(tuyet "$3")"} ;;
  E10) bash "$R/voi-app-that.sh" bash "$R/do-that.sh" ;;
  E11) thuan 11 3; db 11 "$TRANG" 1 ;;
  sau-ap) BT37_TAI_KHOAN=1 bash "$R/voi-app-that.sh" "${TSX[@]}" "$R/do-trang.mts" ;;
  *) echo "dùng: chay.sh <E1..E11|sau-ap>" >&2; exit 2 ;;
esac
echo "$E đạt"
