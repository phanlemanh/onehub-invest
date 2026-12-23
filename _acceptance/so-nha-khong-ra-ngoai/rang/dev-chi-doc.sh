#!/usr/bin/env bash
# PB43 E9 — bản chạy để chụp màn: dev server của worktree ở cổng 3471, đọc DB máy thu bằng phiên CHỈ ĐỌC (GS phán 23/12).
#   dev-chi-doc.sh kiem   in trạng thái phiên qua đúng pool của app (app/src/lib/db.ts); không phải «on» thì thoát 5
#                         khi server đã mở ở 3471 thì đọc thêm pg_stat_activity: phải có phiên mang tên của server này, không phiên nào đang ghi (không thì thoát 6)
#   dev-chi-doc.sh        kiểm như trên rồi mở dev server
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../../app"
export DATABASE_URL='postgres://oneinvest:oneinvest@localhost:5433/oneinvest?options=-c%20default_transaction_read_only%3Don&application_name=pb43-chi-doc-3471'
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
if [ "${1:-}" = kiem ]; then
  # Có server ở cổng 3471 thì kiểm luôn chính nó: phiên thử ở trên chỉ nói về chuỗi kết nối, không nói server đang dùng chuỗi nào.
  if ! curl -s -o /dev/null http://localhost:3471/; then echo "MAY CHU chưa mở ở cổng 3471"; exit 0; fi
  node --import tsx --input-type=module -e '
    const { pool } = await import("./src/lib/db.ts");
    const { rows } = await pool.query("SELECT pid, state, backend_xid IS NOT NULL AS dang_ghi FROM pg_stat_activity WHERE application_name = $1 AND pid <> pg_backend_pid()", ["pb43-chi-doc-3471"]);
    await pool.end();
    for (const r of rows) console.log(`MAY CHU pid ${r.pid} ${r.state} đang ghi: ${r.dang_ghi}`);
    if (!rows.length || rows.some((r) => r.dang_ghi)) { console.error("PB43 server ở 3471 không dùng phiên chỉ đọc này"); process.exit(6); }
    console.log("MAY CHU CHI DOC PASS");
  '
  exit 0
fi
exec npx next dev -p 3471
