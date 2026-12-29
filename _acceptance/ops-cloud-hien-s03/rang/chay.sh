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
# node --test tính chính tệp là một test đạt khi mẫu không khớp ca nào, nên đếm dòng của đúng ca, không đọc tổng «pass».
n=$(grep -cE "^[[:space:]]*(✔|ok [0-9]+ -) VH3-$ca " "$out" || true)
[ "$n" -gt 0 ] && ! grep -qE "^(ℹ|#) skipped [1-9]" "$out" || { echo "chay.sh: $ca có $n ca đạt, hoặc có ca bị bỏ qua" >&2; exit 1; }
echo "chay.sh: $ca $n ca đạt"
