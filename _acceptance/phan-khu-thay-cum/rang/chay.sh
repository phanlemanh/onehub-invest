#!/usr/bin/env bash
# DA83 phan-khu-thay-cum — cửa chạy của mọi eval: bash chay.sh <chế độ>. Chế độ lạ → thoát 2.
# Không DB, chạy được ở mọi máy: luat · ba-ban · so · tai-lieu. Có DB, chỉ chạy trên M5, tự dựng DB của riêng lượt qua db/db-thu.sh:
# that · api · tin · khong-cham · hoi-quy. Mỗi chế độ khai số ca tối thiểu: lọc tên không khớp ca nào thì node --test vẫn thoát 0.
set -euo pipefail
cd "$(dirname "$0")/../../.."
CHE_DO="${1:-}"
RANG=_acceptance/phan-khu-thay-cum/rang

# chay_ca <tiền tố tên ca> <số ca đạt tối thiểu> <tệp test…>
chay_ca() {
  local loc="$1" it="$2" ra ma=0 dat; shift 2
  ra=$(node ${NODE_THEM:-} --test --test-concurrency=1 --test-reporter=tap --test-name-pattern="$loc" "$@" 2>&1) || ma=$?
  printf '%s\n' "$ra" | /usr/bin/grep -E '^ *(ok|not ok) |^# |error:' || true
  [ "$ma" = 0 ] || { printf '%s\n' "$ra" | tail -80; echo "chay.sh $CHE_DO: KHÔNG ĐẠT (mã $ma)"; return "$ma"; }
  dat=$(printf '%s\n' "$ra" | sed -nE 's/^# pass ([0-9]+)$/\1/p' | tail -1)
  [ "${dat:-0}" -ge "$it" ] || { echo "chay.sh $CHE_DO: chỉ ${dat:-0} ca đạt, cần ít nhất $it"; return 1; }
  echo "chay.sh $CHE_DO: ĐẠT $dat ca"
}
# tren_db <tên DB của lượt> <chế độ bên trong>: chạy lại chính tệp này trên DB của riêng lượt; không bao giờ trên máy thu.
tren_db() {
  /usr/bin/grep -qE '^(export )?VAI="?may-thu' "$HOME/.config/onehub/hai-may.env" 2>/dev/null && { echo "chay.sh $CHE_DO: máy thu, không chạy ở đây"; exit 2; }
  bash db/db-thu.sh "oneinvest_suite_$1" --chay bash "$RANG/chay.sh" "$2"
}
TSX="--import tsx"

case "$CHE_DO" in
  luat)   chay_ca '^DA83-luat/' 6 pipeline/lib/phan-khu-tra-ra.test.mjs ;;
  ba-ban) chay_ca '^DA83-ba-ban/' 4 "$RANG/ba-ban.test.mjs" ;;
  so)     chay_ca '^DA83-so/' 6 pipeline/lam-tuoi-so-du-an.test.mjs ;;
  tai-lieu)
    node scripts/data-api-ten-nguon.mjs
    cd data-api
    NODE_THEM="$TSX" chay_ca '^(DA83-tai-lieu/|PB42-tai-lieu/|PB41-tai-lieu/|PB30-AC-6)' 5 test/openapi-tai-lieu.test.ts test/docs-tham-chieu.test.ts ;;
  that) tren_db da83t that-trong ;;
  that-trong)
    (cd app && NODE_THEM="$TSX" chay_ca '^DA83-that/' 5 "../$RANG/that.mts")
    cd data-api
    NODE_THEM="$TSX" chay_ca '^DA83-projects/' 1 test/phan-khu-thay-cum.test.ts ;;
  api) tren_db da83p api-trong ;;
  api-trong)
    cd data-api
    NODE_THEM="$TSX" chay_ca '^DA83-api/' 4 test/phan-khu-thay-cum.test.ts
    NODE_THEM="$TSX" chay_ca '^DA83-api-that/' 3 "../$RANG/api-that.mts" ;;
  tin) tren_db da83i tin-trong ;;
  tin-trong)
    cd app
    NODE_THEM="$TSX" chay_ca '^DA83-(tin|trang)/' 4 tests/phan-khu-thay-cum.test.tsx
    NODE_THEM="$TSX" chay_ca '^DA83-tin-that/' 3 "../$RANG/tin-that.mts" ;;
  khong-cham) tren_db da83k khong-cham-trong ;;
  khong-cham-trong)
    cd app
    NODE_THEM="$TSX" chay_ca '^DA83-khong-cham/' 2 "../$RANG/khong-cham.mts" ;;
  hoi-quy)
    # Danh sách đóng (E11): ở các tệp test sẵn có, dòng bỏ và dòng thêm chỉ được là đường gọi luật cũ của PB42 và tên cụm cấy; tệp test sổ
    # chỉ được thêm ca, không bỏ dòng nào.
    GOC=$(git merge-base HEAD origin/main)
    LECH=$(git diff -U0 "$GOC" -- app/tests/trang-du-an-invest.test.tsx app/tests/hien-toa-phan-khu-nguyen-van.test.tsx pipeline/tests/so-du-an.itest.mjs \
      data-api/test/projects.test.ts data-api/test/properties.test.ts data-api/test/properties-ban-chieu.test.ts data-api/test/toa-treo-sau.test.ts \
      | /usr/bin/grep -E '^[-+][^-+]' | /usr/bin/grep -v -E 'chayLuatCu|tenSubzoneGan|cum: (`PB42 Cụm|"S1")|└─ CUM' || true)
    LECH="$LECH$(git diff -U0 "$GOC" -- pipeline/lam-tuoi-so-du-an.test.mjs | /usr/bin/grep -E '^-[^-]' || true)"
    [ -z "$LECH" ] || { printf '%s\n' "$LECH"; echo "chay.sh hoi-quy: dòng đổi ngoài danh sách đóng"; exit 1; }
    chay_ca '^PB4[12]-' 35 pipeline/lam-tuoi-so-du-an.test.mjs
    # Tệp sổ cấy vùng của riêng nó nên cần DB trống dựng từ migration; hai bộ app, data-api chạy song song trên hai bản chép.
    NK=$(mktemp -d); trap 'rm -rf "$NK"' EXIT
    tren_db da83h hoi-quy-app >"$NK/app" 2>&1 & A=$!
    tren_db da83r hoi-quy-api >"$NK/api" 2>&1 & B=$!
    bash db/db-thu.sh oneinvest_suite_da83s --chay-trong bash "$RANG/chay.sh" hoi-quy-so >"$NK/so" 2>&1 & C=$!
    MA=0
    wait "$A" || MA=1; wait "$B" || MA=1; wait "$C" || MA=1
    cat "$NK/app" "$NK/api" "$NK/so"
    [ "$MA" = 0 ] || { echo "chay.sh hoi-quy: KHÔNG ĐẠT"; exit 1; }
    echo "chay.sh hoi-quy: ĐẠT" ;;
  hoi-quy-app)
    cd app
    NODE_THEM="$TSX" chay_ca '.' 10 tests/trang-du-an-invest.test.tsx tests/hien-toa-phan-khu-nguyen-van.test.tsx ;;
  hoi-quy-api)
    cd data-api
    NODE_THEM="$TSX" chay_ca '.' 40 test/projects.test.ts test/properties.test.ts test/properties-ban-chieu.test.ts test/toa-treo-sau.test.ts ;;
  hoi-quy-so) chay_ca '^PB41-so-du-an-db/' 10 pipeline/tests/so-du-an.itest.mjs ;;
  *) echo "chay.sh: chế độ lạ «$CHE_DO»"; exit 2 ;;
esac
