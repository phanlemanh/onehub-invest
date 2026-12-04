#!/usr/bin/env bash
# dtt.sh <AC> <số ca> — chạy các ca DTT-AC-<n>; đạt khi đúng <số ca> ca xanh, 0 đỏ, 0 bỏ qua (mẫu khớp 0 ca thì đỏ).
set -uo pipefail
[[ "${1:-}" =~ ^[1-5]$ && "${2:-}" =~ ^[1-9][0-9]*$ ]] || { echo "cách dùng: dtt.sh <1..5> <số ca>" >&2; exit 2; }
cd "$(dirname "$0")/../../.." || exit 2
RA="$(node --test --test-reporter=spec --test-name-pattern="^DTT-AC-$1 " pipeline/scripts/db-thu-khong-treo.test.mjs 2>&1)"; MA=$?
echo "$RA"
[ $MA -eq 0 ] && echo "$RA" | /usr/bin/grep -qx "ℹ pass $2" && echo "$RA" | /usr/bin/grep -qx 'ℹ fail 0' && echo "$RA" | /usr/bin/grep -qx 'ℹ skipped 0' || { echo "dtt: AC-$1 không đúng $2 ca xanh" >&2; exit 1; }
