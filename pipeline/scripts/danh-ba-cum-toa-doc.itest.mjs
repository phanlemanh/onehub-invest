// danh-ba-cum-toa-doc.itest.mjs — DA59 danh-ba-hai-khu-thu-bac-cum-toa E8 (AC-8): mọi bên đọc v_toa_nut_vung hay offer_building vẫn
// thấy toà khi toà xuống cụm con của phân khu. Ma trận bên đọc viết trước ở _acceptance/<slug>/ben-doc.txt và được so với lệnh dò của
// Đường đo lúc chạy. Bên lọc theo nút vùng có một ca trên DB: toà trong cụm C dưới phân khu P, hỏi theo P vẫn ra toà; bên còn lại có
// một assert tĩnh rằng nó không lọc theo nút vùng bằng tham số. Chạy:
//   bash db/db-thu.sh oneinvest_suite_da59d --chay-trong node --test --test-concurrency=1 pipeline/scripts/danh-ba-cum-toa-doc.itest.mjs
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
import { chotDbThu } from "../lib/db-thu-chot.mjs";
import { khoaKhu } from "../lib/s16-phan-khu.mjs";
import { docDauVao } from "../lib/ghep-tin-danh-muc-doc.mjs";
import { kiemNoi } from "../phan-khu-s16.mjs";
import { KHU_SLUG } from "../lib/mau-hai-khu.mjs";

const DB_URL = chotDbThu({ ten: "danh-ba-cum-toa-doc" });
const GOC = join(import.meta.dirname, "../..");
const BEN_DOC = join(GOC, "_acceptance/danh-ba-hai-khu-thu-bac-cum-toa/ben-doc.txt");
const doc = (tep) => readFileSync(join(GOC, tep), "utf8");

// Bên lọc theo nút vùng: mỗi tệp một ca trên DB. Mọi tệp khác của ma trận: assert tĩnh.
const LOC = ["app/src/lib/ops/registry/du-an.ts", "pipeline/lib/ghep-tin-danh-muc-doc.mjs", "pipeline/phan-khu-s16.mjs",
  "pipeline/scripts/phan-khu-s16-ma-can-that.mjs"];
