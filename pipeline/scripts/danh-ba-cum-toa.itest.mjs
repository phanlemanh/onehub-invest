// danh-ba-cum-toa.itest.mjs — DA59 danh-ba-hai-khu-thu-bac-cum-toa E2, E3, E5 (AC-2, AC-3, AC-5): nhánh «cụm con của phân khu S16»
// của v_toa_nut_vung. Chạy trên cụm dùng một lần, DB trống dựng từ migration (đã gồm migration của hàng):
//   bash db/db-thu.sh oneinvest_suite_da59 --chay-trong node --test --test-concurrency=1 pipeline/scripts/danh-ba-cum-toa.itest.mjs
// Kết quả của view 114 (trước hàng) lấy bằng cách áp tệp lùi của hàng trong giao dịch rồi ROLLBACK; tệp lùi được đối chiếu với thân
// 114 đọc thẳng từ db/migrations (AC-5/lui). Chiều đỏ của từng phép đo là một bản đột biến của chính migration, áp trên cùng fixture.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
import { chotDbThu } from "../lib/db-thu-chot.mjs";
import { khoaKhu } from "../lib/s16-phan-khu.mjs";

const DB_URL = chotDbThu({ ten: "danh-ba-cum-toa" });
const GOC = join(import.meta.dirname, "../..");
const MIG_DIR = join(GOC, "db/migrations");
const tepMig = readdirSync(MIG_DIR).filter((f) => /^\d+_v_toa_nut_vung_cum\.sql$/.test(f));
assert.equal(tepMig.length, 1, `DA59: cần đúng một migration *_v_toa_nut_vung_cum.sql, thấy ${tepMig.length}`);
const MIG = readFileSync(join(MIG_DIR, tepMig[0]), "utf8");
const LUI = readFileSync(join(GOC, "_acceptance/danh-ba-hai-khu-thu-bac-cum-toa/lui/lui-165.sql"), "utf8");
const THAN_114 = (() => {
  const s = readFileSync(join(MIG_DIR, "114_v_toa_nut_vung_s16_bam.sql"), "utf8");
  return s.slice(s.indexOf("CREATE OR REPLACE VIEW v_toa_nut_vung"));
})();

let db;
before(async () => { db = new pg.Client({ connectionString: DB_URL }); await db.connect(); await fixture(); });
after(async () => { await db?.end().catch(() => {}); });

const bk = (n) => `bld_${String(n).padStart(26, "0")}`;
const N = {};      // id nút theo tên
const T = {};      // building_key theo ca

/** Đọc (nút, nguồn) của các toà dưới một thân view áp tạm trong giao dịch (null = view hiện hành). */
async function docDuoi(than, keys) {
  await db.query("BEGIN");
  try {
    if (than) await db.query(than);
    const { rows } = await db.query(
      "SELECT building_key, region_node_id::int AS id, nguon FROM v_toa_nut_vung WHERE building_key = ANY ($1) ORDER BY building_key", [keys]);
    return Object.fromEntries(rows.map((r) => [r.building_key, { id: r.id, nguon: r.nguon }]));
  } finally { await db.query("ROLLBACK"); }
}
const cotView = async () => (await db.query(
  `SELECT column_name, data_type, ordinal_position::int AS thu_tu FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'v_toa_nut_vung' ORDER BY ordinal_position`)).rows;
async function cotDuoi(than) {
  await db.query("BEGIN");
  try { if (than) await db.query(than); return await cotView(); } finally { await db.query("ROLLBACK"); }
}

