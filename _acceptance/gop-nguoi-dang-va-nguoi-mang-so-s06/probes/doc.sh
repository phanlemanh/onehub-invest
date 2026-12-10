#!/usr/bin/env bash
# Chạy ca của một tiêu chí (doc.sh AC-2) hay mọi ca NG0 (doc.sh). Ca mang tên «NG0-AC-n …» ở pipeline/scripts/gop-nguoi-s06.test.mjs,
# chạy trên DB của riêng lượt (db/db-thu.sh --chay) — không ghi DB máy thu `oneinvest`.
set -euo pipefail
goc="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
mau="NG0-${1:-AC-}"
p=scripts/gop-nguoi-s06.test.mjs
grep -q "\"$mau" "$goc/pipeline/$p" || { echo "doc.sh: không có ca $mau trong pipeline/$p" >&2; exit 2; }
cd "$goc/pipeline" && perl -e 'alarm shift; exec @ARGV or die' 900 \
  bash ../db/db-thu.sh oneinvest_suite_ng0 --chay node --test --test-concurrency=1 --test-name-pattern="$mau" "$p"
