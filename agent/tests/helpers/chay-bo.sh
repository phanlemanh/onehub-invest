#!/usr/bin/env bash
# chay-bo.sh — trọn bộ test agent, gọi từ `npm test` qua db/db-thu.sh --chay (HT87).
# Lớp trần tiền ghi sổ ở DB và chỉ cho lời gọi giả ghi vào DB oneinvest_suite_*. Ở máy, db-thu đã đặt DATABASE_URL tới DB của lượt. Trên CI
# không có container one-invest-db nên db-thu chạy thẳng lệnh, DATABASE_URL trống, và DB của job tên «oneinvest»: dựng DB riêng mang tên suite
# trên cùng Postgres của job, như job pipeline làm cho phép quét lược đồ.
set -euo pipefail
cd "$(dirname "$0")/../.."
# GITHUB_ACTIONS (scripts/ci-test-local.mjs cũng đặt): CI=true gõ tay trên máy thật không được dựng DB ở cụm :5433.
if [ -z "${DATABASE_URL:-}" ] && [ "${GITHUB_ACTIONS:-}" = "true" ]; then
  may="postgres://oneinvest:oneinvest@localhost:5433"
  node -e 'const pg = require("pg"); const c = new pg.Client({ connectionString: process.argv[1] });
    c.connect().then(() => c.query("CREATE DATABASE oneinvest_suite_agent")).then(() => c.end()).catch((e) => { console.error(`chay-bo: ${e.message}`); process.exit(1); });' "$may/postgres"
  export DATABASE_URL="$may/oneinvest_suite_agent" TEST_DATABASE_URL_ADMIN="$may/oneinvest_suite_agent"
  node ../scripts/ci-db-init.mjs
fi
node --import tsx tests/helpers/chuan-bi-tran.ts
exec node --import tsx --test --test-concurrency=1 "tests/*.test.ts"
