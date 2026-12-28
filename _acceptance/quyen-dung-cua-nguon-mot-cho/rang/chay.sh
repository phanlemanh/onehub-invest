#!/usr/bin/env bash
# BT11 quyen-dung-cua-nguon-mot-cho — một cửa cho lệnh đo của hồ sơ. Ô chạm DB dùng cụm PostGIS một lần của lượt, chỉ chạy trên M5.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../.."
H=_acceptance/quyen-dung-cua-nguon-mot-cho/rang
trong() { local o=$1; shift; exec bash db/db-thu.sh "oneinvest_suite_bt11_$o" --chay-trong "$@"; }
# Lọc tên ca mà không khớp ca nào thì node vẫn thoát 0: đếm ca đạt, dưới sàn thì thoát 3.
ca() { local san=$1 log; shift; log=$(mktemp); "$@" 2>&1 | tee "$log"
  local n; n=$(sed -nE 's/^ℹ pass ([0-9]+)$/\1/p' "$log" | tail -1); rm -f "$log"
  [ "${n:-0}" -ge "$san" ] || { echo "phép đo rỗng: ${n:-0} ca, cần ít nhất $san"; exit 3; }; }
case "${1:-}" in
  so) ca 19 node --test --test-reporter=spec --test-name-pattern='^BT11-AC-1 ' pipeline/scripts/quyen-nguon.test.mjs ;;
  chua-loc) ca 5 node --test --test-reporter=spec --test-name-pattern='^BT11-AC-9 ' pipeline/scripts/quyen-nguon.test.mjs ;;
  that) exec bash db/db-thu.sh oneinvest_suite_bt11_that --chay node $H/that.mjs ;;
  soat-ten) exec bash db/db-thu.sh oneinvest_suite_bt11_ten --chay node $H/soat-ten.mjs ;;
  quet) ca 9 node --test --test-reporter=spec --test-name-pattern='^BT11-AC-8 ' scripts/quet-quyen-nguon.test.mjs pipeline/scripts/quyen-nguon.test.mjs ;;
  cong) trong cong node $H/cong.mjs ;;
  api) trong api node $H/api.mjs ;;
  pha-api) trong phaapi node $H/pha-api.mjs ;;
  anh) trong anh node $H/anh.mjs ;;
  chua-khai) trong chuakhai node $H/chua-khai.mjs ;;
  thu-thap) node $H/thu-thap.mjs
    ca 1 bash db/db-thu.sh oneinvest_suite_bt11_thuthap --chay-trong bash -c 'cd app && node --import tsx --test --test-reporter=spec tests/collections-khong-so-s02.test.tsx' ;;
  trang) ca 6 bash db/db-thu.sh oneinvest_suite_bt11_trang --chay-trong bash -c 'cd app && node --import tsx --test --test-reporter=spec --test-name-pattern="^BT11-AC-7 " tests/quyen-nguon.test.tsx' ;;
  *) echo "dùng: chay.sh so|chua-loc|cong|api|pha-api|chua-khai|thu-thap|trang|quet|anh|that|soat-ten" >&2; exit 2 ;;
esac