// Lọc theo nút vùng bằng tham số: `region_node_id = $1`, `subzone_node_id IN ($1…)`, `region_node_id = ANY ($1…)`.
const MAU_LOC = /(region_node_id|subzone_node_id)\s*(=|IN)\s*(\$\d|ANY\s*\()/;

let db;
const N = {};
const KEY = `bld_${"0".repeat(22)}5959`;
const RULE = 5959;

before(async () => {
  db = new pg.Client({ connectionString: DB_URL });
  await db.connect();
  const nut = async (ten, type, parent, meta, slug = `da59d-${ten.toLowerCase()}`) => {
    N[ten] = (await db.query(
      `INSERT INTO asset_nodes (node_type, name, slug, parent_id, aliases, area_ids, dd_field, meta)
       VALUES ($1, $2, $3, $4, '{}', '{}', 'SubdivisionName', $5) RETURNING id::int AS id`, [type, `DA59D ${ten}`, slug, parent, meta])).rows[0].id;
  };
  // Dự án mang slug của danh bạ hai khu để bộ đọc ghép tin (ghep-tin-danh-muc-doc) nhận nó. DB trống từ migration: dùng lại nếu đã có.
  const co = (await db.query("SELECT id::int AS id FROM asset_nodes WHERE node_type = 'project' AND slug = $1", [KHU_SLUG.gp])).rows[0];
  if (co) N.P = co.id; else await nut("P", "project", null, {}, KHU_SLUG.gp);
  await nut("PK", "subzone", N.P, { s16_khu_ids: [khoaKhu("qd", "K1")] });
  await nut("C", "subzone", N.PK, { s09_cum: "S1" });
  // Nút đã nối vào PK (lượt nối của phan-khu-s16): kiemNoi đếm toà của nút giữ lại PK.
  await nut("M", "subzone", N.P, { nghi: true, noi: { rule_id: RULE, ve_nut: N.PK, khu_ids: [khoaKhu("qd", "K9")], cha_cu: N.P } });
  await db.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier)
                  VALUES ($1, $2, 'urn:onehub:upi:1:VN:VN-SG:' || $1, 'VN-SG', 'xac_minh')`, [KEY, N.P]);
  await db.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('da59d-s16', 'vn', 'S16', '{}'), ('da59d-s09', 'vn', 'S09', '{}')`);
  await db.query(`INSERT INTO stg_s16_khu (snapshot_id, du_an, khu_id, khu_ten) VALUES ('da59d-s16', 'qd', 'K1', 'K1')`);
  await db.query(`INSERT INTO stg_s16_toa (snapshot_id, du_an, khu_id, khu_nhan, toa_id, toa_ten) VALUES ('da59d-s16', 'qd', 'K1', 'K1', 't1', 't1')`);
  await db.query(`INSERT INTO stg_s09_item (snapshot_id, source_id, kind, payload) VALUES ('da59d-s09', 'p95', 'du-an', $1)`,
    [{ chiTiet: { meta: { code: "200" }, data: { id: "p95", insight_by_block: [{ id: "b1", block_code: "S1.01" }] } } }]);
  await db.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ma_nguon', 'qd/t1', 'S16'),
                  ($1, 'ma_nguon', 'p95/b1', 'S09'), ($1, 'ten', 'S1.01', 'S09')`, [KEY]);
  const v = (await db.query("SELECT region_node_id::int AS id FROM v_toa_nut_vung WHERE building_key = $1", [KEY])).rows[0];
  assert.equal(v?.id, N.C, "DA59-AC-8 fixture: toà phải ở cụm C dưới phân khu PK (view của hàng chưa áp?)");
});
after(async () => { await db?.end().catch(() => {}); });

test("DA59-AC-8/ma-tran tập bên đọc khai bằng tập lệnh dò của Đường đo", () => {
  const do_ = execFileSync("git", ["grep", "-l", "-E", "v_toa_nut_vung|offer_building", "--", "app/src", "data-api/src", "pipeline", "scripts"],
    { cwd: GOC, encoding: "utf8" }).split("\n").filter(Boolean)
    .filter((f) => !/\.test\.|\.itest\.|fixture|CLAUDE\.md|mappings\.yaml/.test(f)).sort();
  const khai = doc("_acceptance/danh-ba-hai-khu-thu-bac-cum-toa/ben-doc.txt").split("\n").map((s) => s.trim()).filter(Boolean).sort();
  const thua = do_.filter((f) => !khai.includes(f)), thieu = khai.filter((f) => !do_.includes(f));
  assert.deepEqual({ thua, thieu }, { thua: [], thieu: [] }, "DA59-AC-8/ma-tran: lệnh dò và ben-doc.txt lệch (thua = dò ra mà chưa khai)");
  for (const f of LOC) assert.ok(khai.includes(f), `DA59-AC-8/ma-tran: bên lọc ${f} không có trong ben-doc.txt`);
});

/** Rút một chuỗi SQL bọc backtick trong tệp, ngay sau mỏ neo. */
function rutSql(tep, neo) {
  const s = doc(tep);
  const i = s.indexOf(neo);
  assert.ok(i >= 0, `DA59-AC-8: không thấy «${neo}» trong ${tep}`);
  const a = s.indexOf("`", i), b = s.indexOf("`", a + 1);
  return s.slice(a + 1, b);
}
const khongTrebCha = (sql) => sql.replace(/IN \(SELECT id FROM (cay|con)\)/, () => "= $1");

test("DA59-AC-8/pipeline/phan-khu-s16.mjs kiemNoi không báo phân khu rỗng khi toà ở cụm con", async () => {
  const kq = await kiemNoi(db, { ruleId: RULE });
  assert.deepEqual(kq.loi.filter((l) => l.loai === "giu-rong"), [], "DA59-AC-8: pipeline/phan-khu-s16.mjs mất toà của cụm");
  const sql = rutSql("pipeline/phan-khu-s16.mjs", "const dem = async (id) => (await client.query(");
  assert.equal((await db.query(sql, [N.PK])).rows[0].n, 1, "DA59-AC-8: pipeline/phan-khu-s16.mjs mất toà của cụm");
  // Chiều đỏ: cùng câu nhưng lọc = $1 (không trèo cha) → 0 toà
  assert.equal((await db.query(khongTrebCha(sql), [N.PK])).rows[0].n, 0, "DA59-AC-8 chiều đỏ: câu không trèo cha vẫn thấy toà — phép đo không phân biệt");
});

test("DA59-AC-8/pipeline/scripts/phan-khu-s16-ma-can-that.mjs demToa đếm toà của cụm con", async () => {
  const sql = rutSql("pipeline/scripts/phan-khu-s16-ma-can-that.mjs", "const demToa = async (id) => (await c.query(");
  assert.equal((await db.query(sql, [N.PK])).rows[0].n, 1, "DA59-AC-8: pipeline/scripts/phan-khu-s16-ma-can-that.mjs mất toà của cụm");
});

test("DA59-AC-8/app/src/lib/ops/registry/du-an.ts cây dự án theo phân khu vẫn ra toà của cụm", async () => {
  const cte = rutSql("app/src/lib/ops/registry/du-an.ts", "const CTE_CON =");
  const sql = rutSql("app/src/lib/ops/registry/du-an.ts", "const SQL_TOA =").replace("${CTE_CON}", cte);
  const keys = (await db.query(sql, [N.PK])).rows.map((r) => r.building_key);
  assert.ok(keys.includes(KEY), "DA59-AC-8: app/src/lib/ops/registry/du-an.ts mất toà của cụm");
  const hong = (await db.query(khongTrebCha(sql), [N.PK])).rows.map((r) => r.building_key);
  assert.ok(!hong.includes(KEY), "DA59-AC-8 chiều đỏ: câu không trèo cha vẫn thấy toà — phép đo không phân biệt");
});

test("DA59-AC-8/pipeline/lib/ghep-tin-danh-muc-doc.mjs danh bạ dự án có toà của cụm, vùng = cụm", async () => {
  const { danhBa } = await docDauVao(db);
  const d = danhBa.get(String(N.P));
  assert.ok(d?.upi.has(KEY), "DA59-AC-8: pipeline/lib/ghep-tin-danh-muc-doc.mjs mất toà của cụm");
  assert.equal(d.vungCuaToa.get(KEY), String(N.C), "DA59-AC-8: pipeline/lib/ghep-tin-danh-muc-doc.mjs không xếp toà vào cụm");
});

test("DA59-AC-8/<tĩnh> bên đọc còn lại không lọc theo nút vùng bằng tham số", () => {
  const khai = doc("_acceptance/danh-ba-hai-khu-thu-bac-cum-toa/ben-doc.txt").split("\n").map((s) => s.trim()).filter(Boolean);
  const tinh = khai.filter((f) => !LOC.includes(f));
  const vi = tinh.filter((f) => MAU_LOC.test(doc(f)));
  assert.deepEqual(vi, [], "DA59-AC-8: bên đọc lọc theo nút vùng mà chưa có ca trên DB — thêm vào LOC và viết ca trèo cha");
  // Chiều đỏ: bản sao một bên đọc thêm lọc region_node_id = $1 → bị bắt
  assert.ok(MAU_LOC.test(`${doc(tinh[0])}\nSELECT 1 FROM v_toa_nut_vung WHERE region_node_id = $1`), "DA59-AC-8 chiều đỏ: mẫu lọc không bắt region_node_id = $1");
  assert.ok(tinh.length + LOC.length === khai.length && tinh.length > 0, "DA59-AC-8: ma trận rỗng");
});
