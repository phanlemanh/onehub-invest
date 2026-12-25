#!/usr/bin/env bash
# DA83 phan-khu-thay-cum — cửa chạy của mọi eval: bash chay.sh <chế độ>. Chế độ lạ → thoát 2.
# Không DB, chạy được ở mọi máy: luat · ba-ban · so · tai-lieu. Có DB, tự dựng rồi xoá DB của riêng lượt qua db/db-thu.sh, không ghi vào DB nguồn; trên máy thu chỉ chạy khi hồ sơ này đang giữ khoá s4:
# that · api · tin · khong-cham · hoi-quy · ca-dn4. Mỗi chế độ khai số ca tối thiểu: lọc tên không khớp ca nào thì node --test vẫn thoát 0.
set -euo pipefail
cd "$(dirname "$0")/../../.."
CHE_DO="${1:-}"
RANG=_acceptance/phan-khu-thay-cum/rang

# chay_ca <tiền tố tên ca> <số ca đạt tối thiểu> <tệp test…>
chay_ca() {
  local loc="$1" it="$2" ra ma=0 dat; shift 2
  ra=$(node ${NODE_THEM:-} --test --test-concurrency=1 --test-reporter=tap --test-name-pattern="$loc" "$@" 2>&1) || ma=$?
  printf '%s\n' "$ra" | /usr/bin/grep -E '^ *(ok|not ok) |^# |error:' || true
  [ "$ma" = 0 ] || { printf '%s\n' "$ra" | /usr/bin/grep -A40 -E '^ *not ok ' || printf '%s\n' "$ra" | tail -80; echo "chay.sh $CHE_DO: KHÔNG ĐẠT (mã $ma)"; return "$ma"; }
  dat=$(printf '%s\n' "$ra" | sed -nE 's/^# pass ([0-9]+)$/\1/p' | tail -1)
  [ "${dat:-0}" -ge "$it" ] || { echo "chay.sh $CHE_DO: chỉ ${dat:-0} ca đạt, cần ít nhất $it"; return 1; }
  echo "chay.sh $CHE_DO: ĐẠT $dat ca"
}
# giu_khoa: máy thu chỉ cho chạy khi khoá s4 của đợt mang đúng hồ sơ này; máy khác không cần.
giu_khoa() {
  /usr/bin/grep -qE '^(export )?VAI="?may-thu' "$HOME/.config/onehub/hai-may.env" 2>/dev/null || return 0
  local goc; goc=$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")
  /usr/bin/grep -qs '"slug": *"phan-khu-thay-cum"' "$goc"/.acceptance-runs/dieu-phoi-*/khoa/s4/chu.json || { echo "chay.sh $CHE_DO: máy thu mà hồ sơ này không giữ khoá s4, không chạy"; exit 2; }
}
# tren_db_trong <tên> <chế độ bên trong>: cụm PostGIS dùng một lần, DB trống từ migration như CI — cho các ca tự cấy trọn dữ liệu. Không ghi
# vào cùng DB với ca đo dữ liệu thật: lượt thử 24/12 cấy chung một DB làm phép đếm 33 toà ra 40.
tren_db_trong() {
  giu_khoa
  env -u DATABASE_URL bash db/db-thu.sh "oneinvest_suite_$1" --chay-trong bash "$RANG/chay.sh" "$2"
}
# tren_db <tên DB của lượt> <chế độ bên trong>: chạy lại chính tệp này trên DB của riêng lượt. DATABASE_URL của phiên bị bỏ, vì db-thu
# giữ nguyên một URL đã trỏ chỗ khác.
tren_db() {
  giu_khoa
  env -u DATABASE_URL bash db/db-thu.sh "oneinvest_suite_$1" --chay bash "$RANG/chay.sh" "$2"
}
TSX="--import tsx"
# Chế độ bên trong gọi thẳng thì chưa có DB của lượt, mà vài tệp test của app mặc định nối DB chung: chặn ở đây.
case "$CHE_DO" in *-trong | hoi-quy-*)
  TEN_DB="${DATABASE_URL:-}"; TEN_DB="${TEN_DB%%\?*}"; TEN_DB="${TEN_DB##*/}"
  [[ "$TEN_DB" =~ ^oneinvest_suite_ ]] || { echo "chay.sh $CHE_DO: cần DB của riêng lượt oneinvest_suite_*"; exit 2; } ;;
esac

