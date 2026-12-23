#!/usr/bin/env bash
# PB43 E9 — bản chạy để chụp màn: dev server của worktree ở cổng 3471, đọc DB máy thu bằng phiên CHỈ ĐỌC (GS phán 23/12).
#   dev-chi-doc.sh kiem   in trạng thái phiên qua đúng pool của app (app/src/lib/db.ts); không phải «on» thì thoát 5
#   dev-chi-doc.sh        kiểm như trên rồi mở dev server
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../../app"
export DATABASE_URL='postgres://oneinvest:oneinvest@localhost:5433/oneinvest?options=-c%20default_transaction_read_only%3Don'
node --import tsx --input-type=module -e '
  const { pool } = await import("./src/lib/db.ts");
  const c = await Promise.all([1, 2, 3].map(() => pool.connect()));
  const kq = await Promise.all(c.map((x) => x.query("SELECT pg_backend_pid() AS pid, current_database() AS db, current_setting($$default_transaction_read_only$$) AS mac_dinh, current_setting($$transaction_read_only$$) AS giao_dich")));
  c.forEach((x) => x.release());
  for (const { rows: [r] } of kq) console.log(`PHIEN pid ${r.pid} db ${r.db} default_transaction_read_only=${r.mac_dinh} transaction_read_only=${r.giao_dich}`);
  await pool.end();
  if (kq.some(({ rows: [r] }) => r.mac_dinh !== "on" || r.giao_dich !== "on")) { console.error("PB43 phiên không chỉ đọc — dừng"); process.exit(5); }
  console.log("PHIEN CHI DOC PASS");
'
[ "${1:-}" = kiem ] && exit 0
exec npx next dev -p 3471