async function fixture() {
  const nut = async (ten, type, parent, meta) => {
    N[ten] = (await db.query(
      `INSERT INTO asset_nodes (node_type, name, slug, parent_id, aliases, area_ids, dd_field, meta)
       VALUES ($1, $2, $3, $4, '{}', '{}', 'SubdivisionName', $5) RETURNING id::int AS id`,
      [type, `DA59 ${ten}`, `da59-${ten.toLowerCase()}`, parent, meta])).rows[0].id;
  };
  await nut("P", "project", null, {});
  // Bốn phân khu S16 (khu K1–K4 của dự án «qa»)
  for (const k of ["K1", "K2", "K3", "K4"]) await nut(`PK${k[1]}`, "subzone", N.P, { s16_khu_ids: [khoaKhu("qa", k)] });
  await nut("C1", "subzone", N.PK1, { s09_cum: "S1" });                 // AC-2: cụm S1 dưới PK1
  await nut("C2", "subzone", N.PK1, { s09_cum: "S2" });                 // khac-cha: cụm S2 nằm dưới PK1, toà ở PK2
  await nut("C3", "subzone", N.PK3, { s09_cum: "S3", nghi: true });     // nghi
  await nut("C4a", "subzone", N.PK4, { s09_cum: "S4" });                // trung-hai
  await nut("C4b", "subzone", N.PK4, { s09_cum: "S4" });
  // Nhánh S09 cũ (không S16): phân khu S09 theo sector, cụm S09 theo tiền tố + sector — như DA37
  await nut("S09A", "subzone", N.P, { s09_sector_ids: ["sec9"] });
  await nut("S09C", "subzone", N.S09A, { s09_cum: "C1", s09_sector_id: "sec9" });

  // [ca, khu S16 hay null, mã khối S09 hay null, sector]
  const ca = [
    ["cum", "K1", "S1.01", null],
    ["khac-cha", "K2", "S2.01", null],
    ["nghi", "K3", "S3.01", null],
    ["trung-hai", "K4", "S4.01", null],
    ["khong-tien-to", "K1", "Tháp A", null],
    ["khong-s16", null, "C1.2", "sec9"],
    ["pk-s09", null, "Q6", "sec9"],
    ["cot-goc", null, null, null],
  ];
  await db.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('da59-s16', 'vn', 'S16', '{}'), ('da59-s09', 'vn', 'S09', '{}')`);
  await db.query(`INSERT INTO stg_s16_khu (snapshot_id, du_an, khu_id, khu_ten)
                  VALUES ('da59-s16', 'qa', 'K1', 'K1'), ('da59-s16', 'qa', 'K2', 'K2'), ('da59-s16', 'qa', 'K3', 'K3'), ('da59-s16', 'qa', 'K4', 'K4')`);
  const khoi = [];
  for (const [i, [ten, khu, ma, sector]] of ca.entries()) {
    const key = bk(5900 + i);
    T[ten] = key;
    await db.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier)
                    VALUES ($1, $2, 'urn:onehub:upi:1:VN:VN-SG:' || $1, 'VN-SG', 'xac_minh')`, [key, N.P]);
    if (khu) {
      await db.query(`INSERT INTO stg_s16_toa (snapshot_id, du_an, khu_id, khu_nhan, toa_id, toa_ten) VALUES ('da59-s16', 'qa', $1, $1, $2, $2)`, [khu, `t${i}`]);
      await db.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ma_nguon', $2, 'S16')`, [key, `qa/t${i}`]);
    }
    if (ma) {
      khoi.push({ id: `b${i}`, block_code: ma, ...(sector ? { sector_uuid: sector } : {}) });
      await db.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ma_nguon', $2, 'S09')`, [key, `p59/b${i}`]);
    }
  }
  await db.query(`INSERT INTO stg_s09_item (snapshot_id, source_id, kind, payload) VALUES ('da59-s09', 'p59', 'du-an', $1)`,
    [{ chiTiet: { meta: { code: "200" }, data: { id: "p59", insight_by_block: khoi } } }]);
}

test("DA59-AC-2 toà khu S16 có mã S09 «S1.01» xuống đúng cụm S1 dưới phân khu của nó", async () => {
  const moi = await docDuoi(null, [T.cum]);
  assert.deepEqual(moi[T.cum], { id: N.C1, nguon: "s09_cum" }, "DA59-AC-2: toà S1.01 phải ở cụm S1");
  // Chiều đỏ: cùng fixture dưới view của 114 → toà ở phân khu (đây là lỗi hàng này sửa)
  const cu = await docDuoi(LUI, [T.cum]);
  assert.deepEqual(cu[T.cum], { id: N.PK1, nguon: "s16_phan_khu" }, "DA59-AC-2 chiều đỏ: view 114 không treo toà dưới phân khu — phép đo không phân biệt");
});

