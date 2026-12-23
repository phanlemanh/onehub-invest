#!/usr/bin/env bash
# HT83 — đo nền trên M5 (gọi qua may-phu.mjs, từ gốc kho). Đối số: tung-phan · test-posts · kdm (chạy lần lượt).
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"; P=_acceptance/rut-ngan-hai-bo-test-dai/probes; T=pipeline/scripts/_ht83-thu.test.mjs
trap 'rm -f "$T"' EXIT
for x in "$@"; do
  uptime; echo "── $x"
  case "$x" in
    tung-phan) bash db/db-thu.sh oneinvest_suite_ht83a --chay node $P/do-gio.mjs ;;
    test-posts) node $P/ban-thu-test-posts.mjs 2000 > "$T"; bash db/db-thu.sh oneinvest_suite_ht83b --chay node --test "$T" 2>&1 | grep -vE 'broker:' ;;
    test-posts-s05) node $P/ban-thu-test-posts.mjs 2000 > "$T"; bash db/db-thu.sh oneinvest_suite_ht83b --chay node --test --test-name-pattern='^AC-(9|3) ' "$T" 2>&1 | grep -vE 'broker:' ;;
    bo-sung) bash db/db-thu.sh oneinvest_suite_ht83m --chay node $P/do-bo-sung.mjs ;;
    nghi) bash db/db-thu.sh oneinvest_suite_ht83n --chay node $P/do-nghi.mjs ;;
    kdm) bash db/db-thu.sh oneinvest_suite_ht83k --chay node $P/ban-thu-kdm.mjs ;;
  esac
done
uptime
