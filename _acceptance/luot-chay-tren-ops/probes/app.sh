#!/usr/bin/env bash
# app.sh <LCO-AC-n> — chạy đúng các ca của một AC trong app/tests/luot-chay{,-may-chu}.test.tsx trên cụm PostGIS dùng một lần, không chạm DB
# máy thu. Mã: LCO-AC-1, 2, 3, 4, 5, 7, 8. Mã thoát là mã của test; sai đối số thoát 2; lọc không trúng ca nào hoặc có ca bị bỏ qua thoát 1.
set -uo pipefail
MA="${1:-}"
[[ "$MA" =~ ^LCO-AC-([1-5]|7|8)$ ]] || { echo "cách dùng: app.sh LCO-AC-<1|2|3|4|5|7|8>" >&2; exit 2; }
cd "$(dirname "$0")/../../../app" || exit 2
RA="$(mktemp)"
trap 'rm -f "$RA"' EXIT
bash ../db/db-thu.sh oneinvest_suite_lco --chay-trong node --import tsx --test --test-concurrency=2 --test-reporter=spec \
  --test-name-pattern="^$MA " tests/luot-chay.test.tsx tests/luot-chay-may-chu.test.tsx 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
/usr/bin/grep -Eq "✔ $MA " "$RA" || { echo "app.sh: không ca nào khớp $MA" >&2; exit 1; }
/usr/bin/grep -Eq "^ℹ skipped 0$" "$RA" || { echo "app.sh: có ca bị bỏ qua" >&2; exit 1; }
