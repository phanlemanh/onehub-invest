// offer-area-band.itest.mjs — GC3 dien-tich-suy-ra-len-cong E1: view offer_area_band (158) trên phát biểu dải của GC2.
// Chạy trong cụm PostGIS dùng một lần, DB trống từ migration (có 154, 158):
//   bash db/db-thu.sh oneinvest_suite_gc3 --chay-trong node --test --test-concurrency=1 pipeline/tests/offer-area-band.itest.mjs
// Dữ liệu cấy: nút, toà danh bạ, tin qua sale_offer_records, phát biểu ghép toà bằng bộ ghi thật PL20 (ghiGan), dải bằng ghiDai
// thật của GC2, nhãn ý định qua silver_labels. Phép đếm độc lập viết thẳng trên field_assertions + silver_labels.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import pg from "pg";

import { ghiDai } from "../lib/dien-tich-suy-ra.mjs";
import { ghiGan as ghiGanToa } from "../lib/ghep-tin-danh-muc-ghi.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
const TRONG_CUM = !!process.env.DB_THU_CONTAINER && /\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL);
const t = (ten, fn) => test(ten, { skip: !TRONG_CUM && "chỉ chạy dưới db/db-thu.sh oneinvest_suite_gc3 --chay-trong" }, fn);

let c;
const CROCK = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
let dem = 0;
const khoa = (tien) => `${tien}_${String(++dem).padStart(26, "0").split("").map((d) => CROCK[Number(d)]).join("")}`;
const toaRows = new Map();
const X = {};
let soTin = 0;

async function tin({ pn = 2, a = null, kind = "sale" } = {}) {
  const i = ++soTin;
  const x = { offer_id: `gc3-${i}`, post: `gc3p${i}` };
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, source, property_type, bedrooms, area_m2, post_ids)
                 VALUES ($1, $2, now(), now(), 'S03', 'apartment', $3, $4, ARRAY[$5])`, [x.offer_id, kind, pn, a, x.post]);
  return x;
}
async function ganToa(x, toaKey) {
  toaRows.set(x.post, { subject_key: `S03:${x.post}`, field: "universal_property_id", value: `urn:onehub:upi:1:VN:VN-HN:${toaKey}`,
    evidence_tier: "inferred", method: "e1_rule", method_version: "ghep-toa@1", rule_id: "ghep-toa-cot", evidence: {} });
  await ghiGanToa(c, [...toaRows.values()]);
}
const nhan = (x, y) => c.query(`INSERT INTO silver_labels (source_code, post_id, text_hash, model, prompt_version, listing_intent, json_ok, run_id)
  VALUES ('S03', $1, md5($1 || $2), 'thu', 'gc3', $2, true, 'gc3')`, [x.post, y]);
const view = async () => new Map((await c.query("SELECT offer_id, area_low::text, area_high::text, muc, n, rule_id FROM offer_area_band")).rows.map((r) => [r.offer_id, r]));
/** Đếm độc lập: tin S03 sống thiếu m² có phát biểu dtsr sống, không bài nào nhãn khác offer — không đọc view. */
const demDocLap = async () => Number((await c.query(`
  SELECT count(DISTINCT o.offer_id) n FROM sale_offer_records o, unnest(o.post_ids) p
   WHERE o.retired_at IS NULL AND o.source = 'S03' AND coalesce(o.area_m2, 0) = 0
     AND EXISTS (SELECT 1 FROM field_assertions f WHERE f.subject_key = 'S03:' || p AND f.retracted_at IS NULL AND f.rule_id LIKE 'dtsr-%')
     AND NOT EXISTS (SELECT 1 FROM silver_labels s, unnest(o.post_ids) q WHERE s.post_id = q AND s.listing_intent <> 'offer')`)).rows[0].n);

before(async () => {
  if (!TRONG_CUM) return;
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  const { rows: [p] } = await c.query(`INSERT INTO asset_nodes (node_type, name, slug) VALUES ('project', 'du-an-gc3', 'du-an-gc3') RETURNING id`);
  const T = khoa("bld");
  await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`,
    [T, p.id, `urn:onehub:upi:1:VN:VN-HN:${T}`]);
  for (const a of [50, 52, 55, 56, 58, 60, 70]) await ganToa(await tin({ a }), T);
  for (const ten of ["ok", "thue", "inquiry", "not_listing", "unknown", "offer", "nghi"]) {
    X[ten] = await tin({ kind: ten === "thue" ? "rent_lt" : "sale" });
    await ganToa(X[ten], T);
  }
  for (const y of ["inquiry", "not_listing", "unknown", "offer"]) await nhan(X[y], y);
  await ghiDai(c, { write: true, runId: "gc3-e1" });
  await c.query("UPDATE sale_offer_records SET retired_at = now(), retired_reason = 'het_trong_luot' WHERE offer_id = $1", [X.nghi.offer_id]);
});
after(async () => { await c?.end(); });

