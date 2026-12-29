// dien-tich-suy-ra.itest.mjs — GC2 dien-tich-suy-ra-toa-truc (E1, E2, E4, E5, E6 phần thuần, E7, E8).
// Chạy trong cụm PostGIS dùng một lần, DB trống từ migration (có 154):
//   bash db/db-thu.sh oneinvest_suite_gc2 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra.itest.mjs
// Dữ liệu cấy: nút dự án/phân khu, toà, trục, căn của danh bạ; tin qua bảng bản ghi sale_offer_records; phát biểu ghép toà, trục
// bằng chính bộ ghi của PL20/PL36 (ghiGan). Phát biểu dải đích KHÔNG viết tay — chỉ do ghiDai sinh.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import pg from "pg";

import { buocDienTichSuyRa, doiChieuDanhMuc, dungDai, ghiDai, kiemPhat, LY_DO, phanNguong, TAT_CA_RULE, thuNguoc } from "../lib/dien-tich-suy-ra.mjs";
import { ghiGan as ghiGanToa } from "../lib/ghep-tin-danh-muc-ghi.mjs";
import { ghiGan as ghiGanCan } from "../lib/ghep-tin-truc-can-ghi.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
const TRONG_CUM = !!process.env.DB_THU_CONTAINER && /\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL);
const t = (ten, fn) => test(ten, { skip: !TRONG_CUM && "chỉ chạy dưới db/db-thu.sh oneinvest_suite_gc2 --chay-trong" }, fn);

let c;
const CROCK = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
let dem = 0;
/** Khoá danh bạ đúng khuôn: tiền tố + 26 ký tự Crockford, xác định theo số đếm. */
const khoa = (tien) => `${tien}_${String(++dem).padStart(26, "0").split("").map((d) => CROCK[Number(d)]).join("")}`;
const N = {};
const toaRows = new Map(); // post → dòng ghép toà
const canRows = new Map(); // post → dòng ghép trục
let soTin = 0;

async function nut(loai, ten, cha = null) {
  const { rows: [r] } = await c.query(`INSERT INTO asset_nodes (node_type, name, slug, parent_id) VALUES ($1, $2, $3, $4) RETURNING id`,
    [loai, ten, `${ten}-${dem++}`, cha]);
  return r.id;
}
async function toa(vung) {
  const k = khoa("bld");
  await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`,
    [k, vung, `urn:vnre:upi:1:VN:VN-HN:${k}`]);
  return k;
}
async function truc(toaKey) {
  const k = khoa("stk");
  await c.query(`INSERT INTO stacks (stack_key, building_key, catalog_tier) VALUES ($1, $2, 'xac_minh')`, [k, toaKey]);
  return k;
}
/** Một tin S03: trả { offer_id, post }. */
async function tin({ pn = 2, a = null, kind = "sale", loai = "apartment", source = "S03" } = {}) {
  const i = ++soTin;
  const offer_id = `gc2-${i}`;
  const post = `gc2p${i}`;
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, source, property_type, bedrooms, area_m2, post_ids)
                 VALUES ($1, $2, now(), now(), $3, $4, $5, $6, ARRAY[$7])`, [offer_id, kind, source, loai, pn, a, post]);
  return { offer_id, post };
}
const dongToa = (post, toaKey) => ({ subject_key: `S03:${post}`, field: "universal_property_id", value: `urn:vnre:upi:1:VN:VN-HN:${toaKey}`,
  evidence_tier: "inferred", method: "e1_rule", method_version: "ghep-toa@1", rule_id: "ghep-toa-cot", evidence: {} });
const dongTruc = (post, stack) => ({ subject_key: `S03:${post}`, field: "universal_property_sub_id", value: `${stack}:*`,
  evidence_tier: "inferred", method: "e1_rule", method_version: "ghep-can@1", rule_id: "ghep-can-truc", evidence: {} });
async function ganToa(x, toaKey) { toaRows.set(x.post, dongToa(x.post, toaKey)); await ghiGanToa(c, [...toaRows.values()]); }
async function ganTruc(x, toaKey, stack) {
  toaRows.set(x.post, dongToa(x.post, toaKey));
  canRows.set(x.post, dongTruc(x.post, stack));
  await ghiGanToa(c, [...toaRows.values()]);
  await ghiGanCan(c, [...canRows.values()]);
}
async function boGan(x) {
  toaRows.delete(x.post); canRows.delete(x.post);
  await ghiGanCan(c, [...canRows.values()]);
  await ghiGanToa(c, [...toaRows.values()]);
}
const song = async (x) => (await c.query(
  `SELECT value, value_low, rule_id, evidence FROM field_assertions WHERE retracted_at IS NULL AND subject_key = $1 AND rule_id = ANY ($2::text[])`,
  [`S03:${x.post}`, [...TAT_CA_RULE]])).rows;

