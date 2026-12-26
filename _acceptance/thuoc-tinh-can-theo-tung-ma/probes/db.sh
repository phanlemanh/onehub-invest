#!/usr/bin/env bash
# db.sh <DA80-AC-n | tat-ca> — chạy đúng các ca của một AC trong pipeline/tests/thuoc-tinh-can-tung-ma.itest.mjs trên cụm PostGIS dùng một lần
# (DB trống từ migration, không chạm DB :5433) và ca thuần cùng nhãn, kèm bộ ca sẵn có của lệnh mà AC ấy sửa. Sai đối số thoát 2; lọc không trúng ca nào thoát 1.
set -uo pipefail
MA="${1:-}"
[[ "$MA" =~ ^(DA80-AC-[34567]|tat-ca)$ ]] || { echo "cách dùng: db.sh DA80-AC-<3|4|5|6|7> hoặc tat-ca" >&2; exit 2; }
cd "$(dirname "$0")/../../.." || exit 2
source _acceptance/thuoc-tinh-can-theo-tung-ma/probes/khong-cloud.sh
# Ca sẵn có của DA40, DA48 tự dựng DB trên chính cụm của lượt (DBV_PG_SERVER). Bỏ đúng một ca, như hồ sơ DA81: «TTC-AC-1 113 áp lần hai…» áp lại
# migration 113, 118 trên lược đồ mới nhất. Ca ấy đỏ sẵn từ khi migration sau đổi cùng lược đồ (đo 25/12, hàng này không đụng migration nào).
RA="$(mktemp)"; trap 'rm -rf "$RA" "$NHA_TRONG"' EXIT
# Bộ sẵn có chạy TRƯỚC: ca của nó hoàn tác, còn ca mới COMMIT và để lại dòng đã rút (cấm xoá) mà bộ sẵn có đếm trên cả bảng.
T=pipeline/tests
MAU="^$MA "; [ "$MA" = tat-ca ] && MAU="^DA80-"
CU=()
case "$MA" in
  DA80-AC-3) CU=("$T/thuoc-tinh-can-s16.itest.mjs" "$T/thuoc-tinh-can-s16-rut.itest.mjs") ;;
  DA80-AC-4) CU=("$T/thuoc-tinh-can-s16-giu.itest.mjs") ;;
  DA80-AC-5|tat-ca) CU=("$T/thuoc-tinh-can-nguon-kho.itest.mjs") ;;
esac
bash db/db-thu.sh "oneinvest_suite_da80_${MA##*-}" --chay-trong "${KHONG_CLOUD[@]}" bash -c '
  export DBV_PG_SERVER="${DATABASE_URL%/*}"
  mau="$1"; shift; moi="$1"; shift
  [ $# -eq 0 ] || node --test --test-concurrency=1 --test-reporter=spec --test-skip-pattern="^TTC-AC-1 113 áp lần hai" "$@" || exit 1
  node --test --test-concurrency=1 --test-reporter=spec --test-name-pattern="$mau" "$moi" pipeline/tests/thuoc-tinh-can-tung-ma.test.mjs pipeline/tests/muc-ghi-thuoc-tinh.test.mjs' _ "$MAU" "$T/thuoc-tinh-can-tung-ma.itest.mjs" ${CU[@]+"${CU[@]}"} 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
DAU="✔ $MA "; [ "$MA" = tat-ca ] && DAU="✔ DA80-"
/usr/bin/grep -Fq "$DAU" "$RA" || { echo "db.sh: không ca nào khớp $MA" >&2; exit 1; }
