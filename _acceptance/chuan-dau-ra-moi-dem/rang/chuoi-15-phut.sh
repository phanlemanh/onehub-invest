#!/usr/bin/env bash
# E11 — bước mới không đổi gì hai bước có sẵn của chuỗi 15 phút. DB chép của riêng lượt. Tệp không được đổi so với điểm tách khỏi main thì soát trước, không cần DB.
set -euo pipefail
R=_acceptance/chuan-dau-ra-moi-dem/rang
goc=$(git merge-base HEAD origin/main)
git diff --exit-code --stat "$goc" -- scripts/cloud-sync.sh db/migrations pipeline/sync-cloud.mjs || { echo "đụng tệp của đường gửi cloud hay migration"; exit 1; }
echo "scripts/cloud-sync.sh, db/migrations, pipeline/sync-cloud.mjs không đổi so với ${goc:0:9}"
CU=$(mktemp -d "${TMPDIR:-/tmp}/c2-cu.XXXXXX"); trap 'rm -rf "$CU"' EXIT
git archive 1f98ef2bb pipeline scripts db collector app/src app/package.json agent | tar -x -C "$CU"
for m in app pipeline collector agent; do [ -d "$m/node_modules" ] && ln -s "$(cd "$m/node_modules" && pwd -P)" "$CU/$m/node_modules"; done
bash db/db-thu.sh oneinvest_suite_c2_e11 --chay node "$R/chuoi-15-phut.mjs" "$CU"