before(async () => {
  if (!TRONG_CUM) return;
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  N.P = await nut("project", "du-an-gc2");
  N.Z = await nut("subzone", "phan-khu-gc2", N.P);
  N.T1 = await toa(N.Z);
  N.T2 = await toa(N.Z);
  N.T3 = await toa(N.P);
  N.S1 = await truc(N.T1);
  N.S2 = await truc(N.T1);
  // Toà T1, 2 PN: 7 tin có số → dải [51,2; 64,0].
  for (const a of [50, 52, 55, 56, 58, 60, 70]) await ganToa(await tin({ pn: 2, a, kind: a % 2 ? "rent_lt" : "sale" }), N.T1);
  // Trục S1, 3 PN: 5 tin có số.
  for (const a of [80, 81, 82, 83, 84]) await ganTruc(await tin({ pn: 3, a }), N.T1, N.S1);
  // Trục S2, 1 PN: 4 tin có số (thiếu) + 1 tin chỉ gắn toà T1 → toà T1 1 PN đủ 5.
  for (const a of [40, 41, 42, 43]) await ganTruc(await tin({ pn: 1, a }), N.T1, N.S2);
  await ganToa(await tin({ pn: 1, a: 45 }), N.T1);
  // Phân khu Z, 4 PN: T2 có 4, T1 có 2 → toà T2 thiếu, phân khu đủ 6.
  for (const a of [100, 102, 104, 106]) await ganToa(await tin({ pn: 4, a }), N.T2);
  for (const a of [110, 112]) await ganToa(await tin({ pn: 4, a }), N.T1);
  // Toà T3 (thẳng dưới dự án), 5 PN: 4 tin có số.
  for (const a of [150, 151, 152, 153]) await ganToa(await tin({ pn: 5, a }), N.T3);
  // Đích.
  N.X1 = await tin({ pn: 2 }); await ganToa(N.X1, N.T1);
  N.X2 = await tin({ pn: 3 }); await ganTruc(N.X2, N.T1, N.S1);
  N.X3 = await tin({ pn: 1 }); await ganTruc(N.X3, N.T1, N.S2);
  N.X4 = await tin({ pn: 4 }); await ganToa(N.X4, N.T2);
});
after(async () => { await c?.end(); });

test("GC2-AC-0 chạy trong cụm dùng một lần", () => {
  assert.ok(TRONG_CUM, "chạy bằng bash db/db-thu.sh oneinvest_suite_gc2 --chay-trong …");
});

t("GC2-AC-1/muc-va-dai: toà 7 mẫu, trục 5 mẫu, trục 4 lên toà, toà 4 lên phân khu; chiều đỏ mẫu chỉ đúng mức", async () => {
  const r = await ghiDai(c, { write: true, runId: "gc2-e1" });
  assert.ok(r.chen >= 4, `chèn ${r.chen}`);
  const x1 = await song(N.X1);
  assert.equal(x1.length, 1);
  assert.deepEqual([x1[0].rule_id, x1[0].value_low, x1[0].value], ["dtsr-toa", "51.2", "64.0"]);
  assert.equal(x1[0].evidence.living_area_source, "Estimated");
  assert.equal(x1[0].evidence.n, 7);
  assert.equal(x1[0].evidence.muc, "toa");
  assert.deepEqual((await song(N.X2)).map((x) => [x.rule_id, x.value_low, x.value]), [["dtsr-truc", "80.4", "83.6"]]);
  const x3 = await song(N.X3);
  assert.deepEqual(x3.map((x) => [x.rule_id, x.evidence.n]), [["dtsr-toa", 5]], "trục 4 mẫu lên toà (mẫu toà gồm tin gắn trục)");
  const x4 = await song(N.X4);
  assert.deepEqual(x4.map((x) => [x.rule_id, x.evidence.n]), [["dtsr-phan-khu", 6]], "toà 4 mẫu lên phân khu");
  // Chiều đỏ: mẫu phân khu chỉ lấy tin gắn đúng mức (bỏ nối toà → phân khu) thì X4 không có dải.
  const sql = readFileSync(new URL("../sql/430_dien_tich_suy_ra.sql", import.meta.url), "utf8");
  const dot = sql.replace("coalesce(b.subzone_node_id, pk.region_node_id)::text AS phan_khu", "b.subzone_node_id::text AS phan_khu");
  assert.notEqual(dot, sql, "đột biến không áp được");
  const ids = (await c.query(dot, [5, []])).rows.map((x) => x.offer_id);   // $2 = ô bị chặn (vòng 3): rỗng
  assert.ok(!ids.includes(N.X4.offer_id), "đối chứng: mẫu chỉ đúng mức mà X4 vẫn có dải");
  assert.ok((await dungDai(c)).some((x) => x.offer_id === N.X4.offer_id));
});

