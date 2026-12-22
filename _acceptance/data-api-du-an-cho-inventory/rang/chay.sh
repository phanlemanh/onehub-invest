#!/usr/bin/env bash
# PB41 data-api-du-an-cho-inventory — cửa chạy của mọi eval: bash chay.sh <chế độ>. Chế độ lạ → thoát 2.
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
  vong-doi) chay_ca '^PB41-vong-doi/' 7 pipeline/lam-tuoi-so-du-an.test.mjs ;;
  gio-doi)  chay_ca '^PB41-gio-doi/' 5 pipeline/lam-tuoi-so-du-an.test.mjs ;;
  ten-khac) chay_ca '^PB41-ten-khac/' 6 pipeline/lam-tuoi-so-du-an.test.mjs ;;
  tac-vu)   chay_ca '^PB41-tac-vu/' 5 pipeline/lam-tuoi-so-du-an.test.mjs ;;
  tai-lieu)
    node scripts/data-api-ten-nguon.mjs
    cd data-api
    NODE_THEM="--import tsx" chay_ca '^(PB41-tai-lieu/|PB27-|PB29-|PB30-)' 32 test/openapi-tai-lieu.test.ts test/docs-tham-chieu.test.ts test/docs.test.ts ;;
  ban-mau)
    if [ "${2:-}" != trong ]; then exec bash db/db-thu.sh oneinvest_suite_pb41g --chay-trong bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh ban-mau trong; fi
    cd data-api
    NODE_THEM="--import tsx" chay_ca '^(PB41-ban-mau|PB38-AC-[1345] )' 5 test/ban-mau.test.ts
    cd ..
    chay_ca '.' 1 scripts/data-api-ten-nguon.test.mjs
    node _acceptance/data-api-du-an-cho-inventory/chang-a/thu-nang-db.mjs ;;
  lenh-kiem-sau)
    if [ "${2:-}" != trong ]; then exec bash db/db-thu.sh oneinvest_suite_pb41h --chay bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh lenh-kiem-sau trong; fi
    chay_ca '^(PB41-kiem-sau|DN4-AC-10)' 6 pipeline/scripts/do-danh-ba-cloud.test.mjs ;;
  so-du-an-db)
    if [ "${2:-}" != trong ]; then exec bash db/db-thu.sh oneinvest_suite_pb41a --chay-trong bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh so-du-an-db trong; fi
    chay_ca '^PB41-so-du-an-db/' 10 pipeline/tests/so-du-an.itest.mjs ;;
  so-du-an-that)
    exec bash db/db-thu.sh oneinvest_suite_pb41b --chay node pipeline/scripts/dem-so-du-an.mjs --ap ;;
  sync)
    if [ "${2:-}" != trong ]; then exec bash db/db-thu.sh oneinvest_suite_pb41c --chay bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh sync trong; fi
    chay_ca '^(PB41-sync|DN4|DN8)' 29 pipeline/sync-cloud-danh-ba.test.mjs ;;
  ddl-cloud)
    if [ "${2:-}" != trong ]; then exec bash db/db-thu.sh oneinvest_suite_pb41d --chay-trong bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh ddl-cloud trong; fi
    chay_ca '^PB41-ddl/' 4 pipeline/tests/so-du-an-ddl.itest.mjs ;;
  api)
    if [ "${2:-}" != trong ]; then exec bash db/db-thu.sh oneinvest_suite_pb41e --chay bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh api trong; fi
    cd data-api
    NODE_THEM="--import tsx" chay_ca '^(DN4|PB41-api)' 18 test/projects.test.ts ;;
  ban-sao)
    if [ "${2:-}" != trong ]; then exec bash db/db-thu.sh oneinvest_suite_pb41f --chay bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh ban-sao trong; fi
    cd data-api
    NODE_THEM="--import tsx" chay_ca '^PB41-ban-sao/' 8 test/projects-phan-doi.test.ts ;;
  *) echo "chay.sh: chế độ lạ «${CHE_DO}»" >&2; exit 2 ;;
esac
