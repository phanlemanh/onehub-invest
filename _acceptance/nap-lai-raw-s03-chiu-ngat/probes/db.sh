#!/usr/bin/env bash
# db.sh <ca> — ZC25: các ca chạm DB của nap-lai-raw-s03.itest.mjs trong cụm PostGIS dùng một lần, DB trống từ migration.
# ca: thu-tu (AC-1) · luat-cu (AC-2) · ngat (AC-3) · khong-bo (AC-4) · finalize (AC-5). Thoát 0 đạt · 1 đỏ · 2 gõ sai hay thiếu đồ.
set -uo pipefail
case "${1:-}" in
  thu-tu) SO=4 ;; luat-cu|khong-bo) SO=3 ;; ngat|finalize) SO=2 ;;
  *) echo "db.sh: cần một trong thu-tu, luat-cu, ngat, khong-bo, finalize"; exit 2 ;;
esac
CA="$1"; source "$(dirname "$0")/chung.sh"
lay_cay_cu
bash db/db-thu.sh oneinvest_suite_zc25 --chay-trong node --test --test-concurrency=1 --test-reporter=spec --test-name-pattern="^\[$CA\]" \
  pipeline/tests/nap-lai-raw-s03.itest.mjs 2>&1 | tee "$T/ra"
MA=${PIPESTATUS[0]}
[ "$MA" = 0 ] && [ "$(dem "$T/ra" pass)" = "$SO" ] && [ "$(dem "$T/ra" fail)" = 0 ] && [ "$(dem "$T/ra" skipped)" = 0 ] \
  && dat "$CA: $SO/$SO ca, 0 bỏ qua" || hong "$CA: mã $MA, đạt $(dem "$T/ra" pass), cần $SO"
exit $FAIL
