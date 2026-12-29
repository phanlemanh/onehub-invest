#!/usr/bin/env bash
# tat-ca.sh — chạy trước lượt chấm: bảy tiêu chí của hồ sơ (ba lệnh một lúc) và các tệp thử có sẵn chạm vùng này.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; R="$ROOT/_acceptance/ops-cloud-hien-s03/rang"; K="$(mktemp -d)"; trap 'rm -rf "$K"' EXIT
cd "$ROOT/app"
cu() { bash ../db/db-thu.sh oneinvest_suite_vh3cu --chay node --import tsx --test --test-concurrency=1 tests/{o-kpi-chi-do-local,lockdown-cloud-theo-facts,nhom-s03-tren-cloud,kev2-thu-thap,gio-ops-gio-vn,ops-nhan-ma-nguon,collections-khong-so-s02}.test.tsx; }
(cu >"$K/co-san" 2>&1; echo $? >"$K/co-san.ma") &
seq 1 7 | xargs -P 3 -I{} bash -c 'bash "$1/chay.sh" AC-{} >"$2/AC-{}" 2>&1; echo $? >"$2/AC-{}.ma"' _ "$R" "$K"
wait
loi=0
for t in AC-{1..7} co-san; do
  m=$(cat "$K/$t.ma"); echo "== $t mã $m: $(grep -E '^(ℹ|#) (pass|fail|skipped|duration)|^chay.sh' "$K/$t" | tr '\n' ' ')"
  [ "$m" = 0 ] || { loi=1; grep -nE '✖|not ok|Error|chay.sh|db-thu' "$K/$t" | head -40; }
done
exit $loi
