// huong-view-noi-that.itest.mjs — hồ sơ huong-view-noi-that (CG12) E1 · AC-1, E10c · AC-10 (và E4 · AC-4 ở khối cuối):
// migration 156 trên DB của riêng lượt (bash db/db-thu.sh oneinvest_suite_hvn --chay …). Mỗi ca trong BEGIN … ROLLBACK.
// «Về đúng schema» đo bằng dấu lược đồ db/dau-luoc-do.sql (cột, constraint, trigger, view, hàm — phủ hơn pg_dump --schema-only
// về thân hàm; pg_dump không thấy được giao dịch chưa COMMIT nên không dùng được trong ROLLBACK).
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";

import pg from "pg";

import { checkDb, readMappings } from "../lib/vocab-core.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) {
  throw new Error("huong-view-noi-that.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*, không chạy trên oneinvest");
}
const GOC = join(import.meta.dirname, "..", "..");
const MIG = readFileSync(join(GOC, "db/migrations/156_huong_view_noi_that.sql"), "utf8");
const LUI = readFileSync(join(GOC, "_acceptance/huong-view-noi-that/ap-may-thu/156-lui.sql"), "utf8");
const DAU = readFileSync(join(GOC, "db/dau-luoc-do.sql"), "utf8").replace(/^--.*$/gm, "");
const TRUC = ["assertion_field", "furnished", "direction_faces", "view", "legal_status"];

let c;
before(async () => { c = new pg.Client({ connectionString: DB_URL }); await c.connect(); });
after(async () => { await c?.end(); });
const trongGiaoDich = async (fn) => { await c.query("BEGIN"); try { await fn(); } finally { await c.query("ROLLBACK"); } };
const dau = async () => (await c.query(DAU)).rows[0].md5;
const cotView = async () => (await c.query(
  `SELECT attname FROM pg_attribute WHERE attrelid = 'sale_offers'::regclass AND attnum > 0 AND NOT attisdropped ORDER BY attnum`))
  .rows.map((r) => r.attname);
const chenPhatBieu = (field, value, sk = "S06:hvn-ac1") => c.query(
  `INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, rule_id, observed_at)
   VALUES ($1, $2, $3, 'observed', 'e1_rule', 'hvn-test', now())`, [sk, field, value]);

test("HVN-AC-1 áp 156 hai lần: ba trường mở, bốn cột, sale_offers mang bốn cột cuối, băm định nghĩa bằng nhau", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    const truoc = await dau();
    await c.query(MIG);
    const lan1 = await dau();
    assert.notEqual(lan1, truoc, "HVN-AC-1: dấu lược đồ không đổi sau khi áp 156 — thước không thấy migration");
    await c.query(MIG);
    assert.equal(await dau(), lan1, "HVN-AC-1: áp 156 lần hai làm đổi định nghĩa");
    assert.deepEqual((await cotView()).slice(-4), ["direction_faces", "furnished", "legal_status", "view"],
      "HVN-AC-1: sale_offers không mang bốn cột ở cuối");
    const { rows: [chk] } = await c.query(`SELECT pg_get_constraintdef(oid) d FROM pg_constraint WHERE conname = 'field_assertions_field_chk'`);
    for (const f of ["furnished", "view", "legal_status"]) assert.match(chk.d, new RegExp(`'${f}'`), `HVN-AC-1: CHECK thiếu trường ${f}`);
    const { rows: cot } = await c.query(`SELECT column_name, is_nullable FROM information_schema.columns
      WHERE table_name = 'sale_offer_records' AND column_name IN ('direction_faces', 'furnished', 'legal_status', 'view') ORDER BY 1`);
    assert.deepEqual(cot.map((r) => `${r.column_name}:${r.is_nullable}`),
      ["direction_faces:YES", "furnished:YES", "legal_status:YES", "view:YES"], "HVN-AC-1: bốn cột NULL được");
  });
});

