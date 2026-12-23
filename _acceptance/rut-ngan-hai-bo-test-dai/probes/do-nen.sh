#!/usr/bin/env bash
# HT83 — đo nền trên M5 (gọi qua may-phu.mjs, từ gốc kho): bài đo từng phần, bản thử test-posts tập nhỏ, rồi test-posts nguyên bản.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"; P=_acceptance/rut-ngan-hai-bo-test-dai/probes; T=pipeline/scripts/_ht83-thu.test.mjs
trap 'rm -f "$T"' EXIT
uptime; echo "── từng phần"; bash db/db-thu.sh oneinvest_suite_ht83a --chay node $P/do-gio.mjs
uptime; echo "── bản thử tập nhỏ"; node $P/ban-thu-test-posts.mjs 2000 > "$T"; bash db/db-thu.sh oneinvest_suite_ht83b --chay node --test "$T" 2>&1 | grep -vE 'broker:'
uptime; echo "── nguyên bản"; bash db/db-thu.sh oneinvest_suite_ht83c --chay node --test pipeline/scripts/test-posts.test.mjs 2>&1 | grep -vE 'broker:'
uptime
