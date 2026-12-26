#!/usr/bin/env bash
# db.sh <DA84-AC-n> — E3, E4, E7, E11: đúng các ca của một AC trên cụm PostGIS dùng một lần (DB trống từ migration, không chạm DB :5433), kèm bộ ca
# sẵn có của lệnh mà AC ấy sửa. Sai đối số thoát 2; lọc không trúng ca nào thoát 1.
set -uo pipefail
MA="${1:-}"
[[ "$MA" =~ ^DA84-AC-[3469]$ ]] || { echo "cách dùng: db.sh DA84-AC-<3|4|6|9>" >&2; exit 2; }
cd "$(dirname "$0")/../../.." || exit 2
source _acceptance/bo-phong-ngu-giu-cho/probes/khong-cloud.sh
RA="$(mktemp)"; trap 'rm -rf "$RA" "$NHA_TRONG"' EXIT
T=pipeline/tests
MOI="$T/thuoc-tinh-can-s16-giu-cho.itest.mjs"
CU=()
case "$MA" in
  DA84-AC-3) CU=("$T/thuoc-tinh-can-s16.itest.mjs" "$T/thuoc-tinh-can-s16-rut.itest.mjs") ;;
  DA84-AC-4) CU=("$T/thuoc-tinh-can-nguon-kho.itest.mjs") ;;
  DA84-AC-6) CU=("$T/thuoc-tinh-can-s16-giu.itest.mjs" "$T/thuoc-tinh-can-tung-ma.itest.mjs") ;;
  DA84-AC-9) MOI="$T/thuoc-tinh-can-s16-giu-cho-dong-bo.itest.mjs" ;;
esac
# Bỏ đúng một ca sẵn có, như hồ sơ DA80, DA81: «TTC-AC-1 113 áp lần hai…» áp lại migration 113, 118 trên lược đồ mới nhất, đỏ sẵn từ trước vòng.
# Mỗi tệp sẵn có một lời gọi: các tệp TRUNCATE chung bảng nên không chạy chung tiến trình; bộ mới chạy sau cùng.
bash db/db-thu.sh "oneinvest_suite_da84_ac${MA##*-}" --chay-trong "${KHONG_CLOUD[@]}" bash -c '
  export DBV_PG_SERVER="${DATABASE_URL%/*}"
  mau="$1"; moi="$2"; shift 2
  for t in "$@"; do node --test --test-concurrency=1 --test-reporter=spec --test-skip-pattern="^TTC-AC-1 113 áp lần hai" "$t" || exit 1; done
  node --test --test-concurrency=1 --test-reporter=spec --test-name-pattern="^$mau " "$moi"' _ "$MA" "$MOI" ${CU[@]+"${CU[@]}"} 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
/usr/bin/grep -Fq "✔ $MA " "$RA" || { echo "db.sh: không ca nào khớp $MA" >&2; exit 1; }
