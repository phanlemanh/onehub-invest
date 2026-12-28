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
# Ba phần không phụ thuộc nhau, mỗi phần một DB chép riêng: chuỗi thật, và hai tệp test sẵn có ở cây cũ, cây mới.
chay() { local ten=$1; shift; local t m; t=$(date +%s); bash db/db-thu.sh "oneinvest_suite_c2_$ten" --chay "$@" 2>&1 | sed "s/^/[$ten] /"; m=${PIPESTATUS[0]}; echo "[$ten] mã $m, $(( $(date +%s) - t )) giây"; return "$m"; }
set +e
chay chuoi node "$R/chuoi-15-phut.mjs" "$CU" & a=$!
chay cu node "$R/chuoi-test.mjs" "$CU" "$CU/cu.json" & b=$!
chay moi node "$R/chuoi-test.mjs" "$PWD" "$CU/moi.json" & c=$!
wait $a; ma=$?; wait $b; mb=$?; wait $c; mc=$?
[ "$ma$mb$mc" = 000 ] || { echo "CHƯA ĐẠT: chuỗi $ma, test cây cũ $mb, test cây mới $mc"; exit 1; }
node -e 'const [c, m] = process.argv.slice(1).map((f) => JSON.parse(require("fs").readFileSync(f, "utf8")));
  const dat = m.ma === 0 && m.pass > 0 && JSON.stringify(c) === JSON.stringify(m);
  console.log(`${dat ? "ĐẠT  " : "HỎNG "} hai tệp test sẵn có: cũ ${JSON.stringify(c)}, mới ${JSON.stringify(m)}`); process.exit(dat ? 0 : 1)' "$CU/cu.json" "$CU/moi.json"
