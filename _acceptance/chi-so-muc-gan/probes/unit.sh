#!/usr/bin/env bash
# unit.sh <DA14-AC-n> — chạy đúng các ca của một AC trong pipeline/scripts/muc-gan.test.mjs (không DB). Mã: DA14-AC-1…4.
set -uo pipefail
MA="${1:-}"
[[ "$MA" =~ ^DA14-AC-[1-4]$ ]] || { echo "cách dùng: unit.sh DA14-AC-<1..4>" >&2; exit 2; }
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
RA="$(mktemp)"
trap 'rm -f "$RA"' EXIT
cd "$GOC/pipeline" || exit 2
node --test --test-reporter=spec --test-name-pattern="^$MA " scripts/muc-gan.test.mjs 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
/usr/bin/grep -Eq 'pass [1-9]' "$RA" || { echo "unit.sh: không ca nào khớp $MA" >&2; exit 1; }
