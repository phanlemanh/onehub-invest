#!/usr/bin/env bash
# chay.sh — lệnh riêng của hồ sơ ops-cloud-hien-s03 (VH3): chạy các ca của một tiêu chí trong tệp kenh-s03-tren-cloud.test.tsx
# trên DB của riêng lượt. Không ca nào chạy thì thoát 1. Dùng: chay.sh AC-<1..7>
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
ca="${1:?dùng: chay.sh AC-<1..7>}"
[[ "$ca" =~ ^AC-[1-7]$ ]] || { echo "chay.sh: ca lạ «$ca»" >&2; exit 2; }
cd "$ROOT/app"
out="$(mktemp)"; trap 'rm -f "$out"' EXIT
bash ../db/db-thu.sh oneinvest_suite_vh3 --chay node --import tsx --test --test-concurrency=1 --test-name-pattern="^VH3-$ca " tests/kenh-s03-tren-cloud.test.tsx | tee "$out"
grep -qE "^(ℹ|#) pass [1-9]" "$out" || { echo "chay.sh: không ca nào của $ca được chạy" >&2; exit 1; }
