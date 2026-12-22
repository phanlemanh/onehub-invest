#!/usr/bin/env bash
# thuan.sh <DA77-AC-n> — chạy đúng các ca của một AC trong pipeline/tests/thuoc-tinh-can-chuan.test.mjs, không DB. Mã: DA77-AC-1 · 2 · 3.
# Sai đối số thoát 2; lọc không trúng ca nào thoát 1.
set -uo pipefail
MA="${1:-}"
[[ "$MA" =~ ^DA77-AC-[123]$ ]] || { echo "cách dùng: thuan.sh DA77-AC-<1|2|3>" >&2; exit 2; }
cd "$(dirname "$0")/../../.." || exit 2
source _acceptance/chuan-hoa-thuoc-tinh-can/probes/khong-cloud.sh
RA="$(mktemp)"; trap 'rm -rf "$RA" "$NHA_TRONG"' EXIT
"${KHONG_CLOUD[@]}" node --test --test-reporter=spec --test-name-pattern="^$MA " pipeline/tests/thuoc-tinh-can-chuan.test.mjs 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
/usr/bin/grep -Eq 'pass [1-9]' "$RA" || { echo "thuan.sh: không ca nào khớp $MA" >&2; exit 1; }
