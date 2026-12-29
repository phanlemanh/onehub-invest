#!/usr/bin/env node
// dem-nguoi.mjs — ba con số của lời 3: bao nhiêu người, bao nhiêu người có tên, bao nhiêu số điện thoại khác nhau sẽ lên cloud.
// Cùng tập dòng với câu đếm thẳng của E7 (đã trừ dòng AC-9 ở lại máy thu). Chỉ đọc, chỉ in số đếm. Không nạp sync-cloud.mjs.
//   DATABASE_URL=<DB thử oneinvest_*> node _acceptance/danh-ba-nguoi-len-cloud/probes/dem-nguoi.mjs
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { kiemDich, oLaiTinAnh } from "../../../pipeline/scripts/do-danh-ba-nguoi-cloud.mjs";

const pg = createRequire(fileURLToPath(new URL("../../../pipeline/package.json", import.meta.url)))("pg");
const url = process.env.DATABASE_URL ?? "";
const tuChoi = kiemDich(url, { kho: true });
if (tuChoi) { console.error(`dem-nguoi: ${tuChoi}`); process.exit(2); }
const c = new pg.Client({ connectionString: url });
await c.connect();
try {
  await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  const giu = await oLaiTinAnh(async (s) => (await c.query(s)).rows);
  const { rows: [r] } = await c.query(
    `WITH nguoi AS (SELECT party_key, status FROM parties WHERE party_key <> ALL($1)),
       bd AS (SELECT object_key, kind, value, retired_at FROM registry_aliases WHERE object_key LIKE 'pty\\_%' AND kind IN ('ten', 'sdt') AND id::text <> ALL($2)),
       lh AS (SELECT value, retracted_at FROM party_contacts WHERE kind = 'sdt' AND id::text <> ALL($3)),
       so AS (SELECT value, retired_at IS NULL AS con FROM bd WHERE kind = 'sdt' UNION ALL SELECT value, retracted_at IS NULL FROM lh)
     SELECT (SELECT count(*) FROM nguoi WHERE status = 'active')::int AS dang_dung, (SELECT count(*) FROM nguoi)::int AS moi_trang_thai,
       (SELECT count(DISTINCT n.party_key) FROM nguoi n JOIN bd ON bd.object_key = n.party_key AND bd.kind = 'ten' WHERE n.status = 'active')::int AS co_ten,
       (SELECT count(DISTINCT value) FROM so)::int AS so_khac_nhau, (SELECT count(DISTINCT value) FROM so WHERE con)::int AS so_con_dung,
       (SELECT count(*) FROM parties WHERE status = 'active')::int AS man_ops`,
    [giu.parties, giu.party_aliases, giu.party_contacts],
  );
  console.log(`dem-nguoi: người đang dùng ${r.dang_dung} (mọi trạng thái ${r.moi_trang_thai}) · trong đó có tên ${r.co_ten} · số điện thoại khác nhau ${r.so_khac_nhau} (còn dùng ${r.so_con_dung})`);
  console.log(`dem-nguoi: người đang dùng trên DB này, để so với màn Ops ${r.man_ops}`);
} finally {
  await c.query("ROLLBACK").catch(() => {});
  await c.end();
}
