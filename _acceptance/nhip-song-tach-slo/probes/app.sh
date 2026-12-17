#!/bin/bash
# app.sh VH2-AC-6 — khối liveness từ push-ops-facts thật tới readOpsFacts của app, trên DB thử của riêng lượt (M5, hay Mac mini khi giữ s4).
set -uo pipefail
CA="${1:-}"
[ "$CA" = "VH2-AC-6" ] || { echo "cách dùng: app.sh VH2-AC-6" >&2; exit 2; }
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
RA="$(mktemp)"; trap 'rm -f "$RA"' EXIT
cd "$GOC/app" || exit 2
bash ../db/db-thu.sh oneinvest_suite_vh2_app --chay node --import tsx --test --test-concurrency=1 --test-reporter=spec \
  --test-name-pattern="^$CA " tests/nhip-song-facts.test.ts >"$RA" 2>&1
MA=$?; cat "$RA"
# Tệp tự thoát 0 khi thiếu DATABASE_URL: đòi đủ bốn ca xanh mang đúng tên, không bỏ qua, không đỏ.
[ "$(/usr/bin/grep -c "^✔ $CA " "$RA")" -eq 4 ] && ! /usr/bin/grep -q "bỏ qua — thiếu DATABASE_URL" "$RA" \
  && /usr/bin/grep -q '^ℹ skipped 0' "$RA" && /usr/bin/grep -q '^ℹ fail 0' "$RA" \
  || { echo "app.sh: $CA không đủ bốn ca xanh, hay có ca bỏ qua hoặc đỏ" >&2; exit 1; }
exit $MA