t("GC2-AC-2/loai-tru: năm lớp không có dải, mỗi lớp bỏ lý do thì có; mẫu không lấy danh mục hay nguồn khác", async () => {
  const ca = [];
  const coSo = await tin({ pn: 2, a: 57 }); await ganToa(coSo, N.T1);
  ca.push(["có m²", coSo, () => c.query("UPDATE sale_offer_records SET area_m2 = NULL WHERE offer_id = $1", [coSo.offer_id])]);
  const nha = await tin({ pn: 2, loai: "house" }); await ganToa(nha, N.T1);
  ca.push(["không phải căn hộ", nha, () => c.query("UPDATE sale_offer_records SET property_type = 'apartment' WHERE offer_id = $1", [nha.offer_id])]);
  const khongGan = await tin({ pn: 2 });
  ca.push(["không gắn", khongGan, () => ganToa(khongGan, N.T1)]);
  const thieuPn = await tin({ pn: null }); await ganToa(thieuPn, N.T1);
  ca.push(["thiếu PN", thieuPn, () => c.query("UPDATE sale_offer_records SET bedrooms = 2 WHERE offer_id = $1", [thieuPn.offer_id])]);
  const it = await tin({ pn: 5 }); await ganToa(it, N.T3);
  ca.push(["nhóm 4 mẫu", it, async () => ganToa(await tin({ pn: 5, a: 154 }), N.T3)]);
  await ghiDai(c, { write: true });
  for (const [ten, x] of ca) assert.deepEqual(await song(x), [], `lớp «${ten}» vẫn có dải`);
  // Mẫu không đổi khi cấy danh mục (căn danh bạ của toà T1 có phát biểu Unit 2 PN) và tin S06 có m² 2 PN: đo n trước, cấy, dựng
  // lại, so. (Tin «có m²» của ca trên là mẫu S03 thật của toà T1 nên n đã gồm nó.)
  const n0 = (await song(N.X1))[0].evidence.n;
  const kDm = khoa("unt");
  await c.query(`INSERT INTO units (unit_key, building_key, sub_id, catalog_tier) VALUES ($1, $2, $1, 'xac_minh')`, [kDm, N.T1]);
  for (const [f, v] of [["living_area", "82"], ["bedrooms", "2"]]) {   // căn này cũng vào thẻ của AC-7 (4 căn, trung vị 82)
    await c.query(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, observed_at)
                   VALUES ('Unit', $1, $2, $3, 'fact', 'source_field', now())`, [kDm, f, v]);
  }
  // Tin S06 có m² 2 PN, mang dòng ghép toà T1 như tin S03 — chỉ nguồn khác.
  const s06 = await tin({ pn: 2, a: 99, source: "S06" });
  await ganToa(s06, N.T1);
  await ghiDai(c, { write: true });
  assert.equal((await song(N.X1))[0].evidence.n, n0, "mẫu toà T1 2 PN đổi khi cấy danh mục / tin S06");
  // Đối chứng dương (vòng 2, review S4): cùng tin đổi sang S03 thì vào mẫu (n0 + 1) — phép kiểm trên đỏ được khi lọc nguồn hỏng.
  await c.query("UPDATE sale_offer_records SET source = 'S03' WHERE offer_id = $1", [s06.offer_id]);
  await ghiDai(c, { write: true });
  assert.equal((await song(N.X1))[0].evidence.n, n0 + 1, "đối chứng: tin cùng dòng ghép mà nguồn S03 không vào mẫu — ca S06 không phân biệt");
  await c.query("UPDATE sale_offer_records SET source = 'S06' WHERE offer_id = $1", [s06.offer_id]);
  await ghiDai(c, { write: true });
  assert.equal((await song(N.X1))[0].evidence.n, n0, "trả về S06 mà mẫu không về n0");
  for (const [, , bo] of ca) await bo();
  await ghiDai(c, { write: true });
  for (const [ten, x] of ca) assert.equal((await song(x)).length, 1, `đối chứng dương «${ten}»: bỏ lý do loại mà không có dải`);
});

t("GC2-AC-4/vong-doi: lượt lặp 0/0; dải đổi, tin có số, rời gắn, tin nghỉ → rút có lý do; ≤ 1 sống mỗi post; chiều đỏ bỏ rút", async () => {
  await ghiDai(c, { write: true });
  const lap = await ghiDai(c, { write: true });
  assert.deepEqual([lap.chen, lap.rut], [0, 0]);
  const lyDo = async (x) => (await c.query(
    `SELECT retract_reason FROM field_assertions WHERE subject_key = $1 AND rule_id = ANY ($2::text[]) AND retracted_at IS NOT NULL ORDER BY retracted_at DESC LIMIT 1`,
    [`S03:${x.post}`, [...TAT_CA_RULE]])).rows[0]?.retract_reason;
  // Chiều đỏ trước (để không đổi các ca sau): bỏ bước rút → hai dòng sống cho cùng post khi dải đổi.
  const mau = await tin({ pn: 2, a: 95 }); await ganToa(mau, N.T1);
  await ghiDai(c, { write: true, boRut: true });
  assert.equal((await song(N.X1)).length, 2, "đối chứng: bỏ rút mà không thấy hai dòng sống");
  await ghiDai(c, { write: true });
  assert.equal((await song(N.X1)).length, 1);
  assert.equal(await lyDo(N.X1), LY_DO.daiDoi);
  await c.query("UPDATE sale_offer_records SET area_m2 = 61 WHERE offer_id = $1", [N.X1.offer_id]);
  await boGan(N.X2);
  await c.query("UPDATE sale_offer_records SET retired_at = now(), retired_reason = 'het_trong_luot' WHERE offer_id = $1", [N.X3.offer_id]);
  const r = await ghiDai(c, { write: true });
  assert.ok(r.rut >= 3);
  assert.equal(await lyDo(N.X1), LY_DO.tinCoSo);
  assert.equal(await lyDo(N.X2), LY_DO.hetNhom);
  assert.equal(await lyDo(N.X3), LY_DO.hetNhom);
  const { rows } = await c.query(`SELECT subject_key FROM field_assertions WHERE retracted_at IS NULL AND rule_id = ANY ($1::text[])
                                   GROUP BY 1 HAVING count(*) > 1`, [[...TAT_CA_RULE]]);
  assert.deepEqual(rows, [], "post có hơn một dòng dtsr sống");
});

t("GC2-AC-5/trigger: value_low chỉ cho living_area inferred e1_rule, số dương, ≤ value theo số; áp lại 154 không lỗi; lùi bỏ cột", async () => {
  const chen = (o) => c.query(`INSERT INTO field_assertions (subject_key, field, value, value_low, evidence_tier, method, rule_id, observed_at)
    VALUES ($1, $2, $3, $4, $5, $6, 'dtsr-thu', now())`, [`S03:gc2-trig-${++dem}`, o.field ?? "living_area", o.value ?? "60",
    o.low, o.tier ?? "inferred", o.method ?? "e1_rule"]);
  const sai = [
    [{ field: "bedrooms", value: "2", low: "1" }, /value_low chỉ cho living_area/],
    [{ tier: "fact", method: "source_field", low: "50" }, /value_low chỉ cho living_area/],
    [{ method: "e2_llm", low: "50" }, /value_low chỉ cho living_area/],
    [{ low: "abc" }, /value_low phải là số m² dương/],
    [{ low: "70", value: "60" }, /value_low phải ≤ value/],
    [{ low: "100", value: "64" }, /value_low phải ≤ value/],
  ];
  for (const [o, re] of sai) await assert.rejects(chen(o), re, JSON.stringify(o));
  await chen({ low: "95", value: "105" });
  await chen({ low: "9.5", value: "12.0" });
  await c.query(readFileSync(new URL("../../db/migrations/154_dien_tich_suy_ra_dai.sql", import.meta.url), "utf8"));
  // View offer_area_band (158, sinh sau GC2) đọc cột value_low: còn view thì tệp lùi bỏ cột hỏng 2BP01. Bước dọn gỡ view trước khi
  // lùi và dựng lại sau khi áp lại 154; 168 là chỉ mục trên silver_labels, không mất khi gỡ view. Khẳng định của ca giữ nguyên
  // (HT64, lời Mạnh 11/12 «(a) Sửa bước dọn», sổ HT64).
  const coView = (await c.query(`SELECT to_regclass('public.offer_area_band') IS NOT NULL AS co`)).rows[0].co;
  if (coView) await c.query("DROP VIEW offer_area_band");
  await c.query(readFileSync(new URL("../../_acceptance/dien-tich-suy-ra-toa-truc/lui/lui-154.sql", import.meta.url), "utf8"));
  const co = (await c.query(`SELECT count(*)::int n FROM information_schema.columns WHERE table_name = 'field_assertions' AND column_name = 'value_low'`)).rows[0].n;
  assert.equal(co, 0, "lùi mà cột còn");
  await c.query(readFileSync(new URL("../../db/migrations/154_dien_tich_suy_ra_dai.sql", import.meta.url), "utf8"));
  if (coView) await c.query(readFileSync(new URL("../../db/migrations/158_offer_area_band.sql", import.meta.url), "utf8"));
});

test("GC2-AC-6/nguong: phán theo loại và mức ≥ 30 tin, hai chiều cùng bảng", () => {
  const bang = (trungBan, trungThue) => [
    { kind: "sale", muc: "toa", n_thu: 40, trung: trungBan * 4 },
    { kind: "sale", muc: "truc", n_thu: 10, trung: 10 },
    { kind: "rent_lt", muc: "toa", n_thu: 30, trung: trungThue * 3 },
    { kind: "rent_lt", muc: "truc", n_thu: 29, trung: 0 },
  ];
  assert.deepEqual(phanNguong(bang(9, 10)).ma, 1, "thuê gộp 30/59 dưới ngưỡng");
  const tot = [{ kind: "sale", muc: "toa", n_thu: 40, trung: 36 }, { kind: "rent_lt", muc: "toa", n_thu: 30, trung: 27 }, { kind: "rent_lt", muc: "truc", n_thu: 5, trung: 4 }];   // mức dưới 30 tin không phán riêng, vẫn tính vào gộp loại
  assert.equal(phanNguong(tot).ma, 0, phanNguong(tot).duoi.join("; "));
  const xau = [{ kind: "sale", muc: "toa", n_thu: 40, trung: 28 }, { kind: "rent_lt", muc: "toa", n_thu: 30, trung: 27 }];
  const r = phanNguong(xau);
  assert.equal(r.ma, 1);
  assert.ok(r.duoi.some((x) => x.startsWith("sale")), r.duoi.join("; "));
});

t("GC2-AC-7/danh-muc: trung vị danh mục ngoài dải → một thẻ; chạy lại vẫn một; trong dải hay < 3 căn → không", async () => {
  // Ca AC-5 chạy tệp lùi 154: mọi phát biểu dtsr đã bị rút. Dựng lại dải trước khi đọc dải sống (gốc của lỗi đỏ ở S4 vòng 4).
  await ghiDai(c, { write: true });
  const can = async (toaKey, pn, dt) => {
    const k = khoa("unt");
    // units_sub_id_khop (082): căn không trục thì sub_id = unit_key.
    await c.query(`INSERT INTO units (unit_key, building_key, sub_id, catalog_tier) VALUES ($1, $2, $1, 'xac_minh')`, [k, toaKey]);
    for (const [f, v] of [["living_area", String(dt)], ["bedrooms", String(pn)]]) {
      await c.query(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, evidence, observed_at)
                     VALUES ('Unit', $1, $2, $3, 'fact', 'source_field', '{"nguon":"S16"}', now())`, [k, f, v]);
    }
  };
  for (const dt of [80, 82, 85]) await can(N.T1, 2, dt);   // ngoài dải toà T1 2 PN
  for (const dt of [81, 82, 83]) await can(N.T1, 3, dt);   // trong dải toà T1 3 PN [80,4; 83,6]
  for (const dt of [70, 71]) await can(N.T1, 1, dt);       // ngoài dải nhưng chỉ 2 căn
  // Một căn 2 PN mang HAI phát biểu diện tích sống (hai lượt thu S16): đếm là MỘT căn (vòng 3: mã cũ đếm tích chéo → 2).
  const hai = khoa("unt");
  await c.query(`INSERT INTO units (unit_key, building_key, sub_id, catalog_tier) VALUES ($1, $2, $1, 'xac_minh')`, [hai, N.T1]);
  for (const [f, v, ng] of [["living_area", "82", "S16"], ["living_area", "82.0", "S16"], ["bedrooms", "2", "S16"]]) {
    await c.query(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, evidence, observed_at)
                   VALUES ('Unit', $1, $2, $3, 'fact', 'source_field', jsonb_build_object('nguon', $4::text), now())`, [hai, f, v, ng]);
  }
  const r = await doiChieuDanhMuc(c, { write: true });
  const the = async (pn) => (await c.query(`SELECT evidence FROM review_queue WHERE item_type = 'data_quality' AND item_id = $1`, [`dtsr-danh-muc:${N.T1}:${pn}`])).rows;
  const t2 = await the(2);
  assert.equal(t2.length, 1, `thẻ 2 PN: ${t2.length}`);
  assert.equal(t2[0].evidence.danh_muc_trung_vi, 82);
  assert.equal(t2[0].evidence.n_danh_muc, 5, "3 căn + 1 căn hai phát biểu của ca này + 1 căn cấy ở AC-2 — mỗi căn đếm một lần");
  assert.equal(t2[0].evidence.nguon, "S16");
  // Dải ghi trên thẻ = dải toà T1 2 PN đang sống — đọc thẳng phát biểu sống của nhóm (AC-4 đã cho X1 số nên không dựa vào X1).
  const { rows: [x1] } = await c.query(`SELECT value, value_low FROM field_assertions WHERE retracted_at IS NULL AND rule_id = 'dtsr-toa'
     AND evidence ->> 'nhom' = $1 AND evidence ->> 'pn' = '2' ORDER BY id LIMIT 1`, [N.T1]);
  assert.ok(x1, "không còn dải sống nào của toà T1 × 2 PN — ca không đo được thẻ");
  assert.deepEqual(t2[0].evidence.dai, [Number(x1.value_low), Number(x1.value)], "dải trên thẻ khác dải của toà");
  assert.ok(t2[0].evidence.danh_muc_trung_vi > t2[0].evidence.dai[1], "trung vị danh mục phải nằm ngoài dải ghi trên thẻ");
  assert.deepEqual(await the(3), [], "trung vị trong dải mà có thẻ");
  assert.deepEqual(await the(1), [], "2 căn mà có thẻ");
  await doiChieuDanhMuc(c, { write: true });
  assert.equal((await the(2)).length, 1, "chạy lại thêm thẻ");
  assert.ok(r.the_moi >= 1);
});

t("GC2-AC-8/luot-nap: bước ghi một dòng số đếm; lỗi chỉ JOB WARN, không ném, phát biểu cũ còn; thứ tự sau buocGhepCan", async () => {
  const log = [];
  const r = await buocDienTichSuyRa(c, { log: (s) => log.push(s) });
  assert.ok(r);
  assert.match(log.at(-1), /^dien-tich-suy-ra: chèn \d+, rút \d+ \(trục \d+, toà \d+, phân khu \d+\)$/);
  // Lỗi giữa giao dịch (vòng 2, review S4): tạo việc ghi thật (một tin đích có số → rút; dải toà T1 2 PN đổi → rút + chèn), client
  // bọc c chuyển mọi câu sang c nhưng ném ở câu INSERT phát biểu — sau BEGIN và sau UPDATE rút. ROLLBACK phải chạy, tập phát biểu
  // sống giữ nguyên từng id, kết nối còn dùng được.
  const songIds = async () => (await c.query(`SELECT id FROM field_assertions WHERE retracted_at IS NULL AND rule_id = ANY ($1::text[]) ORDER BY id`, [[...TAT_CA_RULE]])).rows.map((x) => x.id);
  const truoc = await songIds();
  // Việc ghi chắc chắn có rút và chèn: một tin đang có dải toà T1 × 2 PN nhận số (→ rút; mẫu nhóm đổi → rút + chèn ở tin cùng nhóm),
  // và một tin đích mới cùng nhóm (→ chèn). Không dựa vào X1 (AC-4 đã cho X1 số).
  const { rows: [co] } = await c.query(`SELECT evidence ->> 'offer_id' AS o FROM field_assertions WHERE retracted_at IS NULL AND rule_id = 'dtsr-toa'
     AND evidence ->> 'nhom' = $1 AND evidence ->> 'pn' = '2' ORDER BY id LIMIT 1`, [N.T1]);
  assert.ok(co, "không còn tin có dải toà T1 × 2 PN để tạo việc rút");
  await c.query("UPDATE sale_offer_records SET area_m2 = 62 WHERE offer_id = $1", [co.o]);
  const moi = await tin({ pn: 2 }); await ganToa(moi, N.T1);
  const cau = [];
  const hong = { query: async (q, v) => {
    cau.push(String(q).trim().split(/\s+/)[0].toUpperCase());
    if (/^\s*INSERT INTO field_assertions/.test(q)) throw new Error("relation \"offer_unit\" does not exist");
    return c.query(q, v);
  } };
  const log2 = [];
  assert.equal(await buocDienTichSuyRa(hong, { log: (s) => log2.push(s) }), null);
  assert.match(log2.at(-1), /^JOB WARN \[dien-tich-suy-ra\] relation "offer_unit" does not exist$/);
  assert.ok(cau.includes("BEGIN") && cau.includes("UPDATE") && cau.includes("ROLLBACK"), `nhánh ROLLBACK không chạy: ${cau.join(",")}`);
  assert.ok(cau.indexOf("UPDATE") < cau.indexOf("INSERT"), "lỗi phải rơi sau câu rút");
  assert.deepEqual(await songIds(), truoc, "phát biểu sống đổi sau lượt lỗi — rút không được hoàn");
  assert.equal((await c.query("SELECT 1 AS ok")).rows[0].ok, 1, "kết nối kẹt trong giao dịch hỏng");
  await c.query("UPDATE sale_offer_records SET area_m2 = NULL WHERE offer_id = $1", [co.o]);
  const tz = readFileSync(new URL("../transform-zalo.mjs", import.meta.url), "utf8");
  assert.ok(tz.indexOf("buocGhepCan(client)") > 0 && tz.indexOf("buocDienTichSuyRa(client)") > tz.indexOf("buocGhepCan(client)"), "bước phải đứng sau buocGhepCan");
});

t("GC2-AC-6/thu-nguoc-db: sqlThuNguoc chạy trên DB — nhóm toà mới 6 tin cộng đúng 6 tin thử, số trúng bằng tính độc lập; chiều đỏ ngưỡng 6 → 0", async () => {
  // Vòng 3 (review S4 vòng 2): AC-6 trước chỉ đo phanNguong trên bảng viết tay. Toà T9 nằm thẳng dưới dự án mới (không phân khu, không
  // trục) nên chỉ góp vào ô sale · toa; đo phần TĂNG của ô đó trước/sau khi cấy để không phụ thuộc dữ liệu các ca khác.
  const o = async (nMin) => {
    const r = await thuNguoc(c, { nMin });
    const x = r.bang.find((b) => b.kind === "sale" && b.muc === "toa") ?? { n_thu: 0, trung: 0 };
    return { n: Number(x.n_thu), t: Number(x.trung) };
  };
  const truoc5 = await o(5);
  const truoc6 = await o(6);
  const P9 = await nut("project", "du-an-gc2-thu-nguoc");
  const T9 = await toa(P9);
  const A = [60, 61, 62, 63, 64, 90];
  for (const a of A) await ganToa(await tin({ pn: 3, a, kind: "sale" }), T9);
  const sau5 = await o(5);
  // Độc lập: giấu từng tin, 5 tin còn lại → p10/p90 nội suy tuyến tính (như percentile_cont), làm tròn 0,1; trúng khi số thật nằm trong.
  const pv = (s, p) => { const k = p * (s.length - 1); const lo = Math.floor(k); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (k - lo); };
  const r1 = (v) => Math.round(v * 10) / 10;
  let trung = 0;
  for (let i = 0; i < A.length; i++) {
    const con = A.filter((_, j) => j !== i).sort((x, y) => x - y);
    if (A[i] >= r1(pv(con, 0.1)) && A[i] <= r1(pv(con, 0.9))) trung++;
  }
  assert.equal(sau5.n - truoc5.n, 6, "nhóm 6 tin phải góp đúng 6 tin thử ở ô sale · toa");
  assert.equal(sau5.t - truoc5.t, trung, `số trúng khác tính độc lập (${trung}/6)`);
  assert.ok(trung < 6, "tin 90 m² lệch xa phải trượt — ca không phân biệt");
  // Chiều đỏ: ngưỡng mẫu 6 → giấu một tin còn 5 < 6, nhóm không vào tập thử.
  const sau6 = await o(6);
  assert.equal(sau6.n - truoc6.n, 0, "ngưỡng 6 mà nhóm 6 tin vẫn vào tập thử");
});

t("GC2-rao-rong: câu dải trả 0 dòng mà còn phát biểu sống → ghiDai dừng, không rút; lượt nạp chỉ JOB WARN", async () => {
  const dem = async () => Number((await c.query(`SELECT count(*) n FROM field_assertions WHERE retracted_at IS NULL AND rule_id = ANY ($1::text[])`, [[...TAT_CA_RULE]])).rows[0].n);
  const truoc = await dem();
  assert.ok(truoc > 0, "tiền đề: phải có phát biểu sống");
  // nMin rất lớn → không nhóm nào đủ mẫu → tập mong muốn rỗng, giống view gắn hỏng.
  await assert.rejects(ghiDai(c, { write: true, nMin: 100000 }), /tập dải rỗng mà còn \d+ phát biểu sống/);
  assert.equal(await dem(), truoc, "rào tập rỗng mà vẫn rút");
});

t("GC2-AC-6/lui-muc: ô sale:toa bị chặn → tin bán mức toà lùi lên phân khu; chặn thêm sale:phan_khu → không dải; tin thuê không đổi", async () => {
  await ghiDai(c, { write: true });
  const theo = async () => new Map((await c.query(`SELECT o.offer_id, o.kind, f.rule_id FROM field_assertions f JOIN sale_offers o ON o.offer_id = f.evidence ->> 'offer_id'
     WHERE f.retracted_at IS NULL AND f.rule_id = ANY ($1::text[])`, [[...TAT_CA_RULE]])).rows.map((r) => [r.offer_id, r]));
  const goc = await theo();
  const banToa = [...goc.values()].filter((r) => r.kind === "sale" && r.rule_id === "dtsr-toa").map((r) => r.offer_id);
  const thue = [...goc.values()].filter((r) => r.kind === "rent_lt");
  assert.ok(banToa.length > 0, "tiền đề: cần tin bán có dải mức toà");
  const r = await ghiDai(c, { write: true, chan: ["sale:toa"] });
  assert.deepEqual(r.chan.map((x) => x.o), ["sale:toa"]);
  const a = await theo();
  assert.equal([...a.values()].filter((x) => x.kind === "sale" && x.rule_id === "dtsr-toa").length, 0, "ô bị chặn mà vẫn phát");
  assert.ok(banToa.some((id) => a.get(id)?.rule_id === "dtsr-phan-khu"), "không tin bán nào lùi lên phân khu");
  for (const x of thue) assert.equal(a.get(x.offer_id)?.rule_id, x.rule_id, "tin thuê đổi theo ô bán");
  await ghiDai(c, { write: true, chan: ["sale:toa", "sale:phan_khu"] });   // rào tập rỗng không bắn vì có ô chặn
  const b = await theo();
  assert.ok(banToa.every((id) => !b.has(id) || b.get(id).rule_id === "dtsr-truc"), "chặn cả hai mức mà tin bán vẫn có dải toà/phân khu");
  await ghiDai(c, { write: true });
  assert.deepEqual([...(await theo()).keys()].sort(), [...goc.keys()].sort(), "bỏ chặn mà không về như cũ");
});

t("GC2-AC-6/chan-that: ô thuê · toà dưới ngưỡng THẬT (24/36) → ghiDai tự chặn, tin lùi lên phân khu, kiemPhat 0; ghi không chặn → kiemPhat 1 nêu ô", async () => {
  // Sáu toà một phân khu, 7 PN, mỗi toà sáu tin thuê 60…70 m²: giấu từng tin thì 60 và 70 trượt (4/6 mỗi toà → 24/36 = 66,7 %).
  const P = await nut("project", "du-an-gc2-chan");
  const Z = await nut("subzone", "phan-khu-gc2-chan", P);
  const dich = [];
  const o = async () => (await thuNguoc(c)).bang.find((b) => b.kind === "rent_lt" && b.muc === "toa") ?? { n_thu: 0, trung: 0 };
  const truoc = await o();
  for (let i = 0; i < 6; i++) {
    const T = await toa(Z);
    for (const a of [60, 62, 64, 66, 68, 70]) await ganToa(await tin({ pn: 7, a, kind: "rent_lt" }), T);
    const x = await tin({ pn: 7, kind: "rent_lt" });
    await ganToa(x, T);
    dich.push(x);
  }
  const sau = await o();
  assert.deepEqual([sau.n_thu - truoc.n_thu, sau.trung - truoc.trung], [36, 24], "phần tăng của ô thuê · toà khác tính tay");
  const luat = async () => (await Promise.all(dich.map(async (x) => (await song(x)).map((r) => r.rule_id)))).flat();
  const g = await ghiDai(c, { write: true });
  assert.ok(g.chan.some((x) => x.o === "rent_lt:toa"), `lượt không chặn ô dưới ngưỡng: ${JSON.stringify(g.chan)}`);
  assert.deepEqual(await luat(), Array(6).fill("dtsr-phan-khu"), "tin thuê không lùi lên phân khu");
  const k = await kiemPhat(c);
  assert.equal(k.ma, 0, JSON.stringify(k.xau));
  // Chiều đỏ trên DB: ghi không chặn → sáu tin phát mức toà, kiemPhat phải đỏ và nêu đúng ô.
  await ghiDai(c, { write: true, khongChan: true });
  assert.deepEqual(await luat(), Array(6).fill("dtsr-toa"));
  const d = await kiemPhat(c);
  assert.equal(d.ma, 1, "ghi không chặn mà kiemPhat vẫn qua");
  assert.ok(d.xau.some((x) => x.o === "rent_lt:toa"), JSON.stringify(d.xau));
  await ghiDai(c, { write: true });
  assert.equal((await kiemPhat(c)).ma, 0);
});

t("PL22/gan-mot-lan-db: tập dải và thử ngược đọc bảng tạm khớp từng dòng với câu tự dựng; ghi xong không còn bảng tạm", async () => {
  await ghiDai(c, { write: true, khongChan: true });
  assert.equal((await c.query("SELECT to_regclass('pg_temp.dtsr_gan') AS r")).rows[0].r, null);
  const sql430 = readFileSync(new URL("../sql/430_dien_tich_suy_ra.sql", import.meta.url), "utf8");
  await c.query(`CREATE TEMP TABLE dtsr_gan AS ${sql430.slice(sql430.indexOf("WITH tin AS"), sql430.indexOf("), muc AS ("))}) SELECT * FROM gan`);
  try {
    const thang = await dungDai(c);
    assert.ok(thang.length > 0, "không có dải nào để so");
    assert.deepEqual(await dungDai(c, { ganTam: true }), thang);
    assert.deepEqual(await thuNguoc(c, { ganTam: true }), await thuNguoc(c));
    // Chiều đỏ: gỡ nơi gắn trong bảng tạm thì tập dải phải khác, tức câu thật sự đọc bảng ấy.
    await c.query("UPDATE pg_temp.dtsr_gan SET truc = NULL, toa = NULL, phan_khu = NULL");
    assert.equal((await dungDai(c, { ganTam: true })).length, 0);
  } finally {
    await c.query("DROP TABLE pg_temp.dtsr_gan");
  }
});
