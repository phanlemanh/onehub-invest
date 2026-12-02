#!/usr/bin/env bash
# ba-ben.sh — E7 (AC-7): trên bản chép DB máy thu của riêng lượt (db-thu.sh --chay, xoá khi xong) đã áp 146, so từng tin ba bên.
set -uo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$GOC" || exit 2
# Vòng 2 (GS phán 02/12): nhường E6 vào trước, rồi đợi E6 nhả khoá tư vấn 1460146 (tối đa 40 phút) mới chép DB.
sleep 20
node -e '
const pg = require(process.argv[1]);
const c = new pg.Client({ connectionString: process.argv[2] });
(async () => { await c.connect(); await c.query("SET statement_timeout = 2400000"); await c.query("SELECT pg_advisory_lock(1460146)"); await c.end(); })()
  .catch((e) => { console.error("ba-ben: không đợi được E6: " + e.message); process.exit(1); });
' "$GOC/pipeline/node_modules/pg" "${DATABASE_URL:-postgres://oneinvest:oneinvest@localhost:5433/oneinvest}" || exit 2
bash db/db-thu.sh oneinvest_suite_b1_bb --chay node --import "$GOC/app/node_modules/tsx/dist/loader.mjs" _acceptance/bac-b1-chi-khu-cap-phuong/probes/ba-ben.mjs
