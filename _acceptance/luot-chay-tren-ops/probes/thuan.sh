#!/usr/bin/env bash
# thuan.sh <LCO-AC-n> — chạy đúng các ca của một AC trong app/tests/luot-chay-thuan.test.tsx, không cần DB. Mã: LCO-AC-3, 4, 6.
set -uo pipefail
MA="${1:-}"
[[ "$MA" =~ ^LCO-AC-[346]$ ]] || { echo "cách dùng: thuan.sh LCO-AC-<3|4|6>" >&2; exit 2; }
cd "$(dirname "$0")/../../../app" || exit 2
RA="$(mktemp)"
trap 'rm -f "$RA"' EXIT
env -u DATABASE_URL node --import tsx --test --test-reporter=spec --test-name-pattern="^$MA " tests/luot-chay-thuan.test.tsx 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
/usr/bin/grep -Eq "✔ $MA " "$RA" || { echo "thuan.sh: không ca nào khớp $MA" >&2; exit 1; }
