#!/bin/bash
# db.sh <tên ca> — VH2-AC-4, VH2-AC-5, VH2-AC-7 trên DB thử của riêng lượt (M5, hay Mac mini khi giữ s4). Không ghi DB.
set -uo pipefail
CA="${1:?cách dùng: db.sh VH2-AC-4|VH2-AC-5|VH2-AC-7}"
cd "$(dirname "$0")/../../.." || exit 2
RA="$(mktemp)"; trap 'rm -f "$RA"' EXIT
bash db/db-thu.sh oneinvest_suite_vh2 --chay node --test --test-concurrency=1 --test-name-pattern "^$CA " scripts/nhip-song-db.test.mjs >"$RA" 2>&1
MA=$?; cat "$RA"
# Không ca nào khớp tên, hay ca bị bỏ qua, thì không tính là đạt.
# Tệp tự thoát 0 khi thiếu DATABASE_URL thì node đếm cả tệp là 1 «pass»: đòi một dòng ✔ mang đúng tên ca.
/usr/bin/grep -q "^✔ $CA " "$RA" && ! /usr/bin/grep -q "bỏ qua — thiếu DATABASE_URL" "$RA" && /usr/bin/grep -q '^ℹ skipped 0' "$RA" && /usr/bin/grep -q '^ℹ fail 0' "$RA" || { echo "db.sh: $CA không có ca xanh, hay có ca bỏ qua hoặc đỏ" >&2; exit 1; }
exit $MA