case "$CHE_DO" in
  luat)   chay_ca '^DA83-luat/' 6 pipeline/lib/phan-khu-tra-ra.test.mjs ;;
  ba-ban) chay_ca '^DA83-ba-ban/' 4 "$RANG/ba-ban.test.mjs" ;;
  so)     chay_ca '^DA83-so/' 6 pipeline/lam-tuoi-so-du-an.test.mjs ;;
  tai-lieu)
    node scripts/data-api-ten-nguon.mjs
    cd data-api
    NODE_THEM="$TSX" chay_ca '^(DA83-tai-lieu/|PB42-tai-lieu/|PB41-tai-lieu/|PB30-AC-6)' 5 test/openapi-tai-lieu.test.ts test/docs-tham-chieu.test.ts ;;
  that)
    tren_db_trong da83tc that-cay-trong
    tren_db da83t that-trong ;;
  that-trong)
    cd app
    NODE_THEM="$TSX" chay_ca '^DA83-that/' 5 "../$RANG/that.mts" ;;
  that-cay-trong)
    cd data-api
    NODE_THEM="$TSX" chay_ca '^DA83-projects/' 1 test/phan-khu-thay-cum.test.ts ;;
  api)
    # Bộ ca tự cấy chạy TRƯỚC phép đếm có chủ đích: ca db-sach chứng minh không dòng cấy nào sang được DB đếm, nên con số vẫn là 33.
    tren_db_trong da83pc api-cay-trong
    tren_db da83p api-trong ;;
  api-cay-trong)
    cd data-api
    NODE_THEM="$TSX" chay_ca '^DA83-api/' 4 test/phan-khu-thay-cum.test.ts ;;
  api-trong)
    cd data-api
    NODE_THEM="$TSX" chay_ca '^DA83-api-that/' 4 "../$RANG/api-that.mts" ;;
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
    # Mạnh chọn «Trả số đếm» 24/12: dự án không hồ sơ mà có phân khu thì subzoneCount là số đếm, không còn null. Đúng ba dòng này ở projects.test.ts.
    LECH=$(printf '%s\n' "$LECH" | /usr/bin/grep -v -x -F -e '-    "projectId", "subdivisionName", "slug", "city", "buildingCount",' \
      -e '+    "projectId", "subdivisionName", "slug", "city", "buildingCount", "subzoneCount",' \
      -e '+  assert.equal(b.than.data.subzoneCount, 1, "DA83 dự án không hồ sơ vẫn đếm phân khu có tên riêng từ danh bạ");' || true)
    [ -z "$LECH" ] || { printf '%s\n' "$LECH"; echo "chay.sh hoi-quy: dòng đổi ngoài danh sách đóng"; exit 1; }
    chay_ca '^PB4[12]-' 35 pipeline/lam-tuoi-so-du-an.test.mjs
    # Ba lượt lần lượt, không song song: máy thu còn thu tin và đồng bộ. Tệp sổ cấy vùng của riêng nó nên cần DB trống từ migration.
    MA=0
    tren_db da83h hoi-quy-app || MA=1
    tren_db da83r hoi-quy-api || MA=1
    tren_db_trong da83s hoi-quy-so || MA=1
    [ "$MA" = 0 ] || { echo "chay.sh hoi-quy: KHÔNG ĐẠT"; exit 1; }
    echo "chay.sh hoi-quy: ĐẠT" ;;
  # Riêng ca vừa đổi kỳ vọng, chạy trước lượt chấm; hoi-quy chạy lại nó cùng cả tệp.
  ca-dn4) tren_db_trong da83d ca-dn4-trong ;;
  ca-dn4-trong)
    cd data-api
    NODE_THEM="$TSX" chay_ca '^DN4-AC-11/mot' 1 test/projects.test.ts ;;
  hoi-quy-app)
    cd app
    NODE_THEM="$TSX" chay_ca '.' 10 tests/trang-du-an-invest.test.tsx tests/hien-toa-phan-khu-nguyen-van.test.tsx ;;
  hoi-quy-api)
    cd data-api
    NODE_THEM="$TSX" chay_ca '.' 40 test/projects.test.ts test/properties.test.ts test/properties-ban-chieu.test.ts test/toa-treo-sau.test.ts ;;
  hoi-quy-so) chay_ca '^PB41-so-du-an-db/' 10 pipeline/tests/so-du-an.itest.mjs ;;
  *) echo "chay.sh: chế độ lạ «$CHE_DO»"; exit 2 ;;
esac
