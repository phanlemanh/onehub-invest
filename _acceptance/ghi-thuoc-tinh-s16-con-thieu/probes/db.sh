#!/usr/bin/env bash
# db.sh <DA81-AC-n> — chạy đúng ca của một AC trong pipeline/tests/thuoc-tinh-can-s16-giu.itest.mjs trên cụm PostGIS dùng một lần (DB trống từ
# migration, không chạm DB :5433). DA81-AC-4 chạy thêm các ca DA40, DA48 sẵn có (tự dựng DB oneinvest_dbv_* trên cùng cụm).
# Sai đối số thoát 2; lọc không trúng ca nào thoát 1.
set -uo pipefail
MA="${1:-}"
[[ "$MA" =~ ^DA81-AC-[234567]$ ]] || { echo "cách dùng: db.sh DA81-AC-<2|3|4|5|6|7>" >&2; exit 2; }
cd "$(dirname "$0")/../../.." || exit 2
source _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/khong-cloud.sh
RA="$(mktemp)"; trap 'rm -rf "$RA" "$NHA_TRONG"' EXIT
CA="node --test --test-concurrency=1 --test-reporter=spec --test-name-pattern='^$MA ' pipeline/tests/thuoc-tinh-can-s16-giu.itest.mjs"
# Bỏ đúng một ca: «TTC-AC-1 113 áp lần hai…» áp migration bằng docker exec, mà lớp cách ly đổi HOME nên docker không thấy máy chủ. Ca ấy chỉ đo
# migration 113, tệp hàng này không đụng. Không nới lớp cách ly để chạy nó.
[ "$MA" = DA81-AC-4 ] && CA="$CA && DBV_PG_SERVER=\"\${DATABASE_URL%/*}\" node --test --test-concurrency=1 --test-reporter=spec --test-name-pattern='^(TTC-AC-1 bảng|TTC-AC-[2-7]|RMH-)' pipeline/tests/thuoc-tinh-can-s16.itest.mjs pipeline/tests/thuoc-tinh-can-s16-rut.itest.mjs"
bash db/db-thu.sh "oneinvest_suite_da81_${MA##*-}" --chay-trong "${KHONG_CLOUD[@]}" bash -c "$CA" 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
/usr/bin/grep -Fq "✔ $MA " "$RA" || { echo "db.sh: không ca nào khớp $MA" >&2; exit 1; }
[ "$MA" != DA81-AC-4 ] || { /usr/bin/grep -Fq "✔ RMH-AC-5 " "$RA" && /usr/bin/grep -Fq "✔ TTC-AC-7 " "$RA"; } || { echo "db.sh: các ca DA40, DA48 không chạy" >&2; exit 1; }
