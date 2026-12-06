// db-view.mjs — E1 (AC-1 phần a): trên DB trống, tám ô tin giả; view offer_unit của 138 và của 160 ra cùng kết quả.
// Chạy: bash _acceptance/offer-unit-gom-mot-lan/probes/db.sh view. Cả lượt nằm trong BEGIN … ROLLBACK.
// Kèm chiều đỏ ngay trong lượt: bản 160 bỏ rule ghep-can-ma phải lệch đúng ô can-ma-phat-bieu.
// Mã thoát: 0 đạt · 1 đỏ · 2 không đủ điều kiện đo.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { KY_VONG, TAM_O, napFixture } from "../../../pipeline/tests/offer-unit-gom-fixture.mjs";
import { khoiView } from "./khoi-view.mjs";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const URL_DB = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(URL_DB.replace(/\?.*$/, ""))) {
  console.error("db-view: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
  process.exit(2);
}
const doc = (t) => readFileSync(path.join(GOC, "db/migrations", t), "utf8");
const V138 = khoiView(doc("138_offer_unit_can_tu_phat_bieu.sql"));
const SQL_160 = doc("160_offer_unit_gom_mot_lan.sql");
const BO_RULE = "'ghep-can-truc', 'ghep-can-ma', 'ghep-can-truc-tang'";
if (!SQL_160.includes(BO_RULE)) {
  console.error("db-view: không thấy danh sách rule trong 160 để dựng bản đột biến");
  process.exit(2);
}
const SQL_160_HONG = SQL_160.replace(BO_RULE, "'ghep-can-truc', 'ghep-can-truc-tang'");

const c = new pg.Client({ connectionString: URL_DB });
await c.connect();
const dem = async (sql) => Number((await c.query(sql)).rows[0].n);
const loi = [];
const kiem = (dk, thongDiep) => { console.log(`${dk ? "ĐẠT" : "ĐỎ "} ${thongDiep}`); if (!dk) loi.push(thongDiep); };

await c.query("BEGIN");
try {
  if (await dem(`SELECT count(*) AS n FROM offer_unit`)) {
    console.error("db-view: offer_unit đã có dòng — phép đo này cần DB trống");
    process.exit(2);
  }
  const { o, can } = await napFixture(c);
  const ten = Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));
  kiem(TAM_O.length === 8 && Object.keys(o).length === 8, `fixture đủ 8 ô (khai ${TAM_O.length}, nạp ${Object.keys(o).length})`);

  const chup = async (bang, sql) => {
    await c.query(sql);
    await c.query(`CREATE TEMP TABLE ${bang} ON COMMIT DROP AS SELECT * FROM offer_unit`);
    console.log(`  ${bang}: ${await dem(`SELECT count(*) AS n FROM ${bang}`)} dòng · viewdef gom ${
      /gom AS MATERIALIZED/.test((await c.query(`SELECT pg_get_viewdef('offer_unit') AS d`)).rows[0].d) ? "MATERIALIZED" : "thường"}`);
  };
  await chup("ou138", V138);
  await chup("ou160", SQL_160);

  // Mỗi ô ra đúng kết quả viết trước (đo trên bản 138: bảng phủ ca chứng fixture thật sự phủ ô).
  for (const [o_, [st, muc, coCan]] of Object.entries(KY_VONG)) {
    const r = (await c.query(`SELECT status, muc, unit_key FROM ou138 WHERE offer_id = $1`, [o[o_]])).rows;
    const dung = r.length === 1 && r[0].status === st && r[0].muc === muc && (r[0].unit_key !== null) === coCan
      && (!can[o_] || r[0].unit_key === can[o_]);
    kiem(dung, `ô ${o_}: mong ${st}/${muc}${coCan ? "/căn" : ""}, ra ${r.length ? `${r[0].status}/${r[0].muc}/${r[0].unit_key ?? "-"}` : "không dòng"}`);
  }

  const lech = async (a, b) => (await c.query(`SELECT * FROM ${a} EXCEPT ALL SELECT * FROM ${b}`)).rows;
  kiem((await lech("ou138", "ou160")).length === 0, "138 EXCEPT ALL 160 = 0 dòng");
  kiem((await lech("ou160", "ou138")).length === 0, "160 EXCEPT ALL 138 = 0 dòng");

  // Đối chứng: bỏ một dòng khỏi bản 138 thì chiều ngược ra đúng 1.
  await c.query(`CREATE TEMP TABLE ou138_bot ON COMMIT DROP AS SELECT * FROM ou138`);
  await c.query(`DELETE FROM ou138_bot WHERE offer_id = $1`, [o["can-tra-tang"]]);
  kiem((await lech("ou160", "ou138_bot")).length === 1, "đối chứng: bỏ một dòng khỏi 138 → 160 EXCEPT ALL 138 = 1 dòng");

  // Chiều đỏ: bản 160 bỏ rule ghep-can-ma phải lệch, và thông điệp nêu đúng ô.
  await chup("ou160_hong", SQL_160_HONG);
  const oLech = [...new Set([...(await lech("ou138", "ou160_hong")), ...(await lech("ou160_hong", "ou138"))]
    .map((r) => ten[r.offer_id] ?? r.offer_id))];
  console.log(`  chiều đỏ: bản 160 bỏ ghep-can-ma lệch ở ô ${oLech.join(", ") || "(không ô nào)"}`);
  kiem(oLech.length === 1 && oLech[0] === "can-ma-phat-bieu", "chiều đỏ: bản 160 hỏng lệch đúng ô can-ma-phat-bieu");
} finally {
  await c.query("ROLLBACK");
  await c.end();
}
console.log(`db-view: ${loi.length ? `ĐỎ — ${loi.length} điều kiện` : "đạt"}`);
process.exit(loi.length ? 1 : 0);
