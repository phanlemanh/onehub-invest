// dung-cloud-e8.mjs — DN4 danh-ba-len-cloud E8 (AC-7): dựng lược đồ «cloud» dn4c trong DB của riêng lượt (chép máy thu) để app chế độ
// cloud đọc. Khuôn E7 (app/tests/danh-ba-cloud.itest.tsx): bảng danh bạ dựng bằng CHÍNH tệp DDL cloud của DN4 và VT1 (REVOKE bỏ — DB
// local không có vai Supabase), nạp ĐÚNG payload lượt khô syncOnce (đọc, lọc L4, che, soát; exec chặn mọi lời gọi cloud). Ba bảng cloud
// có từ trước DN4 (asset_nodes, areas, sale_offers) dựng theo khuôn bảng máy thu và cũng nạp payload đã che — để trang không đọc giá trị
// chưa che của máy thu. App nối với search_path=dn4c,public: bảng danh bạ đọc ở dn4c, phần còn lại (users, phiên đăng nhập) ở public.
// Chạy: DATABASE_URL=<DB lượt oneinvest_suite_*> node _acceptance/danh-ba-len-cloud/probes/dung-cloud-e8.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const pg = createRequire(path.join(goc, "pipeline/package.json"))("pg");
const { syncOnce, execKho, localTypes, RENAME, DANH_BA_DN4, BANG_CHIEU_DN4, CATCHUP_DN4 } = await import(path.join(goc, "pipeline/sync-cloud.mjs"));
const { docSourceNameEntries } = await import(path.join(goc, "pipeline/lib/source-name-entries.mjs"));

export const SCH = "dn4c";
const doc = (rel) => readFileSync(path.join(goc, rel), "utf8");
const FILL = [...DANH_BA_DN4, ...BANG_CHIEU_DN4, "offer_registry_link", "registry_buildings", "asset_nodes", "areas", "sale_offers"];
const KHUON_MAY_THU = ["asset_nodes", "areas", "sale_offers"];

const c = new pg.Client({ connectionString: process.env.DATABASE_URL, types: localTypes });
await c.connect();
try {
  const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
  if (!/^oneinvest_suite_/.test(db)) throw new Error(`chỉ chạy trên DB của riêng lượt oneinvest_suite_*, không trên ${db}`);
  await c.query(doc("db/migrations/148_gan_tin_len_cloud.sql"));
  await c.query(doc("db/migrations/167_v_toa_l4.sql"));
  const entries = await docSourceNameEntries(c);
  const r = await syncOnce({ local: c, exec: execKho, log: () => {}, kho: true, fill: FILL, sourceEntries: entries,
    kieu: "tron", so: { trangThai: "rong", bang: new Map() } });

  await c.query(`DROP SCHEMA IF EXISTS ${SCH} CASCADE; CREATE SCHEMA ${SCH}`);
  for (const tep of [CATCHUP_DN4, "docs/ops/cloud-schema-catchup-2026-12-01-gan-tin.sql"]) {
    await c.query(`SET search_path = ${SCH}; ${doc(tep).replace(/^REVOKE[\s\S]*?;\s*$/gm, "")}; RESET search_path`);
  }
  for (const t of KHUON_MAY_THU) await c.query(`CREATE TABLE ${SCH}.${t} (LIKE public.${t})`);
  for (const t of FILL.map(RENAME)) {
    const rows = (r.data.get(t) ?? []).map((j) => (typeof j === "string" ? JSON.parse(j) : j));
    const { rows: cot } = await c.query(`SELECT column_name AS c FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2`, [SCH, t]);
    if (!cot.length) throw new Error(`lược đồ cloud thiếu bảng ${t}`);
    const co = new Set(cot.map((x) => x.c));
    const lech = [...new Set(rows.flatMap((x) => Object.keys(x)))].filter((k) => !co.has(k));
    if (lech.length) throw new Error(`cột payload không có trên bảng cloud: ${t}.${lech.join(`, ${t}.`)}`);
    for (let i = 0; i < rows.length; i += 5000) {
      await c.query(`INSERT INTO ${SCH}.${t} SELECT * FROM jsonb_populate_recordset(NULL::${SCH}.${t}, $1::jsonb)`, [JSON.stringify(rows.slice(i, i + 5000))]);
    }
    console.log(`dung-cloud-e8: ${t} ${rows.length} dòng`);
  }
  await c.query(`CREATE INDEX ON ${SCH}.sale_offers (offer_id); CREATE INDEX ON ${SCH}.offer_registry_link (project_node_id);
    CREATE INDEX ON ${SCH}.asset_nodes (id); ANALYZE`);
  console.log(`dung-cloud-e8: xong lược đồ ${SCH} trên ${db}`);
} finally {
  await c.end();
}
