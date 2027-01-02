#!/usr/bin/env bash
# chay.sh <ca|mot-don-vi|khop|ngay-ap|bao-cao|nhanh|vong-doi|thuoc-cu|ho-so-ap|bac-dich> — DO5: mười phép đo của evals.yaml, mỗi phép DB của riêng lượt.
# Cần Postgres: chỉ chạy ở khe phụ M5.
set -euo pipefail
cd "$(dirname "$0")/../../.."
[ "$(uname -n)" = OMRE-MANHPL-M5.local ] || { echo "chay.sh: không phải M5, không chạy"; exit 96; }
R=_acceptance/noi-can-vao-thang-bac/rang
thu() { bash db/db-thu.sh "oneinvest_suite_do5$1" "${@:2}"; }
ca() { thu "$1" --chay-trong node --test --test-concurrency=1 --test-reporter=spec --test-name-pattern="$2" pipeline/tests/noi-can-thang-bac.itest.mjs | tee "$RA"; /usr/bin/grep -Eq '^ℹ pass '"$3"'$' "$RA" || { echo "chay.sh: số ca đạt không phải $3 như viết trước"; exit 1; }; }
RA=$(mktemp); trap 'rm -f "$RA"' EXIT
case "${1:-}" in
  ca) ca ca '^AC-1 ' 2 ;;
  mot-don-vi) ca motdv '^AC-2 ' 1; thu motdv --chay node $R/that.mjs mot-don-vi ;;
  vong-doi) ca vongdoi 'AC-7' 4; thu vongdoi --chay node $R/that.mjs vong-doi ;;
  khop) thu khop --chay node $R/that.mjs khop ;;
  ngay-ap) thu ngayap --chay node $R/that.mjs ngay-ap ;;
  nhanh) thu nhanh --chay node $R/that.mjs nhanh ;;
  bao-cao) thu baocao --chay node $R/bao-cao.mjs bao-cao ;;
  bac-dich) thu bacdich --chay-trong node $R/bao-cao.mjs bac-dich-dung; thu bacdich --chay node $R/bao-cao.mjs bac-dich-that ;;
  thuoc-cu) thu thuoccu --chay node $R/thuoc-cu.mjs "${2:-1}" ;;
  ho-so-ap) thu hosoap --chay node $R/ho-so-ap.mjs ;;
  *) echo "chay.sh: phần phải là ca, mot-don-vi, khop, ngay-ap, bao-cao, nhanh, vong-doi, thuoc-cu, ho-so-ap hoặc bac-dich"; exit 2 ;;
esac
