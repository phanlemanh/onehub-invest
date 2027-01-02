// tin-s03-ngung-rao.itest.mjs — GT22 (GT22-AC-1, GT22-AC-2, GT22-AC-4 ↔ _acceptance/tin-s03-ngung-rao/evals.yaml E1, E2, E4).
// Chạy trên DB trống dựng từ mọi migration của nhánh, không chạy trên DB dùng chung:
//   cd pipeline && bash ../db/db-thu.sh oneinvest_suite_gt22 --chay-trong node --test --test-concurrency=1 scripts/tin-s03-ngung-rao.itest.mjs
// Mỗi phép đo có chiều đỏ trên cùng dữ liệu: bản phá một chỗ phải đỏ với thông điệp ghim. Số, nhóm, mã tin đều bịa.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { chay } from "../trang-thai-chao.mjs";
import { SQL_420_DU_AN, SQL_424, SQL_425, xepHangGia } from "../xep-hang-gia.mjs";

// Hai bộ dựng dữ liệu hạng giá tự tạo DB trên máy chủ này: trỏ về đúng máy chủ của lượt, không về cổng mặc định 5433.
if (!process.env.DATABASE_URL) throw new Error("GT22: thiếu DATABASE_URL, chạy qua db/db-thu.sh");
process.env.DBV_PG_SERVER ??= process.env.DATABASE_URL.split("?")[0].replace(/\/[^/]*$/, "");
const da = await import("./gia-tot-du-an-fixture.itest.mjs"), toaFx = await import("./gia-tot-toa-fixture.itest.mjs");

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const sql085 = readFileSync(path.join(ROOT, "db/migrations/085_ngung_rao_khong_thay_lai.sql"), "utf8");
const sql192 = readFileSync(path.join(ROOT, "db/migrations/192_ngung_rao_chi_s03.sql"), "utf8");
/** Câu SQL ở bản gốc của vòng, trước khi biết tin ngừng rao. */
const BAN_GOC = "b77b045bf";
const sqlGoc = (tep) => execFileSync("git", ["show", `${BAN_GOC}:pipeline/sql/${tep}`], { cwd: ROOT, encoding: "utf8" });

const GIO = 3600e3, NGAY = 24 * GIO;
const MOC = Date.parse("2026-11-01T00:00:00.000Z");   // bài mới nhất của nhóm giả
const luc = (ms) => new Date(ms).toISOString();

let c;
before(async () => {
  if (!/\/oneinvest_suite_|\/oneinvest$/.test(new URL(process.env.DATABASE_URL).pathname)) throw new Error("GT22: chạy qua db/db-thu.sh");
  c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  const { rows: [r] } = await c.query("SELECT to_regproc('s03_quang_dut') IS NOT NULL AS co, (SELECT count(*)::int FROM sale_offer_records) AS n");
  assert.ok(r.co, "GT22: DB chưa áp 192");
  assert.equal(r.n, 0, "GT22: chỉ chạy trên DB trống (--chay-trong)");
});
after(async () => { await c?.end(); await da.donHet().catch(() => {}); await toaFx.donHet().catch(() => {}); });

