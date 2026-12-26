#!/usr/bin/env bash
# PB42 du-an-cho-toa-treo-sau — cửa chạy của mọi eval: bash chay.sh <chế độ>. Chế độ lạ → thoát 2.
# Chế độ không DB chạy được ở mọi máy; chế độ có DB tự dựng DB của riêng lượt qua db/db-thu.sh (chỉ chạy trên M5).
# Mỗi chế độ khai số ca tối thiểu: lọc tên không khớp ca nào thì node --test vẫn thoát 0, nên phải đếm.
set -euo pipefail
cd "$(dirname "$0")/../../.."
CHE_DO="${1:-}"

# chay_ca <tiền tố tên ca> <số ca đạt tối thiểu> <tệp test…>
chay_ca() {
  local loc="$1" it="$2" ra ma=0 dat; shift 2
  ra=$(node ${NODE_THEM:-} --test --test-concurrency=1 --test-reporter=tap --test-name-pattern="$loc" "$@" 2>&1) || ma=$?
  printf '%s\n' "$ra" | /usr/bin/grep -E '^ *(ok|not ok) |^# (pass|fail|skipped)|error:|^ +(ca|sai|chờ) ' || true
  [ "$ma" = 0 ] || { printf '%s\n' "$ra" | tail -80; echo "chay.sh $CHE_DO: KHÔNG ĐẠT (mã $ma)"; return "$ma"; }
  dat=$(printf '%s\n' "$ra" | sed -nE 's/^# pass ([0-9]+)$/\1/p' | tail -1)
  [ "${dat:-0}" -ge "$it" ] || { echo "chay.sh $CHE_DO: chỉ ${dat:-0} ca đạt, cần ít nhất $it"; return 1; }
  echo "chay.sh $CHE_DO: ĐẠT $dat ca"
}

case "$CHE_DO" in
  luat) chay_ca '^PB42-luat/' 9 pipeline/lam-tuoi-so-du-an.test.mjs ;;
  so)   chay_ca '^PB42-so/' 4 pipeline/lam-tuoi-so-du-an.test.mjs ;;
  doi)  chay_ca '^PB42-doi/' 2 pipeline/lam-tuoi-so-du-an.test.mjs ;;
  api)
    if [ "${2:-}" != trong ]; then exec bash db/db-thu.sh oneinvest_suite_pb42a --chay bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh api trong; fi
    cd data-api
    NODE_THEM="--import tsx" chay_ca '^PB42-api/' 9 test/toa-treo-sau.test.ts ;;
  hai-duong)
    if [ "${2:-}" != trong ]; then exec bash db/db-thu.sh oneinvest_suite_pb42b --chay bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh hai-duong trong; fi
    cd data-api
    NODE_THEM="--import tsx" chay_ca '^PB42-hai-duong/' 2 test/toa-treo-sau.test.ts ;;
  that)
    exec bash db/db-thu.sh oneinvest_suite_pb42c --chay node pipeline/scripts/dem-so-du-an.mjs --ap ;;
  tai-lieu)
    node scripts/data-api-ten-nguon.mjs
    cd data-api
    NODE_THEM="--import tsx" chay_ca '^(PB42-tai-lieu/|PB41-tai-lieu/|PB27-|PB30-)' 20 test/openapi-tai-lieu.test.ts test/docs-tham-chieu.test.ts ;;
  chieu-that)
    exec bash db/db-thu.sh oneinvest_suite_pb42e --chay bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh chieu-that-trong ;;
  chieu-that-trong)
    export PB42_DO_THAT=1 # tệp đo chỉ chạy khi có cờ này; thiếu cờ thì năm ca bị bỏ qua và số ca đạt là 0 → đỏ
    cd data-api
    NODE_THEM="--import tsx" chay_ca '^PB42-chieu-that/' 5 test/toa-treo-sau-that.test.ts ;;
  hoi-quy)
    # Danh sách đóng (evals E10): mọi dòng đổi của năm tệp phải chạm luật gán dự án, không đổi giá trị kỳ vọng nào khác.
    GOC=$(git merge-base HEAD origin/main)
    LECH=$(git diff -U0 "$GOC" -- data-api/test/properties-ban-chieu.test.ts data-api/test/properties.test.ts data-api/test/projects.test.ts \
      data-api/test/dong-ba-route.test.ts pipeline/tests/so-du-an.itest.mjs | /usr/bin/grep -E '^[-+][^-+]' \
      | /usr/bin/grep -v -E 'parent_id|node_type|duAnCuaNut|SQL_DU_AN_GAN_NHAT' || true)
    [ -z "$LECH" ] || { printf '%s\n' "$LECH"; echo "chay.sh hoi-quy: dòng đổi ngoài danh sách đóng"; exit 1; }
    # Tệp sổ cấy vùng của riêng nó nên cần DB trống dựng từ migration; bốn tệp route cần bản chép có dữ liệu.
    bash db/db-thu.sh oneinvest_suite_pb42f --chay-trong bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh hoi-quy-so
    exec bash db/db-thu.sh oneinvest_suite_pb42d --chay bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh hoi-quy-route ;;
  hoi-quy-so)
    chay_ca '^PB41-so-du-an-db/' 10 pipeline/tests/so-du-an.itest.mjs ;;
  hoi-quy-route)
    cd data-api
    NODE_THEM="--import tsx" chay_ca '.' 45 test/properties-ban-chieu.test.ts test/properties.test.ts test/projects.test.ts test/dong-ba-route.test.ts ;;
  *) echo "chay.sh: chế độ lạ «$CHE_DO»"; exit 2 ;;
esac
