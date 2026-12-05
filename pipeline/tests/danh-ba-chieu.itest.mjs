// danh-ba-chieu.itest.mjs — DN4 danh-ba-len-cloud E4 (AC-4): hai bảng chiếu lên cloud — toa_nut_vung (view v_toa_nut_vung trừ toà L4)
// và registry_catalog_counts (số đếm danh mục dự án đã nạp theo nút, bốn cột). project_attributes (E5, AC-5) chờ DA15 gộp main.
// Chạy: bash db/db-thu.sh oneinvest_suite_dn4c --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-chieu.itest.mjs
// DB của riêng lượt (chép máy thu, bỏ khi lệnh dừng) + migration 167. Sync chạy lượt khô thật (`syncOnce({ kho: true })`, không lời gọi
// cloud). Số đếm danh mục so với phép đếm VIẾT LẠI bằng JS trên dòng thô của cùng DB — không đọc câu của sync. Ca «thiếu quan hệ» đổi
// tên một view trong DB lượt rồi trả lại.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import pg from "pg";
import { docSourceNameEntries } from "../lib/source-name-entries.mjs";
import { BANG_CHIEU, BANG_TUY_CHON, CATCHUP_DN4, CHIEU_COT, FILL, KHOA_VIEW, LEAK_CHECKS, RENAME, localTypes, syncOnce } from "../sync-cloud.mjs";

const DB = process.env.DATABASE_URL;
const coDb = { skip: DB ? false : "thiếu DATABASE_URL — chạy qua db/db-thu.sh oneinvest_suite_dn4c --chay" };
const MIG167 = readFileSync(new URL("../../db/migrations/167_v_toa_l4.sql", import.meta.url), "utf8");
const CHIEU = ["v_toa_nut_vung", "registry_catalog_counts"];
const COT_DEM = ["node_id", "source", "n", "as_of"];

let c, entries;
before(async () => {
  if (!DB) return;
  c = new pg.Client({ connectionString: DB, types: localTypes });
  await c.connect();
  const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
  if (!/^oneinvest_suite_/.test(db)) throw new Error(`DATABASE_URL trỏ ${db} — chỉ chạy trên DB của riêng lượt oneinvest_suite_* (db/db-thu.sh)`);
  await c.query(MIG167);
  entries = await docSourceNameEntries(c);
});
after(async () => { await c?.end(); });

const dong = (data, ct) => (data.get(ct) ?? []).map((j) => (typeof j === "string" ? JSON.parse(j) : j));
async function luotKho(opts = {}) {
  const log = [];
  const r = await syncOnce({ local: c, exec: async () => { throw new Error("lượt khô gọi cloud"); }, log: (x) => log.push(String(x)), kho: true,
    fill: CHIEU, kieu: "tron", so: { trangThai: "rong", bang: new Map() }, sourceEntries: entries, ...opts });
  return { ...r, log };
}
/** Cột của bảng đếm ngoài bốn cột cho phép: ["registry_catalog_counts.<cột>"]. */
export function cotLa(rows, choPhep = COT_DEM) {
  return [...new Set(rows.flatMap((r) => Object.keys(r)))].filter((k) => !choPhep.includes(k)).map((k) => `registry_catalog_counts.${k}`).sort();
}
const khoaDem = (r) => `${r.node_id}|${r.source}`;

/** Phép đếm độc lập: đọc dòng thô, gán nút và đếm bằng JS theo đặc tả của hợp đồng (AC-4), không dùng câu của sync. */
async function demDocLap() {
  const pl = (await c.query("SELECT source, source_project_id, asset_node_id, status FROM project_links WHERE source IN ('S08', 'S09')")).rows;
  const l8 = (await c.query("SELECT project_id, asset_node_id, status FROM s08_project_links")).rows;
  const nut = (nguon, ma, phu = []) => {
    const a = pl.filter((r) => r.source === nguon && r.source_project_id === ma);
    const noi = a.find((r) => r.status === "noi") ?? phu.find((r) => r.status === "noi");
    if (noi) return String(noi.asset_node_id);
    return a.length || phu.length ? "0" : "-1";
  };
  const dem = new Map();
  const cong = (node, source, k = 1) => dem.set(`${node}|${source}`, (dem.get(`${node}|${source}`) ?? 0) + k);
  for (const { project_id } of (await c.query("SELECT DISTINCT project_id FROM stg_s08_project")).rows) {
    cong(nut("S08", project_id, l8.filter((r) => r.project_id === project_id)), "S08");
  }
  for (const { project_id } of (await c.query("SELECT project_id FROM v_s09_du_an_moi")).rows) cong(nut("S09", project_id), "S09");
  const quy = new Map();
  for (const r of (await c.query("SELECT du_an_id, gia_ban_min, gia_ban_max FROM v_s09_db_quy_can")).rows) {
    const q = quy.get(r.du_an_id) ?? quy.set(r.du_an_id, { can: 0, coGia: 0 }).get(r.du_an_id);
    q.can += 1;
    if (r.gia_ban_min != null || r.gia_ban_max != null) q.coGia += 1;
  }
  for (const [duAn, q] of quy) {
    const n = nut("S09", duAn);
    cong(n, "S09-quy-du-an");
    cong(n, "S09-quy-can", q.can);
    cong(n, "S09-quy-co-gia", q.coGia);
  }
  return dem;
}

