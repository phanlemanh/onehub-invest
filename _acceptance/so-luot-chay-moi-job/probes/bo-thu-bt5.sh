#!/usr/bin/env bash
# bo-thu-bt5.sh — BT6 E10 (AC-9): bộ thử đã ký của BT5 không mất gì, rồi chạy trọn bằng đúng hai lệnh đã ký (slc_db, slc_thuan).
# Cụm PostGIS dùng một lần, không chạm DB chung. Thoát 0 đạt; khác 0 là đỏ.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
node _acceptance/so-luot-chay-moi-job/probes/bo-thu-bt5.mjs || exit 1
RA=$(mktemp -d) || exit 2
trap 'rm -rf "$RA"' EXIT
bash db/db-thu.sh oneinvest_suite_slc --chay-trong node --test --test-concurrency=1 pipeline/scripts/so-luot-chay.test.mjs >"$RA/db" 2>&1 &
P_DB=$!
node --test pipeline/scripts/so-luot-chay-thuan.test.mjs >"$RA/thuan" 2>&1; M_THUAN=$?
wait "$P_DB"; M_DB=$?
rc=0
for b in db thuan; do
  ma=$M_DB; [ "$b" = thuan ] && ma=$M_THUAN
  so=$(sed -nE 's/^(ℹ|#) (tests|fail|skipped|todo) ([0-9]+)$/\2 \3/p' "$RA/$b" | tr '\n' ' ')
  echo "bộ thử BT5 ($b): mã $ma · $so"
  if [ "$ma" -ne 0 ] || ! [[ "$so" =~ ^tests\ [1-9][0-9]*\ fail\ 0\ skipped\ 0\ todo\ 0\ $ ]]; then
    echo "SLM-AC-9 bộ thử BT5 ($b) không xanh trọn"; tail -60 "$RA/$b"; rc=1
  fi
done
exit $rc
