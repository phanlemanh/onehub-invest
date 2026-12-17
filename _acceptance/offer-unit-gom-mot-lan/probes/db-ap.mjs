// db-ap.mjs — E6 (AC-5): áp 160 hai lần, chốt «cần áp 138 trước», lùi về 138, so văn bản 160 với 138.
// Chạy: bash _acceptance/offer-unit-gom-mot-lan/probes/db.sh ap. Mỗi ca chạy trong BEGIN … ROLLBACK: DB giữ nguyên sau lượt.
// Mã thoát: 0 đạt · 1 có ca đỏ · 2 không đủ điều kiện đo.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { khoiView } from "./khoi-view.mjs";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const URL_DB = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(URL_DB.replace(/\?.*$/, ""))) {
  console.error("db-ap: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
  process.exit(2);
}

const doc = (t) => readFileSync(path.join(GOC, "db/migrations", t), "utf8");
// OUG_MIG_160 trỏ bản 160 đột biến cho lượt phá-thử (chứng phép đo biết đỏ).
const SQL_160 = process.env.OUG_MIG_160 ? readFileSync(process.env.OUG_MIG_160, "utf8") : doc("160_offer_unit_gom_mot_lan.sql");
const SQL_138 = doc("138_offer_unit_can_tu_phat_bieu.sql");
const SQL_131 = doc("131_ghep_truc_can_tren_tin.sql");
const THONG_DIEP = "160: cần áp 138 trước";

const c = new pg.Client({ connectionString: URL_DB });
const bam = (s) => createHash("sha256").update(s).digest("hex").slice(0, 16);
const viewDef = async () => (await c.query(`SELECT pg_get_viewdef('public.offer_unit'::regclass) AS d`)).rows[0].d;
/** Chạy sql trong savepoint; trả thông điệp lỗi, hoặc null khi chạy được. */
async function loiCua(sql) {
  await c.query("SAVEPOINT sp");
  try {
    await c.query(sql);
    await c.query("RELEASE SAVEPOINT sp");
    return null;
  } catch (e) {
    await c.query("ROLLBACK TO SAVEPOINT sp");
    return e.message;
  }
}

const ketQua = [];
async function ca(ten, fn) {
  await c.query("BEGIN");
  try {
    const loi = await fn();
    ketQua.push([ten, loi === null, loi ?? "đạt"]);
  } catch (e) {
    ketQua.push([ten, false, `lỗi: ${e.message}`]);
  } finally {
    await c.query("ROLLBACK");
  }
}

await c.connect();
if (!(await c.query(`SELECT to_regclass('public.offer_unit') AS r`)).rows[0].r) {
  console.error("db-ap: DB chưa có view offer_unit — cần DB đã áp 131 và 138");
  process.exit(2);
}

await ca("ap-hai-lan", async () => {
  await c.query(khoiView(SQL_138));
  const d138 = await viewDef();
  await c.query(SQL_160);
  const d1 = await viewDef();
  await c.query(SQL_160);
  const d2 = await viewDef();
  if (d1 === d138) return "áp 160 không đổi view (vẫn là bản 138)";
  if (!/gom AS MATERIALIZED/.test(d1)) return "view sau 160 không có «gom AS MATERIALIZED»";
  return bam(d1) === bam(d2) ? null : `băm lần 1 ${bam(d1)} khác lần 2 ${bam(d2)}`;
});

await ca("chi-co-131", async () => {
  await c.query(khoiView(SQL_131));
  const truoc = await viewDef();
  if (/can_pb/.test(truoc)) return "đối chứng hỏng: view 131 đã có can_pb";
  const loi = await loiCua(SQL_160);
  if (loi === null) return "áp 160 trên view 131 không bị chặn";
  if (!loi.includes(THONG_DIEP)) return `lỗi không đúng thông điệp: ${loi}`;
  return (await viewDef()) === truoc ? null : "view 131 bị đổi dù 160 đã dừng";
});

await ca("thieu-view", async () => {
  await c.query("DROP VIEW public.offer_unit CASCADE");
  const loi = await loiCua(SQL_160);
  if (loi === null) return "áp 160 khi thiếu view không bị chặn";
  return loi.includes(THONG_DIEP) ? null : `lỗi không đúng thông điệp: ${loi}`;
});

await ca("lui", async () => {
  await c.query(khoiView(SQL_138));
  const d138 = await viewDef();
  await c.query(SQL_160);
  if ((await viewDef()) === d138) return "đối chứng hỏng: 160 không đổi view";
  await c.query(khoiView(SQL_138));
  return (await viewDef()) === d138 ? null : "sau khi áp lại khối 138, view khác bản 138";
});

await ca("van-ban", async () => {
  const k160 = khoiView(SQL_160);
  const k138 = khoiView(SQL_138);
  if (k160 === k138) return "đối chứng hỏng: khối view 160 trùng 138 khi chưa thay chữ";
  const thay = k160.replace("gom AS MATERIALIZED (", "gom AS (");
  if (thay === k160) return "khối view 160 không có «gom AS MATERIALIZED («";
  return thay === k138 ? null : "khối view 160 khác 138 ở chỗ khác ngoài MATERIALIZED";
});

await c.end();
for (const [ten, dat, ghi] of ketQua) console.log(`${dat ? "ĐẠT" : "ĐỎ "} ${ten}: ${ghi}`);
const doCa = ketQua.filter(([, dat]) => !dat).length;
console.log(`db-ap: ${ketQua.length - doCa}/${ketQua.length} ca đạt`);
process.exit(doCa ? 1 : 0);