test("DN4-AC-4/khai-bao: hai bảng chiếu trong FILL, tên cloud, chờ DDL DN4, khoá, leakGate không đổi", () => {
  for (const t of CHIEU) {
    assert.ok(FILL.includes(t), `FILL thiếu ${t}`);
    assert.equal(BANG_TUY_CHON.get(RENAME(t)), CATCHUP_DN4, `${t}: phải chờ DDL DN4`);
  }
  assert.equal(RENAME("v_toa_nut_vung"), "toa_nut_vung");
  assert.equal(RENAME("registry_catalog_counts"), "registry_catalog_counts");
  assert.deepEqual(KHOA_VIEW.toa_nut_vung, ["building_key"]);
  assert.deepEqual(KHOA_VIEW.registry_catalog_counts, ["node_id", "source"]);
  assert.deepEqual(CHIEU_COT.registry_catalog_counts, COT_DEM);
  assert.ok(LEAK_CHECKS.includes("v_toa_nut_vung"), "cloud vẫn không được có bảng tên v_toa_nut_vung");
  assert.ok(!FILL.map(RENAME).includes("v_toa_nut_vung"), "view máy thu không lên cloud dưới tên v_*");
  assert.doesNotMatch(BANG_CHIEU.registry_catalog_counts, /SELECT\s+\*|project_name|data\s*->>|ma_can|gia_ban_min\s+AS/i,
    "câu chiếu không được lấy cột dòng thô");
});

test("DN4-AC-4/toa-nut-vung: payload bằng view trừ L4, hai chiều", coDb, async () => {
  const { data } = await luotKho();
  const gui = dong(data, "toa_nut_vung");
  const l4 = new Set((await c.query("SELECT building_key FROM v_toa_l4")).rows.map((r) => r.building_key));
  assert.ok(l4.size > 0, "tiền đề: DB lượt có toà L4");
  const cot = (await c.query("SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'v_toa_nut_vung' ORDER BY ordinal_position")).rows.map((r) => r.column_name);
  const view = (await c.query(`SELECT ${cot.join(", ")} FROM v_toa_nut_vung`)).rows;
  const chuan = (r) => JSON.stringify(cot.map((k) => (r[k] == null ? null : String(r[k]))));
  const ky = new Set(view.filter((r) => !l4.has(r.building_key)).map(chuan));
  const ra = new Set(gui.map(chuan));
  assert.ok(ky.size > 0, "tiền đề: view có toà thường");
  assert.deepEqual([...ra].filter((x) => !ky.has(x)).length, 0, "payload có dòng ngoài view trừ L4");
  assert.deepEqual([...ky].filter((x) => !ra.has(x)).length, 0, "view trừ L4 có dòng không lên payload");
  assert.equal(gui.filter((r) => l4.has(r.building_key)).length, 0, "toà L4 lên payload");
  assert.deepEqual(Object.keys(gui[0]).sort(), [...cot].sort(), "cột payload phải đúng cột của view");
});

test("DN4-AC-4/dem-danh-muc: payload bằng phép đếm độc lập, đúng bốn cột", coDb, async () => {
  const { data } = await luotKho();
  const gui = dong(data, "registry_catalog_counts");
  assert.deepEqual(cotLa(gui), [], "bảng đếm có cột ngoài bốn cột");
  const ky = await demDocLap();
  assert.ok([...ky.keys()].some((k) => k.endsWith("|S08")) && [...ky.keys()].some((k) => k.endsWith("|S09-quy-can")), "tiền đề: DB lượt có danh mục S08 và quỹ S09");
  const ra = new Map(gui.map((r) => [khoaDem(r), r.n]));
  assert.equal(ra.size, gui.length, "khoá (node_id, source) trùng trong payload");
  const lech = [...new Set([...ky.keys(), ...ra.keys()])].filter((k) => (ky.get(k) ?? 0) !== (ra.get(k) ?? 0) && (ky.get(k) ?? 0) + (ra.get(k) ?? 0) > 0);
  assert.deepEqual(lech, [], "số đếm lệch phép đếm độc lập");
  const homNay = (await c.query("SELECT current_date::text AS d")).rows[0].d;
  assert.ok(gui.every((r) => String(r.as_of).startsWith(homNay)), "as_of phải là ngày đọc");
});

test("DN4-AC-4/do: thêm cột tên dự án nguồn vào câu chiếu → ca nêu cột lạ", coDb, async () => {
  const sql = BANG_CHIEU.registry_catalog_counts;
  const cot = CHIEU_COT.registry_catalog_counts;
  try {
    BANG_CHIEU.registry_catalog_counts = `SELECT x.*, 'du an mau'::text AS ten_du_an FROM (${sql}) x`;
    CHIEU_COT.registry_catalog_counts = [...cot, "ten_du_an"];
    const { data } = await luotKho();
    assert.deepEqual(cotLa(dong(data, "registry_catalog_counts")), ["registry_catalog_counts.ten_du_an"]);
  } finally {
    BANG_CHIEU.registry_catalog_counts = sql;
    CHIEU_COT.registry_catalog_counts = cot;
  }
});

test("DN4-AC-4/thieu-quan-he: máy thu thiếu view quỹ S09 → bỏ đúng bảng đếm với một dòng, toa_nut_vung vẫn lên", coDb, async () => {
  await c.query("ALTER VIEW v_s09_db_quy_can RENAME TO v_s09_db_quy_can_dn4tam");
  try {
    const { data, log } = await luotKho();
    assert.equal(data.has("registry_catalog_counts"), false, "bảng đếm vẫn được đọc khi thiếu quan hệ");
    assert.equal(log.filter((l) => l.includes("bỏ qua registry_catalog_counts — máy thu thiếu v_s09_db_quy_can")).length, 1, log.join(" | "));
    assert.ok(dong(data, "toa_nut_vung").length > 0, "bảng chiếu khác vẫn phải lên");
  } finally {
    await c.query("ALTER VIEW v_s09_db_quy_can_dn4tam RENAME TO v_s09_db_quy_can");
  }
});
