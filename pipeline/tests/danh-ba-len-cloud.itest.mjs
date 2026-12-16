// danh-ba-len-cloud.itest.mjs — DN4 danh bạ lên cloud: migration 173, năm view chiếu (AC-1) và luật L4 (AC-8).
// Chạy: bash db/db-thu.sh oneinvest_suite_dn4v --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-len-cloud.itest.mjs
// DB của riêng lượt (chép máy thu). Khoá HMAC là khoá thử sinh mỗi lượt, đặt bằng GUC phiên. Ca đổi dữ liệu chạy trong
// BEGIN … ROLLBACK. Số đếm so với câu viết lại luật trên bảng gốc, không gọi lại view. Thông điệp ghim «DN4-AC-n …».
import { strict as assert } from "node:assert";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";

import pg from "pg";

import { ap172NeuCu } from "../lib/ap-172-neu-cu.mjs";
import { VIEW_CHIEU as VIEW, demLech, hmacMa, soThuocTinh } from "../scripts/dem-danh-ba-cloud.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("danh-ba-len-cloud.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
const MIG = process.env.DN4_MIG_173 || new URL("../../db/migrations/173_danh_ba_len_cloud.sql", import.meta.url);
const KHOA = randomBytes(24).toString("hex");

let c;
const dong = async (sql, p = []) => (await c.query(sql, p)).rows;
async function ca(fn) {
  await c.query("BEGIN");
  try { await fn(); } finally { await c.query("ROLLBACK"); }
}

before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  await ap172NeuCu(DB_URL);
  await c.query(readFileSync(MIG, "utf8"));
  await c.query("SELECT set_config('onehub.danh_ba_khoa', $1, false)", [KHOA]);
});
after(async () => { await c?.end(); });

test("DN4-AC-1/dem: năm view có đúng số dòng tính từ bảng gốc", async () => {
  const { lech } = await demLech(c);
  assert.deepEqual(lech, [], `DN4-AC-1 ${lech.join("; ")}`);
  const { lech: doiChung } = await demLech(c, { boL4: true });
  assert.ok(doiChung.length > 0, "DN4-AC-1 chiều đỏ: luật bỏ L4 phải làm lệch ít nhất một view");
});

test("DN4-AC-1/khong-trung-khoa: không khoá chính nào lặp", async () => {
  const khoa = { registry_buildings: "building_key", registry_units: "unit_key", registry_building_listing_counts: "building_key",
    registry_building_names: "building_key, name", registry_code_hashes: "code_hmac, object_key" };
  for (const [v, k] of Object.entries(khoa)) {
    const [{ n }] = await dong(`SELECT count(*)::int AS n FROM (SELECT ${k} FROM ${v} GROUP BY ${k} HAVING count(*) > 1) t`);
    assert.equal(n, 0, `DN4-AC-1 ${v}: ${n} khoá (${k}) lặp — bảng cloud sẽ từ chối`);
  }
});

test("DN4-AC-1/thuoc-tinh: 200 căn mẫu có bốn thuộc tính theo đúng luật thắng của route PB6", async () => {
  const { mau, lech } = await soThuocTinh(c, { hat: "dn4-itest" });
  assert.equal(mau, 200, `DN4-AC-1 tiền đề: cần 200 căn có thuộc tính, có ${mau}`);
  assert.deepEqual(lech, [], `DN4-AC-1 ${lech.slice(0, 5).join("; ")}`);
});

test("DN4-AC-1/hmac: băm của view bằng HMAC-SHA256 tính trong Node với cùng khoá", async () => {
  const mau = await dong(`SELECT a.value, h.code_hmac, h.unit_code_hmac FROM registry_code_hashes h
     JOIN registry_aliases a ON a.object_key = h.object_key AND a.kind = 'ma_nguon' AND a.retired_at IS NULL
      AND a.source ~ '^S[0-9]{2}$' ORDER BY md5(h.object_key) LIMIT 300`);
  assert.ok(mau.length > 0, "DN4-AC-1 tiền đề: có mã nguồn trong bản chiếu");
  let khop = 0;
  for (const r of mau) {
    if (hmacMa(r.value, KHOA) !== r.code_hmac) continue;
    khop++;
    const phan = r.value.split("/")[1] ?? "";
    assert.equal(r.unit_code_hmac, phan.replace(/^ +| +$/g, "") ? hmacMa(phan, KHOA) : null, "DN4-AC-1 unit_code_hmac lệch");
  }
  assert.ok(khop > 0, "DN4-AC-1 không dòng nào khớp HMAC tính trong Node");
});

test("DN4-AC-1/khoa-vang: không đặt khoá thì code_hmac NULL (sync sẽ dừng)", async () => {
  await ca(async () => {
    await c.query("SELECT set_config('onehub.danh_ba_khoa', '', true)");
    const [{ n }] = await dong("SELECT count(*)::int AS n FROM (SELECT 1 FROM registry_code_hashes WHERE code_hmac IS NOT NULL LIMIT 1) t");
    assert.equal(n, 0, "DN4-AC-1 khoá vắng mà view vẫn ra băm");
  });
});

test("DN4-AC-8/l4: toà có căn nguồn khai thấp tầng vắng khỏi mọi view chiếu", async () => {
  const [toa] = await dong(`SELECT rb.building_key, u.unit_key FROM registry_buildings rb
      JOIN units u ON u.building_key = rb.building_key AND u.status = 'active'
     WHERE EXISTS (SELECT 1 FROM registry_aliases a WHERE a.object_key = rb.building_key AND a.kind = 'ma_nguon' AND a.retired_at IS NULL)
     ORDER BY rb.building_key, u.unit_key LIMIT 1`);
  assert.ok(toa, "DN4-AC-8 tiền đề: có toà trong bản chiếu, có căn và mã nguồn");
  await ca(async () => {
    await c.query(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
      VALUES ('Unit', $1, 'property_type', 'house', 'fact', 'source_field', 'dn4-test@1', 'dn4:l4-test', '{"ma":"dn4"}', now())`, [toa.unit_key]);
    for (const v of ["registry_buildings", "registry_building_names", "registry_code_hashes", "registry_building_listing_counts"]) {
      const [{ n }] = await dong(`SELECT count(*)::int AS n FROM ${v} WHERE building_key = $1`, [toa.building_key]);
      assert.equal(n, 0, `DN4-AC-8 toà L4 còn ${n} dòng ở ${v}`);
    }
    const [{ n }] = await dong("SELECT count(*)::int AS n FROM registry_units WHERE building_key = $1", [toa.building_key]);
    assert.equal(n, 0, `DN4-AC-8 căn của toà L4 còn ${n} dòng ở registry_units`);
  });
  // Chiều lành cùng fixture: ngoài giao dịch, toà vẫn có mặt.
  const [{ n }] = await dong("SELECT count(*)::int AS n FROM registry_buildings WHERE building_key = $1", [toa.building_key]);
  assert.equal(n, 1, "DN4-AC-8 chiều lành: toà phải có mặt khi chưa cấy");
});

test("DN4-AC-9/so-tin: view không có cột offer_id", async () => {
  const cot = (await dong(`SELECT column_name FROM information_schema.columns WHERE table_name = 'registry_building_listing_counts'`)).map((r) => r.column_name);
  assert.deepEqual(cot.sort(), ["active_listing_count", "building_key"], "DN4-AC-9 cột của view số tin");
});
