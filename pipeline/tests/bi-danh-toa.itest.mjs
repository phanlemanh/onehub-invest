// bi-danh-toa.itest.mjs — DA75 bi-danh-toa-con-thieu AC-7: bước ghi PL20 với Smart City và hệ dự án con trên DB của riêng lượt.
// Chạy: bash db/db-thu.sh oneinvest_suite_bdt --chay node --test --test-concurrency=1 pipeline/tests/bi-danh-toa.itest.mjs
// DB chép từ máy thu (dữ liệu S03 thật); các ca chạy nối tiếp trên cùng DB, DB bị xoá khi lệnh kết thúc.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { pathToFileURL } from "node:url";

import pg from "pg";

import { sqlNapLaiDayDu } from "../lib/nap-view-song.mjs";
import { TAT_CA_NGUON } from "../lib/ghep-tin-danh-muc.mjs";
import { HE_DU_AN_CON, docDauVao, tinhGan } from "../lib/ghep-tin-danh-muc-doc.mjs";
// BDT_GHI_LIB trỏ bản đột biến của bên ghi để chứng minh ca biết đỏ.
const { dongPhatBieu, ghiGan } = await import(process.env.BDT_GHI_LIB ? pathToFileURL(process.env.BDT_GHI_LIB).href : "../lib/ghep-tin-danh-muc-ghi.mjs");

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("bi-danh-toa.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");

const mig = (t) => readFileSync(new URL(`../../db/migrations/${t}`, import.meta.url), "utf8");
let c, upiCon, dau;

const luot = async (opts = {}) => {
  const vao = await docDauVao(c, opts);
  const kq = tinhGan(vao);
  return { vao, kq, r: await ghiGan(c, dongPhatBieu(kq.ketQuaBai, vao.danhBa)) };
};
const songTheoUpi = async (upis) => (await c.query(
  `SELECT id, subject_key, value, rule_id FROM field_assertions WHERE retracted_at IS NULL AND rule_id = ANY ($1::text[]) AND field = 'universal_property_id' AND value = ANY ($2::text[])`,
  [[...TAT_CA_NGUON], upis])).rows;
const song = async () => (await c.query(`SELECT id, value FROM field_assertions WHERE retracted_at IS NULL AND rule_id = ANY ($1::text[])`, [[...TAT_CA_NGUON]])).rows;

before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  // Cùng lối của ghep-tin-danh-muc-ghi.itest: nạp lại 113, 118, 117 giữ trục phát biểu sống trên bản chép.
  for (const t of ["113_thuoc_tinh_can_s16.sql", "118_v_s16_gia_cdt_loai_mo_ho.sql", "117_ghep_toa_tren_tin.sql"]) await c.query(await sqlNapLaiDayDu(c, mig(t)));
  await c.query(`UPDATE field_assertions SET retracted_at = now(), retract_reason = 'thu-da75-dau' WHERE retracted_at IS NULL AND rule_id = ANY ($1::text[])`, [[...TAT_CA_NGUON]]);
  // UPI của mọi toà thuộc dự án con khai trong hệ (Masteri Waterfront, Lumière Evergreen).
  const { rows } = await c.query(
    `WITH RECURSIVE con AS (SELECT id FROM asset_nodes WHERE node_type = 'project' AND slug = ANY ($1)
                            UNION ALL SELECT n.id FROM asset_nodes n JOIN con ON n.parent_id = con.id)
     SELECT b.upi FROM buildings b JOIN v_toa_nut_vung v USING (building_key) WHERE b.status = 'active' AND v.region_node_id IN (SELECT id FROM con)`,
    [Object.values(HE_DU_AN_CON).flat()]);
  upiCon = rows.map((r) => r.upi);
  dau = await luot();
});
after(async () => { await c?.end(); });

test("BDT-7: lần một ghi phát biểu toà của dự án con cho tin của dự án cha, và cho tin Smart City", async () => {
  assert.ok(upiCon.length >= 6, `cần toà của dự án con trên bản chép, có ${upiCon.length}`);
  const conDong = await songTheoUpi(upiCon);
  assert.ok(conDong.length > 0, "lần một phải có dòng trỏ toà của dự án con");
  // Dòng trỏ toà của con phải thuộc tin của DỰ ÁN CHA (tra id theo slug), với rule_id ghep-toa-chu-model hoặc ghep-toa-cot.
  const idCua = async (slugs) => new Map((await c.query(
    `SELECT slug, id::text AS id FROM asset_nodes WHERE node_type = 'project' AND slug = ANY ($1)`, [slugs])).rows.map((r) => [r.slug, r.id]));
  const cha = await idCua(Object.keys(HE_DU_AN_CON));
  const idCha = new Set(cha.values());
  assert.equal(idCha.size, Object.keys(HE_DU_AN_CON).length, "mọi dự án cha của hệ phải có trên bản chép");
  const duAnCuaBai = (sk) => dau.kq.ketQuaBai.get(String(sk).split(":")[1])?.du_an;
  const chaDong = conDong.filter((r) => idCha.has(duAnCuaBai(r.subject_key)));
  assert.ok(chaDong.length > 0, "lần một phải có dòng của tin dự án cha trỏ toà của dự án con");
  const luatLa = chaDong.filter((r) => !["ghep-toa-chu-model", "ghep-toa-cot"].includes(r.rule_id)).map((r) => r.rule_id);
  assert.deepEqual([...new Set(luatLa)], [], "dòng của tin dự án cha trỏ toà con phải mang rule_id ghep-toa-chu-model hoặc ghep-toa-cot");
  const idSc = cha.get("vinhomes-smart-city");
  assert.ok(dau.kq.dem.theo_khu[idSc] > 0, "phải có tin Smart City được gắn");
});

test("BDT-7: chạy lại lần hai không đổi dòng nào", async () => {
  const { r } = await luot();
  assert.deepEqual(r, { chen: 0, rut: 0 });
});

test("BDT-7: gỡ dự án con khỏi hệ thì lượt kế rút đúng các dòng trỏ toà của dự án con, dòng khác giữ", async () => {
  const truoc = await song();
  const con = new Set((await songTheoUpi(upiCon)).map((r) => r.id));
  await luot({ heDuAn: {} });
  assert.deepEqual(await songTheoUpi(upiCon), [], "dong cua du an con con song");
  const sau = new Set((await song()).map((r) => r.id));
  const mat = truoc.filter((r) => !con.has(r.id) && !sau.has(r.id));
  assert.deepEqual(mat.map((r) => r.id), [], "dòng không trỏ toà của dự án con không được rút");
  // Bật lại hệ: lượt kế ghi lại đủ dòng của dự án con.
  await luot();
  assert.equal((await songTheoUpi(upiCon)).length, con.size);
});
