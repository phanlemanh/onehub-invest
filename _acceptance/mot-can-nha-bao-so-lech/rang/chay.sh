#!/usr/bin/env bash
# chay.sh — lệnh riêng của hồ sơ mot-can-nha-bao-so-lech (DO4): chạy các ca của một tiêu chí trong app/tests/mot-can-nha-lech.test.tsx
# trên cụm PostGIS dùng một lần (DB trống từ migration, số bịa). Không ca nào chạy hay có ca bị bỏ qua thì thoát 1.
# Dùng: chay.sh AC-<1..4>
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
ca="${1:?dùng: chay.sh AC-<1..4>}"
[[ "$ca" =~ ^AC-[1-4]$ ]] || { echo "chay.sh: ca lạ «$ca»" >&2; exit 2; }
cd "$ROOT/app"
out="$(mktemp)"; trap 'rm -f "$out"' EXIT
bash ../db/db-thu.sh "oneinvest_suite_do4_${ca#AC-}" --chay-trong node --import tsx --test --test-concurrency=1 --test-name-pattern="^DO4-$ca " tests/mot-can-nha-lech.test.tsx | tee "$out"
grep -qE "^(ℹ|#) pass [1-9]" "$out" && grep -qE "^(ℹ|#) skipped 0" "$out" || { echo "chay.sh: $ca không ca nào chạy, hoặc có ca bị bỏ qua" >&2; exit 1; }