test("HVN-AC-1 trigger miền từ chối furnished=full, view=lake,sea, view=river,lake, legal_status lạ — thông điệp nêu trường và giá trị", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    for (const [field, value] of [["furnished", "full"], ["view", "lake,sea"], ["view", "river,lake"], ["view", "lake,lake"], ["legal_status", "so_do"]]) {
      await c.query("SAVEPOINT s");
      await assert.rejects(chenPhatBieu(field, value), (e) => {
        assert.match(e.message, new RegExp(field), `HVN-AC-1: thông điệp không nêu trường ${field}`);
        assert.ok(e.message.includes(value), `HVN-AC-1: thông điệp không nêu giá trị «${value}»`);
        return true;
      }, `HVN-AC-1: trigger miền nhận ${field}=${value}`);
      await c.query("ROLLBACK TO SAVEPOINT s");
    }
  });
});

test("HVN-AC-1 nhận view=lake,river", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    await chenPhatBieu("view", "lake,river");
    await chenPhatBieu("furnished", "partially");
    await chenPhatBieu("legal_status", "so_rieng");
    // Đối chứng dương của chiếu cột: giá trị thắng vào cột, mục chỉ có gợi ý suy luận thì không.
    const fp = { view: { v: "lake,river" }, furnished: { goi_y: [{ v: "furnished" }] }, legal_status: { v: "hdmb" }, direction_faces: { v: "lạ" } };
    await c.query(`INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, source, post_ids, first_seen, last_seen, field_provenance)
      VALUES ('hvn-ac1-1', 'sale', 'apartment', 2e9, 60, 'S06', ARRAY[]::text[], now(), now(), $1)`, [fp]);
    const { rows: [o] } = await c.query(`SELECT "view", furnished, legal_status, direction_faces FROM sale_offers WHERE offer_id = 'hvn-ac1-1'`);
    assert.deepEqual(o.view, ["lake", "river"], "HVN-AC-1: cột view không chiếu từ giá trị thắng");
    assert.equal(o.furnished, null, "HVN-AC-1: mục chỉ có goi_y không được vào cột furnished");
    assert.equal(o.legal_status, "hdmb", "HVN-AC-1: cột legal_status không chiếu");
    assert.equal(o.direction_faces, null, "HVN-AC-1: giá trị ngoài miền phải thành NULL, không làm hỏng ghi");
  });
});

test("HVN-AC-1 tệp lùi về đúng schema trước 156", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    const truoc = await dau();
    const viewTruoc = await cotView();
    await c.query(MIG);
    assert.notEqual(await dau(), truoc, "HVN-AC-1: thước lùi mù — 156 không đổi dấu");
    await c.query(LUI);
    assert.deepEqual(await cotView(), viewTruoc, "HVN-AC-1: cột sale_offers sau lùi khác trước 156");
    assert.equal(await dau(), truoc, "HVN-AC-1: dấu lược đồ sau lùi khác trước 156");
    await c.query(MIG);
    assert.deepEqual((await cotView()).slice(-4), ["direction_faces", "furnished", "legal_status", "view"], "HVN-AC-1: áp lại 156 sau lùi hỏng");
  });
});

test("HVN-AC-10 vocab --check-db khớp CHECK và trigger miền của 156 trên DB của lượt", { timeout: 300_000 }, async () => {
  const reg = readMappings(GOC);
  const cuaVong = (ds) => ds.filter((x) => TRUC.includes(x.axis)).map((x) => x.msg);
  await trongGiaoDich(async () => {
    const truoc = cuaVong(await checkDb(c, reg));
    assert.ok(truoc.length > 0, "HVN-AC-10: thước mù — trước 156 sổ đã khai cột mà DB chưa có, check-db phải lệch");
    await c.query(MIG);
    assert.deepEqual(cuaVong(await checkDb(c, reg)), [], "HVN-AC-10: check-db còn lệch ở trục của vòng sau khi áp 156");
  });
});
