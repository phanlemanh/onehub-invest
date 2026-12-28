// dem-tin-theo-toa.itest.mjs — HT108 AC-2: luật của câu đếm tin theo toà (view v_chieu_listing_counts, migration 190), từng điều kiện một.
// Chạy: bash _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh ca  (cụm PostGIS dùng một lần, DB trống từ migration)
// Ba quan hệ giả đứng trước public trong search_path, nên mỗi dòng cấy vi phạm đúng một điều kiện (offer_building thật đã lọc trước hai
// điều kiện, dùng nó thì bỏ điều kiện khỏi câu đếm mà không ca nào đỏ). Kết quả đúng viết trước, không tính từ câu.
import { strict as assert } from "node:assert";
import { after, before, test } from "node:test";

import pg from "pg";

import { DIEU_KIEN, boDieuKien, dbLuot, thanCu, thanMoi } from "../../_acceptance/dem-tin-theo-toa-nhanh-lai/rang/than.mjs";

/** [toà, số đúng hoặc null khi không được có dòng]. */
const CA = {
  "co-tin": ["A", 2],
  "tin-nghi": ["A", 2],
  "muc-vung": ["B", null],
  "xung-dot": ["C", null],
  "nhieu-dong-mot-tin": ["D", 1],
  "toa-ngoai-ban-chieu": ["E", null],
  "toa-da-ngung": ["F", null],
  "toa-khong-tin": ["G", null],
};
/** Bỏ điều kiện nào thì toà nào sai, thành bao nhiêu. */
const PHA = {
  "dang-rao": { A: 3 },
  "muc-toa": { B: 1 },
  "trang-thai-gan": { C: 1 },
  "mot-tin-mot-lan": { D: 2 },
  "trong-ban-chieu": { E: 1, F: 1 },
};
const DUNG = { A: 2, D: 1 };

let c;
const dem = async (sql) => {
  const { rows } = await c.query(sql);
  return Object.fromEntries(rows.map((r) => [r.building_key, r.active_listing_count]).sort(([a], [b]) => (a < b ? -1 : 1)));
};

before(async () => {
  c = new pg.Client({ connectionString: dbLuot() });
  await c.connect();
  await c.query(`
    CREATE SCHEMA gia;
    CREATE TABLE gia.offer_building (offer_id text, building_key text, muc text, status text);
    CREATE TABLE gia.sale_offers (offer_id text PRIMARY KEY, offer_status text);
    CREATE TABLE gia.registry_buildings (building_key text PRIMARY KEY);
    INSERT INTO gia.registry_buildings VALUES ('A'), ('B'), ('C'), ('D'), ('G');
    INSERT INTO gia.sale_offers VALUES ('a1', 'active'), ('a2', 'active'), ('a3', 'closed'), ('b1', 'active'), ('c1', 'active'),
      ('d1', 'active'), ('e1', 'active'), ('f1', 'active');
    INSERT INTO gia.offer_building VALUES ('a1', 'A', 'toa', 'gan'), ('a2', 'A', 'toa', 'gan'), ('a3', 'A', 'toa', 'gan'),
      ('b1', 'B', 'vung', 'gan'), ('c1', 'C', 'toa', 'xung_dot'), ('d1', 'D', 'toa', 'gan'), ('d1', 'D', 'toa', 'gan'),
      ('e1', 'E', 'toa', 'gan'), ('f1', 'F', 'toa', 'gan');
    SET search_path = gia, public`);
});
after(async () => { await c?.end(); });

for (const [ten, than] of [["thân mới (190)", thanMoi], ["thân cũ (lui-190)", thanCu]]) {
  test(`HT108-AC-2 tám ca: ${ten}`, async () => {
    const kq = await dem(than());
    let so = 0;
    for (const [ca, [toa, mong]] of Object.entries(CA)) {
      assert.equal(kq[toa] ?? null, mong, `HT108-AC-2 ca ${ca}: toà ${toa}`);
      so += 1;
    }
    assert.equal(so, 8, "HT108-AC-2 số ca đã kiểm");
    assert.deepEqual(kq, DUNG, "HT108-AC-2 có dòng ngoài tám ca");
  });
}

test("HT108-AC-2 bỏ từng điều kiện: năm lượt, lượt nào cũng lệch đúng toà của điều kiện ấy", async () => {
  assert.deepEqual(DIEU_KIEN, Object.keys(PHA), "HT108-AC-2 danh sách điều kiện lệch");
  for (const ten of DIEU_KIEN) assert.deepEqual(await dem(boDieuKien(thanMoi(), ten)), { ...DUNG, ...PHA[ten] }, `HT108-AC-2 bỏ ${ten}`);
});