test("DA59-AC-3 bảy ca giữ nút cũ", async () => {
  const keys = Object.values(T);
  const moi = await docDuoi(null, keys);
  const cu = await docDuoi(LUI, keys);
  const phanKhu = { "khac-cha": N.PK2, nghi: N.PK3, "trung-hai": N.PK4, "khong-tien-to": N.PK1 };
  let soAssert = 0;
  for (const [ca, id] of Object.entries(phanKhu)) {
    assert.deepEqual(moi[T[ca]], { id, nguon: "s16_phan_khu" }, `DA59-AC-3/${ca}: toà phải ở phân khu, nguồn s16_phan_khu`);
    soAssert++;
  }
  const s09 = { "khong-s16": { id: N.S09C, nguon: "s09_cum" }, "pk-s09": { id: N.S09A, nguon: "s09_phan_khu" }, "cot-goc": { id: N.P, nguon: "goc" } };
  for (const [ca, mong] of Object.entries(s09)) {
    assert.deepEqual([moi[T[ca]], cu[T[ca]]], [mong, mong], `DA59-AC-3/${ca}: nút và nguồn phải bằng view 114`);
    soAssert++;
  }
  assert.equal(soAssert, 7, "DA59-AC-3: ma trận viết trước có 7 ca");
  // Chiều đỏ: bỏ điều kiện «đúng một cụm» (lấy id nhỏ nhất như các nhánh cũ) → ca trung-hai rơi vào cụm
  const dotBien = MIG.replace(/\n\s*HAVING count\(\*\) = 1\) cum16 ON true/, ") cum16 ON true");
  assert.notEqual(dotBien, MIG, "DA59-AC-3: không tìm thấy điều kiện HAVING count(*) = 1 trong migration");
  const hong = await docDuoi(dotBien.slice(dotBien.indexOf("CREATE OR REPLACE VIEW")), [T["trung-hai"]]);
  assert.equal(hong[T["trung-hai"]].id, N.C4a, "DA59-AC-3/trung-hai chiều đỏ: bỏ HAVING mà toà vẫn ở phân khu — phép đo không phân biệt");
});

test("DA59-AC-5 cột bằng 114, chạy lại không lỗi, tệp lùi trả đúng view 114", async () => {
  const cot114 = await cotDuoi(THAN_114);
  assert.deepEqual(await cotView(), cot114, "DA59-AC-5/cot: tên, kiểu, thứ tự cột của view khác view 114");
  // Chiều đỏ: bản migration thêm một cột cuối view → khác
  const thua = MIG.replace(/ELSE 'goc' END AS nguon\n/, "ELSE 'goc' END AS nguon,\n       1 AS cot_thua\n");
  assert.notEqual(thua, MIG, "DA59-AC-5: không tìm thấy cột nguon trong migration");
  await db.query("BEGIN");
  try {
    await db.query(thua.slice(thua.indexOf("CREATE OR REPLACE VIEW")));
    const sai = await cotView();
    assert.notDeepEqual(sai, cot114, "DA59-AC-5/cot chiều đỏ: thêm cột cot_thua mà danh sách cột không đổi");
    assert.ok(sai.some((c) => c.column_name === "cot_thua"), "DA59-AC-5/cot chiều đỏ: cột thừa không hiện tên");
  } finally { await db.query("ROLLBACK"); }

  const truoc = (await db.query("SELECT pg_get_viewdef('v_toa_nut_vung'::regclass) AS d")).rows[0].d;
  await db.query(MIG);
  const sau = (await db.query("SELECT pg_get_viewdef('v_toa_nut_vung'::regclass) AS d")).rows[0].d;
  assert.equal(sau, truoc, "DA59-AC-5/chay-lai: áp migration lần hai đổi định nghĩa view");

  const keys = Object.values(T);
  assert.deepEqual(await docDuoi(LUI, keys), await docDuoi(THAN_114, keys), "DA59-AC-5/lui: tệp lùi không trả kết quả của view 114");
  await db.query("BEGIN");
  try {
    await db.query(LUI);
    const lui = (await db.query("SELECT pg_get_viewdef('v_toa_nut_vung'::regclass) AS d")).rows[0].d;
    await db.query(THAN_114);
    const v114 = (await db.query("SELECT pg_get_viewdef('v_toa_nut_vung'::regclass) AS d")).rows[0].d;
    assert.equal(lui, v114, "DA59-AC-5/lui: định nghĩa view sau tệp lùi khác 114");
  } finally { await db.query("ROLLBACK"); }
});
