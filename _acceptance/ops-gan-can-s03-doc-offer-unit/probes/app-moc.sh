#!/usr/bin/env bash
# app-moc.sh <mã> — hồ sơ ops-gan-can-s03-doc-offer-unit: chạy các ca mang mã trong tests/so-moc-s03.test.tsx trên cụm dùng một lần
# (db/db-thu.sh oneinvest_suite_on26_app --chay-trong, không DB chung), đòi đúng số ca đạt đã khai, 0 ca hỏng. Gốc kho suy từ vị trí tệp.
set -euo pipefail
MA="${1:-ON26-AC-5}"
case "$MA" in
  ON26-AC-5) CAN=5 ;;
  *) echo "app-moc.sh: mã lạ $MA" >&2; exit 2 ;;
esac
GOC="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
LOG="$(mktemp -t on26.XXXXXX)"
trap 'rm -f "$LOG"' EXIT
set +e
( cd "$GOC/app" && bash ../db/db-thu.sh oneinvest_suite_on26_app --chay-trong node --import tsx --test --test-concurrency=1 --test-name-pattern="^$MA " tests/so-moc-s03.test.tsx ) >"$LOG" 2>&1
RC=$?
set -e
cat "$LOG"
PASS=$(grep -E '^(ℹ|#) pass ' "$LOG" | tail -1 | grep -oE '[0-9]+$' || echo 0)
FAIL=$(grep -E '^(ℹ|#) fail ' "$LOG" | tail -1 | grep -oE '[0-9]+$' || echo 0)
echo "app-moc.sh $MA: đạt $PASS/$CAN ca, hỏng $FAIL, mã lệnh $RC"
[ "$RC" -eq 0 ] && [ "$FAIL" -eq 0 ] && [ "$PASS" -eq "$CAN" ]