test("GC3-AC-0 chạy trong cụm dùng một lần", () => {
  assert.ok(TRONG_CUM, "chạy bằng bash db/db-thu.sh oneinvest_suite_gc3 --chay-trong …");
});

t("GC3-AC-1/view: một dòng mỗi tin có dải; loại tin có m², tin nghỉ, ba nhãn khác offer; khớp đếm độc lập; chiều đỏ bỏ lọc nhãn", async () => {
  const v = await view();
  for (const ten of ["ok", "thue", "offer"]) {
    const r = v.get(X[ten].offer_id);
    assert.ok(r, `tin «${ten}» thiếu dòng`);
    assert.deepEqual([r.area_low, r.area_high, r.muc, r.n, r.rule_id], ["51.2", "64.0", "toa", 7, "dtsr-toa"], `tin «${ten}»`);
  }
  for (const ten of ["inquiry", "not_listing", "unknown", "nghi"]) assert.ok(!v.has(X[ten].offer_id), `tin «${ten}» lọt vào view`);
  const coSo = (await c.query("SELECT offer_id FROM sale_offer_records WHERE area_m2 > 0 AND source = 'S03'")).rows.map((r) => r.offer_id);
  assert.ok(coSo.length >= 7 && coSo.every((id) => !v.has(id)), "tin có m² lọt vào view");
  assert.equal(v.size, await demDocLap(), "số dòng view khác đếm độc lập");
  assert.equal(v.size, 3);
  // Chiều đỏ: view đột biến bỏ điều kiện nhãn ý định → ba tin nhãn xấu lọt, phép kiểm nêu offer_id.
  const sql = readFileSync(new URL("../../db/migrations/158_offer_area_band.sql", import.meta.url), "utf8");
  const than = sql.slice(0, sql.indexOf("COMMENT ON VIEW")).replace("CREATE OR REPLACE VIEW offer_area_band AS", "").replace(/;\s*$/, "");
  const dot = than.replace(/   AND NOT EXISTS \([\s\S]*?listing_intent IS NOT NULL\)\n/, "");
  // So với thân GỐC, không so với cả tệp (so với cả tệp thì luôn khác — đột biến không áp mà vẫn qua).
  assert.notEqual(dot, than, "đột biến không áp được");
  assert.doesNotMatch(dot, /FROM silver_labels/, "đột biến còn sót bộ lọc nhãn");
  const ids = new Set((await c.query(dot)).rows.map((r) => r.offer_id));
  const lot = ["inquiry", "not_listing", "unknown"].filter((ten) => ids.has(X[ten].offer_id));
  assert.deepEqual(lot, ["inquiry", "not_listing", "unknown"], "đối chứng: bỏ lọc nhãn mà tin nhãn xấu không lọt");
  // Áp lại 158 không lỗi; lùi bỏ view.
  await c.query(sql);
  await c.query(readFileSync(new URL("../../_acceptance/dien-tich-suy-ra-len-cong/lui/lui-158.sql", import.meta.url), "utf8"));
  assert.equal((await c.query("SELECT to_regclass('offer_area_band') r")).rows[0].r, null);
  await c.query(sql);
});
