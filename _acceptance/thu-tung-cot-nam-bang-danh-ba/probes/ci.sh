#!/usr/bin/env bash
# ci.sh — HT109 AC-6: bộ thử chạy chung với tệp khác, chạy như CI GitHub, đỏ khi CI không nhận ra cụm, tự bỏ qua ở cụm dùng chung; cụm sau lượt như trước.
# Tự gọi lại trong cụm dùng một lần của db/db-thu.sh. Thoát 0 đạt · 1 sai, nêu chặng.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL
[ "${1:-}" = trong ] || exec bash db/db-thu.sh oneinvest_suite_ht109ci --chay-trong bash "$PWD/_acceptance/thu-tung-cot-nam-bang-danh-ba/probes/ci.sh" trong
cd pipeline || exit 2
F=sync-cloud-nam-bang-pg.test.mjs; T="node --test --test-concurrency=1 --test-reporter=spec"; RA="$(mktemp -d "${TMPDIR:-/tmp}/ht109-ci.XXXXXX")"; trap 'rm -rf "$RA"' EXIT
hong() { echo "ci.sh: SAI — $1"; tail -40 "$RA/ra"; exit 1; }
co() { /usr/bin/grep -qE "$1" "$RA/ra"; }
soi() { node --input-type=module -e 'import pg from "pg"; const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
  const q = async (s) => (await c.query(s)).rows.map((r) => r.v).join(","); console.log(await q("SELECT datname v FROM pg_database ORDER BY 1"), "|", await q("SELECT rolname v FROM pg_roles ORDER BY 1")); await c.end();'; }
/usr/bin/grep -q "\"$F\"" test-nua.json && /usr/bin/grep -q "'$F'" package.json || { echo "ci.sh: SAI — bộ thử không nằm trong test-nua.json và npm test"; exit 1; }
TRUOC="$(soi)"; [ -n "$TRUOC" ] || { echo "ci.sh: SAI — không đọc được cụm"; exit 1; }
$T $F sync-cloud.test.mjs scripts/hang-viec-bong.test.mjs >"$RA/ra" 2>&1 && co '^ℹ skipped 0$' && co '✔ HT109/tung-cot' && co '✔ HVB-' || hong "chạy chung với tệp khác"
echo "1 chạy chung: đạt"
env -u DB_THU_CONTAINER GITHUB_ACTIONS=true CI=true $T $F >"$RA/ra" 2>&1 && co '^ℹ skipped 0$' && co '^ℹ pass 12$' || hong "như CI GitHub"
echo "2 như CI GitHub: đạt, không ca nào bị bỏ qua"
env -u DB_THU_CONTAINER -u GITHUB_ACTIONS CI=true $T $F >"$RA/ra" 2>&1 && hong "CI không nhận ra cụm mà vẫn xanh"
co 'CI mà bộ thử không nhận ra cụm dùng một lần' || hong "đỏ mà không đúng câu"
echo "3 CI không nhận ra cụm: đỏ đúng câu"
# Cụm dùng chung giả: một cổng đếm số lần có ai nối tới. Đối chứng dương: một lần nối cố ý phải đếm được là 1.
env -u DB_THU_CONTAINER -u GITHUB_ACTIONS -u CI node --input-type=module -e '
  import net from "node:net"; import { spawn } from "node:child_process";
  let n = 0; const s = net.createServer((c) => { n++; c.destroy(); }); await new Promise((r) => s.listen(0, "127.0.0.1", r));
  const cong = s.address().port;
  const ma = await new Promise((r) => spawn(process.execPath, ["--test", "--test-concurrency=1", "--test-reporter=spec", process.argv[1]], { stdio: "inherit", env: { ...process.env, DATABASE_URL: `postgres://thu:thu@127.0.0.1:${cong}/thu` } }).on("close", r));
  const bo = n; await new Promise((r) => net.connect(cong, "127.0.0.1").on("close", r).on("error", r));
  console.log(`nối khi thử ${bo} · đối chứng ${n - bo}`); s.close(); process.exit(ma === 0 && bo === 0 && n === 1 ? 0 : 1);' "$F" >"$RA/ra" 2>&1 && co '^ℹ skipped 11$' && co '^ℹ pass 1$' && co '✔ HT109/ma-thoat' && co '^nối khi thử 0 · đối chứng 1$' || hong "cụm dùng chung phải tự bỏ qua, không nối DB"
echo "4 cụm dùng chung: tự bỏ qua, 0 lần nối; đối chứng đếm được 1"
SAU="$(soi)"; [ "$TRUOC" = "$SAU" ] || { echo "ci.sh: SAI — cụm khác trước: $TRUOC → $SAU"; exit 1; }
echo "5 cụm sau như trước: $SAU"
