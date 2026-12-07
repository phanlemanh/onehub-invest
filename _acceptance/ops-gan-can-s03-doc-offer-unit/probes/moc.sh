#!/usr/bin/env bash
# moc.sh <mã> — hồ sơ ops-gan-can-s03-doc-offer-unit: chạy các ca mang mã trong tests/so-moc-s03.itest.mjs trên cụm dùng một lần
# (db/db-thu.sh oneinvest_suite_on26_moc --chay-trong, không DB chung), đòi đúng số ca đạt đã khai, 0 ca hỏng. Gốc kho suy từ vị trí tệp.
set -euo pipefail
MA="${1:?cách dùng: moc.sh <mã ca>}"
case "$MA" in
  ON26-AC-1) CAN=4 ;;
  ON26-AC-2) CAN=3 ;;
  ON26-AC-3) CAN=1 ;;
  ON26-AC-4) CAN=2 ;;
  *) echo "moc.sh: mã lạ $MA" >&2; exit 2 ;;
esac
GOC="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
LOG="$(mktemp -t on26.XXXXXX)"
trap 'rm -f "$LOG"' EXIT
set +e
( cd "$GOC/pipeline" && bash ../db/db-thu.sh oneinvest_suite_on26_moc --chay-trong node --test --test-concurrency=1 --test-name-pattern="^$MA " tests/so-moc-s03.itest.mjs ) >"$LOG" 2>&1
RC=$?
set -e
cat "$LOG"
PASS=$(grep -E '^(ℹ|#) pass ' "$LOG" | tail -1 | grep -oE '[0-9]+$' || echo 0)
FAIL=$(grep -E '^(ℹ|#) fail ' "$LOG" | tail -1 | grep -oE '[0-9]+$' || echo 0)
echo "moc.sh $MA: đạt $PASS/$CAN ca, hỏng $FAIL, mã lệnh $RC"
[ "$RC" -eq 0 ] && [ "$FAIL" -eq 0 ] && [ "$PASS" -eq "$CAN" ]