/** Một ca trong giao dịch ROLLBACK; `sql` nạp đè lên hàm của 192 (chiều đỏ). */
async function ca(fn, { sql = null } = {}) {
  await c.query("BEGIN");
  try {
    await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('hanoi__gt22__1', 'hanoi', 'gt22', '{}'), ('hanoi__mock__1', 'hanoi', 'mock', '{}')`);
    if (sql) await c.query(sql);
    await fn();
  } finally { await c.query("ROLLBACK"); }
}
let dem = 0;
const bai = (nhom, ms, { id = `gt22-bai-${++dem}`, agent = null, snap = "hanoi__gt22__1" } = {}) => c.query(
  `INSERT INTO stg_zalo_posts (post_id, snapshot_id, agent_id, text, group_name, posted_at) VALUES ($1, $2, $3, 'chữ thử', $4, $5)`, [id, snap, agent, nhom, luc(ms)]).then(() => id);
/** Cả kênh có bài đều đặn từ `tu` tới `den`, cách nhau `buoc` giờ; luôn có một bài đúng ở `den`. */
const kenh = (tu, den, buoc = 5) => c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, group_name, posted_at)
  SELECT 'gt22-nen-' || $1::text || '-' || g::text, 'hanoi__gt22__1', 'chữ nền', 'nhóm nền', g
    FROM (SELECT generate_series($2::timestamptz, $3::timestamptz, make_interval(hours => $4)) UNION SELECT $3::timestamptz) x(g)`, [++dem, luc(tu), luc(den), buoc]);
/** Tin thấy cuối cách mốc `im`. Tin S03 nằm ở nhóm «nhóm tin», có bài từ trước quãng đang đo. */
async function tin(nguon, im) {
  const id = `gt22-${nguon}-${++dem}`;
  let osk = id, post = [];
  if (nguon === "S03") { post = [await bai("nhóm tin", MOC - 60 * NGAY)]; osk = post[0]; }
  if (nguon === "S06") {
    osk = String(9_000_000_000 + dem);
    await c.query(`INSERT INTO stg_chotot_ads (list_id, region_v2, city_code, category, ad_type, payload, snapshot_id, captured_at)
      VALUES ($1, 99922, 'gt22', 1000, 's', '{}'::jsonb, 'hanoi__gt22__1', $2)`, [osk, luc(MOC - im)]);
  }
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, price_vnd, source, originating_system_key, post_ids, first_seen, last_seen)
    VALUES ($1, 'sale', 2000000000, $2, $3, $4, $5, $5)`, [id, nguon, osk, post, luc(MOC - im)]);
  return id;
}
const trangThai = async (id) => (await c.query("SELECT offer_status AS s FROM sale_offer_records WHERE offer_id = $1", [id])).rows[0].s;
const soLuat = async (id) => (await c.query("SELECT count(*)::int AS n FROM field_assertions WHERE rule_id = 'khong-thay-lai:' || $1", [id])).rows[0].n;
const quangDut = async () => (await c.query("SELECT tu, den FROM s03_quang_dut() ORDER BY tu")).rows.map((r) => [r.tu.getTime(), r.den.getTime()]);

// ---- AC-1: 21 ngày, chỉ S03 ----
async function kiemAC1() {
  await kenh(MOC - 60 * NGAY, MOC);
  await bai("nhóm tin", MOC);
  const qua = await tin("S03", 21 * NGAY + GIO), dung = await tin("S03", 21 * NGAY);
  // S05, S06 im 40 ngày trong khi nguồn vẫn có tin mới ở mốc: đúng điều kiện mà 085 cho ngừng rao.
  const s05 = await tin("S05", 40 * NGAY), s06 = await tin("S06", 40 * NGAY);
  await tin("S05", 0); await tin("S06", 0);
  const kq = await chay(c);
  assert.equal(await trangThai(s06), "active", "GT22-AC-1 tin S06 bị ngừng rao");
  assert.equal(await trangThai(s05), "active", "GT22-AC-1 tin S05 bị ngừng rao");
  assert.deepEqual([await soLuat(s05), await soLuat(s06)], [0, 0], "GT22-AC-1 tin S05, S06 có phát biểu của luật");
  assert.equal(await trangThai(qua), "withdrawn", "GT22-AC-1 tin S03 im 21 ngày 1 giờ phải ngừng rao");
  assert.equal(await trangThai(dung), "active", "GT22-AC-1 tin S03 im đúng 21 ngày phải còn đang rao");
  assert.deepEqual(kq.luat.theoNguon, { S03: 1, S05: 0, S06: 0 }, "GT22-AC-1 dòng đếm của bước trạng thái lệch");
}
test("GT22-AC-1 luật 21 ngày chỉ áp cho S03; chỉ có 085 thì đỏ", async () => {
  await ca(kiemAC1);
  await assert.rejects(ca(kiemAC1, { sql: sql085 }), /GT22-AC-1 tin S06 bị ngừng rao/);
});

// ---- AC-2: không tính ngày kênh đứt ----
const PHEP_TRU = sql192.match(/\n {5}AND \(r\.source <> 'S03'[\s\S]*?d\.tu < x\.moc\)\)/)?.[0];
async function kiemDut5Ngay() {
  await kenh(MOC - 60 * NGAY, MOC - 15 * NGAY); await kenh(MOC - 10 * NGAY, MOC);
  await bai("nhóm tin", MOC);
  // Bài không đi qua kênh S03 nằm giữa quãng đứt: không được lấp quãng ấy.
  await bai("nhóm nền", MOC - 13 * NGAY, { agent: "apify-facebook" });
  await bai("nhóm nền", MOC - 12 * NGAY, { snap: "hanoi__mock__1" });
  await bai("nhóm nền", MOC - 11 * NGAY, { agent: "e2e-1" });
  assert.deepEqual(await quangDut(), [[MOC - 15 * NGAY, MOC - 10 * NGAY]], "GT22-AC-2 quãng đứt 5 ngày sai hai đầu");
  const im25 = await tin("S03", 25 * NGAY), im26 = await tin("S03", 26 * NGAY), im27 = await tin("S03", 27 * NGAY);
  await chay(c);
  assert.equal(await trangThai(im25), "active", "GT22-AC-2 tin bị ngừng rao vì ngày kênh đứt");
  assert.equal(await trangThai(im26), "active", "GT22-AC-2 im đúng 21 ngày cộng 5 ngày đứt phải còn đang rao");
  assert.equal(await trangThai(im27), "withdrawn", "GT22-AC-2 tin im 27 ngày, kênh đứt 5 ngày phải ngừng rao");
}
test("GT22-AC-2 kênh đứt 5 ngày: im 25 ngày còn rao, im 27 ngày ngừng; bỏ phép trừ thì đỏ", async () => {
  await ca(kiemDut5Ngay);
  assert.ok(PHEP_TRU, "chiều đỏ: 192 không còn vế trừ quãng đứt ở chỗ cũ, sửa ca theo migration");
  await assert.rejects(ca(kiemDut5Ngay, { sql: sql192.replace(PHEP_TRU, "") }), /GT22-AC-2 tin bị ngừng rao vì ngày kênh đứt/);
});
test("GT22-AC-2 biên 6 giờ: cách 13,5 phút hay 5 giờ 59 phút không phải đứt, 6 giờ thì phải", async () => {
  for (const [cach, laDut] of [[13.5 * 60e3, false], [6 * GIO - 60e3, false], [6 * GIO, true]]) {
    await ca(async () => {
      await kenh(MOC - 60 * NGAY, MOC - 10 * NGAY); await kenh(MOC - 10 * NGAY + cach, MOC);
      await bai("nhóm tin", MOC);
      assert.equal((await quangDut()).length, laDut ? 1 : 0, `GT22-AC-2 hai bài cách ${cach / 60e3} phút: đếm quãng đứt sai`);
      const id = await tin("S03", 21 * NGAY + 3 * GIO);
      await chay(c);
      assert.equal(await trangThai(id), laDut ? "active" : "withdrawn", `GT22-AC-2 hai bài cách ${cach / 60e3} phút: trạng thái sai`);
    });
  }
});
test("GT22-AC-2 ba tuần đêm nào cũng vắng bài 5 giờ: ngưỡng không trôi", async () => {
  await ca(async () => {
    await kenh(MOC - 60 * NGAY, MOC - 24 * NGAY);
    // Mỗi ngày có bài từ giờ 5 tới giờ 24, đêm vắng đúng 5 giờ.
    for (let d = 24; d > 0; d--) await kenh(MOC - d * NGAY + 5 * GIO, MOC - (d - 1) * NGAY, 1);
    await bai("nhóm tin", MOC);
    assert.deepEqual(await quangDut(), [], "GT22-AC-2 đêm vắng bài bị tính là kênh đứt");
    const id = await tin("S03", 21 * NGAY + GIO);
    await chay(c);
    assert.equal(await trangThai(id), "withdrawn", "GT22-AC-2 đêm vắng bài làm ngưỡng trôi");
  });
});
test("GT22-AC-2 quãng đứt chỉ giao một phần với quãng im: trừ đúng phần giao", async () => {
  // Đứt từ ngày −30 tới −25; tin im 25,5 ngày chỉ giao 0,5 ngày → ngưỡng 21,5 → ngừng. Trừ cả 5 ngày thì sai thành còn rao.
  await ca(async () => {
    await kenh(MOC - 60 * NGAY, MOC - 30 * NGAY); await kenh(MOC - 25 * NGAY, MOC);
    await bai("nhóm tin", MOC);
    const id = await tin("S03", 25.5 * NGAY);
    await chay(c);
    assert.equal(await trangThai(id), "withdrawn", "GT22-AC-2 trừ quá phần giao");
  });
  // Đứt từ ngày −24 tới −20; tin im 22 ngày giao 2 ngày → ngưỡng 23 → còn rao. Bỏ quãng giao dở thì sai thành ngừng.
  await ca(async () => {
    await kenh(MOC - 60 * NGAY, MOC - 24 * NGAY); await kenh(MOC - 20 * NGAY, MOC);
    await bai("nhóm tin", MOC);
    const id = await tin("S03", 22 * NGAY);
    await chay(c);
    assert.equal(await trangThai(id), "active", "GT22-AC-2 bỏ sót quãng đứt giao dở");
  });
});

// ---- AC-4: bốn câu chấm hạng bỏ tin ngừng rao ----
const M = da.M, IM = { log: () => {} };
const CHO_TIN_CU = ["computed_at", "run_id", "same_home_group"];
const bang = async (db, ten, boi = []) => (await db.query(`SELECT * FROM ${ten} t WHERE NOT (t.offer_id = ANY($1)) ORDER BY t.offer_id`, [boi])).rows
  .map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !CHO_TIN_CU.includes(k))));
const dai = async (db) => (await db.query("SELECT * FROM project_area_band ORDER BY project_node_id, bedrooms")).rows
  .map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !CHO_TIN_CU.includes(k))));
const ngung = (db, ids) => db.query("UPDATE sale_offer_records SET offer_status = 'withdrawn' WHERE offer_id = ANY($1)", [ids]);
const boHan = (db, ids) => db.query("UPDATE sale_offer_records SET retired_at = now(), retired_reason = 'doi_khoa' WHERE offer_id = ANY($1)", [ids]);

/** Lỗi của bảng hạng chính: tin ngừng rao phải có lý do và trống mọi số hạng. */
async function loiHang(db, cau, ids) {
  const { rows } = await db.query("SELECT offer_id, ly_do, cap, n, hang_pct, duoi_trung_vi_pct, nhan, same_home_group FROM offer_price_rank WHERE offer_id = ANY($1)", [ids]);
  const loi = rows.length === ids.length ? [] : [`GT22-AC-4 ${cau}: ${rows.length}/${ids.length} tin ngừng rao có dòng`];
  for (const r of rows) {
    if (r.ly_do !== "ngung-rao") loi.push(`GT22-AC-4 ${cau}: ${r.offer_id} lý do «${r.ly_do}»`);
    if ([r.cap, r.n, r.hang_pct, r.duoi_trung_vi_pct, r.nhan, r.same_home_group].some((x) => x !== null)) loi.push(`GT22-AC-4 ${cau}: ${r.offer_id} còn hạng`);
  }
  return loi;
}
const loiKhongDong = async (db, cau, ten, ids) => {
  const { rows } = await db.query(`SELECT offer_id FROM ${ten} WHERE offer_id = ANY($1) ORDER BY 1`, [ids]);
  return rows.map((r) => `GT22-AC-4 ${cau}: ${r.offer_id} còn dòng ở ${ten}`);
};
const loiLech = (cau, co, muon) => { try { assert.deepEqual(co, muon); return []; } catch (e) { return [`GT22-AC-4 ${cau}: số của tin còn rao lệch: ${String(e.message).slice(0, 300)}`]; } };
const nem = (loi) => { if (loi.length) throw new Error(loi.join("\n")); };

test("GT22-AC-4 420 (chỉ cấp phường): tin ngừng rao không hạng, tin còn rao như kho đã bỏ tin ấy; bản gốc thì đỏ", async () => {
  await da.dungMau();
  const db = await da.dbCa({ view: false });
  const ids = ["n-re", "n-dat", "n-can", "n-loai"];
  for (let i = 0; i < 14; i++) await da.tin(db, { id: `s-${String(i).padStart(2, "0")}`, m2: 60, pn: 2, perm2: (50 + i) * M });
  await da.tin(db, { id: "n-re", m2: 60, pn: 2, perm2: 30 * M });
  await da.tin(db, { id: "n-dat", m2: 60, pn: 2, perm2: 90 * M });
  await da.tin(db, { id: "n-loai", loai: null, phuong: null, m2: 60, pn: 2, perm2: 50 * M });   // vừa ngừng rao vừa thiếu loại, phường
  await da.tin(db, { id: "n-can", m2: 60, pn: 2, perm2: 35 * M });                              // thấy sau cùng trong căn của s-00
  await da.can(db, ["s-00", "n-can"]);
  await ngung(db, ids);
  const kiem = async (o = {}) => {
    await xepHangGia(db, { ...IM, ...o });
    const loi = await loiHang(db, "420", ids), con = await bang(db, "offer_price_rank", ids);
    await db.query("BEGIN");
    try {
      await boHan(db, ids);
      await xepHangGia(db, { ...IM, savepoint: true });
      loi.push(...loiLech("420", con, await bang(db, "offer_price_rank")));
    } finally { await db.query("ROLLBACK"); }
    assert.ok(con.filter((r) => r.hang_pct !== null).length === 14, "GT22-AC-4 420 mù: không đủ 14 tin có hạng");
    nem(loi);
  };
  await kiem();
  await assert.rejects(kiem({ sql: sqlGoc("420_price_rank.sql") }), /GT22-AC-4 420:/);
});

test("GT22-AC-4 422, 425: cấp dự án và khoảng giá bỏ tin ngừng rao, dải diện tích giữ nguyên; bản gốc từng câu thì đỏ", async () => {
  const db = await da.dbCa();
  const d = await da.duAn(db, { ten: "Khu thử GT22" }), dThue = await da.duAn(db, { ten: "Khu thuê GT22" });
  const ids = ["n-0", "n-1", "n-2", "n-thue", "n-ban-thieu"];
  // Dự án một: 22 tin bán 2PN có m², hai tin ngừng rao rẻ nhất.
  for (let i = 0; i < 20; i++) await da.tin(db, { id: `s-${String(i).padStart(2, "0")}`, duAn: d, m2: 55 + i, pn: 2, perm2: (50 + i / 2) * M });
  await da.tin(db, { id: "n-0", duAn: d, m2: 50, pn: 2, perm2: 35 * M });
  await da.tin(db, { id: "n-1", duAn: d, m2: 90, pn: 2, perm2: 36 * M });
  // Dự án hai: đúng 10 mẫu diện tích, ba mẫu của tin ngừng rao (hai tin bán 3PN và n-2) — bỏ chúng khỏi dải thì dải mất.
  for (let i = 0; i < 7; i++) await da.tin(db, { id: `t-${i}`, duAn: dThue, kind: "rent_lt", m2: 70 + i, pn: 3, perm2: 200_000 });
  for (const [id, m2] of [["n-2", 95], ["n-3", 96], ["n-4", 97]]) { await da.tin(db, { id, duAn: dThue, kind: "rent_lt", m2, pn: 3, perm2: 150_000 }); if (!ids.includes(id)) ids.push(id); }
  // Tin thiếu m²: một còn rao, một ngừng rao, ở cả bán lẫn thuê.
  await da.tin(db, { id: "s-thue", duAn: dThue, kind: "rent_lt", pn: 3, gia: 15 * M });
  await da.tin(db, { id: "n-thue", duAn: dThue, kind: "rent_lt", pn: 3, gia: 14 * M });
  await da.tin(db, { id: "s-ban-thieu", duAn: d, pn: 2, gia: 3_000 * M });
  await da.tin(db, { id: "n-ban-thieu", duAn: d, pn: 2, gia: 2_900 * M });
  await xepHangGia(db, IM);
  const daiTruoc = await dai(db);
  assert.equal(daiTruoc.find((r) => Number(r.project_node_id) === dThue && r.bedrooms === 3)?.n, 10, "GT22-AC-4 421 mù: dự án hai không có dải đúng 10 mẫu");
  assert.equal((await loiKhongDong(db, "425", "offer_inferred_price_range", ["n-thue", "n-ban-thieu"])).length, 2, "GT22-AC-4 425 mù: tin thiếu m² chưa từng có khoảng giá");
  await ngung(db, ids);
  const kiem = async (o = {}) => {
    await xepHangGia(db, { ...IM, ...o });
    const loi = [...await loiHang(db, "422", ids), ...loiLech("421 dải", await dai(db), daiTruoc), ...await loiKhongDong(db, "425", "offer_inferred_price_range", ids)];
    const hang = await bang(db, "offer_price_rank", ids), khoang = await bang(db, "offer_inferred_price_range", ids);
    await db.query("BEGIN");
    try {
      // Kho đã bỏ hẳn tin ngừng rao, bảng dải giữ nguyên: chạy lại đúng hai câu của nhánh, không chạy 421.
      await boHan(db, ids);
      await db.query("DELETE FROM offer_price_rank"); await db.query("DELETE FROM offer_inferred_price_range");
      await db.query(SQL_420_DU_AN, ["gt22-muon", "[]"]);
      await db.query(SQL_425, ["gt22-muon", 0.9, 30]);
      loi.push(...loiLech("422", hang, await bang(db, "offer_price_rank")), ...loiLech("425", khoang, await bang(db, "offer_inferred_price_range")));
    } finally { await db.query("ROLLBACK"); }
    assert.ok(hang.some((r) => r.cap === "du_an" && r.hang_pct !== null) && khoang.length === 2, "GT22-AC-4 422, 425 mù: thiếu tin còn rao có hạng dự án hay khoảng giá");
    nem(loi);
  };
  await kiem();
  await assert.rejects(kiem({ sql: sqlGoc("422_price_rank_du_an.sql") }), /GT22-AC-4 422:/);
  await assert.rejects(kiem({ sql425: sqlGoc("425_khoang_gia_suy_ra.sql") }), /^Error: GT22-AC-4 425:/);
});

test("GT22-AC-4 424: hạng toà và phân khu bỏ tin ngừng rao; bản gốc thì đỏ", async () => {
  await toaFx.dungMau();
  const db = await toaFx.dbCa();
  const pk = await toaFx.nut(db, { loai: "subzone", cha: await toaFx.nut(db) }), toa = await toaFx.toa(db, pk);
  const ids = ["n-0", "n-1"];
  for (let i = 0; i < 15; i++) await toaFx.tin(db, { id: `s-${String(i).padStart(2, "0")}`, toa, m2: 60, pn: 2, perm2: (50 + i) * M });
  await toaFx.tin(db, { id: "n-0", toa, m2: 60, pn: 2, perm2: 30 * M });
  await toaFx.tin(db, { id: "n-1", toa, m2: 60, pn: 2, perm2: 31 * M });
  await xepHangGia(db, IM);
  assert.equal((await loiKhongDong(db, "424", "offer_price_rank_toa", ids)).length, 2, "GT22-AC-4 424 mù: hai tin chưa từng có hạng toà");
  await ngung(db, ids);
  const kiem = async (o = {}) => {
    await xepHangGia(db, { ...IM, ...o });
    const loi = await loiKhongDong(db, "424", "offer_price_rank_toa", ids), con = await bang(db, "offer_price_rank_toa", ids);
    await db.query("BEGIN");
    try {
      await boHan(db, ids);
      await db.query("DELETE FROM offer_price_rank_toa");
      await db.query(SQL_424, ["gt22-muon", "[]"]);
      loi.push(...loiLech("424", con, await bang(db, "offer_price_rank_toa")));
    } finally { await db.query("ROLLBACK"); }
    assert.equal(con.filter((r) => r.cap === "toa" && r.hang_pct !== null).length, 15, "GT22-AC-4 424 mù: không đủ 15 tin có hạng toà");
    nem(loi);
  };
  await kiem();
  await assert.rejects(kiem({ sql424: sqlGoc("424_offer-price-rank-toa.sql") }), /GT22-AC-4 424:/);
});
