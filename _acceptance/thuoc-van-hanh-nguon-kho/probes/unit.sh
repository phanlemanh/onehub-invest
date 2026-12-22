#!/usr/bin/env bash
# unit.sh <NK2-AC-n> — chạy đúng các ca của một AC trong pipeline/scripts/nguon-kho.test.mjs (không DB). Mã: NK2-AC-3 · NK2-AC-4.
set -uo pipefail
MA="${1:-}"
[[ "$MA" =~ ^NK2-AC-[34]$ ]] || { echo "cách dùng: unit.sh NK2-AC-<3|4>" >&2; exit 2; }
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
RA="$(mktemp)"
trap 'rm -f "$RA"' EXIT
cd "$GOC/pipeline" || exit 2
node --test --test-reporter=spec --test-name-pattern="^$MA " scripts/nguon-kho.test.mjs 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
/usr/bin/grep -Eq 'pass [1-9]' "$RA" || { echo "unit.sh: không ca nào khớp $MA" >&2; exit 1; }
