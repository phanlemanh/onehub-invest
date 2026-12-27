// deals-nhom-cung-can.test.tsx — GT19 gia-tot-khong-lap-can AC-6, AC-9, AC-10: nhóm tin S03 cùng căn là MỘT dòng, và mọi con số của màn
// (tổng, tab, ô lọc, cây vị trí, «Căn cùng tiêu chí», trang của căn, danh sách dự án, tab xác minh, danh sách theo toà) đếm nó là một căn.
// DB thử trắng dựng từ migration của nhánh; mã nhóm do chính xepHangGia ghi từ chữ bài bịa. Số bịa, không tên nguồn thật.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type pg from "pg";

import { chuSoTin, type TabTrang, type ThamSoDeal } from "../src/lib/deals-chi-tiet";

const ngoai = (rel: string) => import(pathToFileURL(join(import.meta.dirname, rel)).href);
process.env.DATABASE_URL ??= "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_gt19_khong_dung";
type Deals = typeof import("../src/lib/deals");
type Toa = typeof import("../src/lib/deals-toa");
let fx: Record<string, (...a: unknown[]) => Promise<unknown>>;
let xep: (c: pg.Client, o?: object) => Promise<unknown>;
let deals: Deals, toa: Toa, pool: typeof import("../src/lib/db").pool, c: pg.Client;
const M = 1_000_000, TINH = "vn-gt19-tinh", W = "vn-gt19-a1", TOA = "bld_0000000000000000000000GT19";
let duAn: string;
const TS = (p: Partial<ThamSoDeal> = {}): ThamSoDeal => ({ location: null, project: null, type: null, kind: "sale", tab: "all", page: 1, size: 100 as ThamSoDeal["size"], ...p });

const chuRieng = (id: string) => Array.from({ length: 12 }, (_, i) => `${id}tu${i}`).join(" ");
before(async () => {
  fx = await ngoai("../../pipeline/scripts/gia-tot-du-an-fixture.itest.mjs");
  xep = (await ngoai("../../pipeline/xep-hang-gia.mjs")).xepHangGia;
  deals = await import("../src/lib/deals");
  toa = await import("../src/lib/deals-toa");
  pool = (await import("../src/lib/db")).pool;
  await fx.dungMau();
  c = (await fx.dbCa()) as pg.Client;
  // Mọi câu đọc của app đi vào DB của ca.
  pool.query = ((...a: unknown[]) => (c.query as (...x: unknown[]) => unknown)(...a)) as typeof pool.query;
  await c.query("SET jit = off");
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', 'Tỉnh thử', 'vn'), ($2, $1, 'submarket', 'a1', 'vn')`, [TINH, W]);
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('gt19-snap', 'vn', 'gt19-thu', '{}'::jsonb)`);
  const d = await fx.duAn(c, { ten: "Khu thử GT19" });
  duAn = String(d);
  const tin = (id: string, perm2: number) => fx.tin(c, { id, duAn: d, phuong: W, m2: 60, pn: 2, perm2: perm2 * M });
  for (let i = 0; i < 40; i++) await tin(`nen-${String(i).padStart(2, "0")}`, 50 + i / 2);
  // Nhóm ba tin hai người; g2 chèn sau cùng nên là tin thấy sau cùng, khác tin mã nhỏ nhất (g1). «le» đứng một mình.
  for (const [id, chu, nguoi, gia] of [["g3", "Mã Z12345", "tk-1", 40], ["g1", "căn góc #Z12345", "tk-2", 40.5], ["g2", "Z12345", "tk-1", 40], ["le", "", "tk-3", 41]] as const) {
    await tin(id, gia);
    await c.query(`UPDATE sale_offer_records SET seller_ref = $2, direction_faces = 'east', furnished = 'noi_that_day_du' WHERE offer_id = $1`, [id, nguoi]);
    await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, group_name, sender_id, posted_at) VALUES ($1 || '-b0', 'gt19-snap', $2, 'nhóm thử', $3, now())`, [id, `${chu} ${chuRieng(id)}`, nguoi]);
  }
  for (const id of ["s06a", "s06b"]) await fx.tinS06(c, { id, duAn: d, phuong: W, m2: 60, pn: 2, perm2: 40 * M });
  await fx.can(c, ["s06a", "s06b"]);
  await xep(c, { log: () => {} });
  const { rows } = await c.query(`SELECT offer_id, same_home_group AS g FROM offer_price_rank WHERE same_home_group IS NOT NULL ORDER BY 1`);
  assert.deepEqual(rows, ["g1", "g2", "g3"].map((offer_id) => ({ offer_id, g: "g1" })), "fixture mù: nhóm chưa hình thành");
  await c.query(`INSERT INTO offer_price_rank_toa (offer_id, kind, property_type, bedrooms, thuoc, gia_tri, cap, nut, building_key, n, trung_vi, p20, hang_pct, duoi_trung_vi_pct, nhan, run_id)
    SELECT offer_id, kind, property_type, bedrooms, thuoc, gia_tri, 'toa', $1, $1, 40, trung_vi, p20, hang_pct, duoi_trung_vi_pct, 'gia-tot', 'thu' FROM offer_price_rank WHERE offer_id = ANY($2)`, [TOA, ["g1", "g2", "g3", "le"]]);
});
after(async () => { await fx.donHet(); await pool.end().catch(() => {}); });

/** Số căn kỳ vọng, đếm từ bảng, không qua mã của app: tin bán có nhãn, `gom` thì nhóm ba tin và căn S06 hai tin mỗi thứ là một. */
async function soCan(gom: boolean, them = "true"): Promise<number> {
  const { rows } = await c.query(`SELECT count(DISTINCT CASE WHEN o.offer_id IN ('s06a', 's06b') THEN 's06' WHEN $1 AND o.offer_id IN ('g1', 'g2', 'g3') THEN 'nhom' ELSE o.offer_id END)::int AS n
    FROM offer_price_rank h JOIN sale_offers o USING (offer_id) WHERE h.kind = 'sale' AND h.nhan IS NOT NULL AND h.duoi_trung_vi_pct BETWEEN 5 AND 50 AND ${them}`, [gom]);
  return rows[0].n;
}
const TAB: TabTrang[] = ["all", "du", "xac-minh", "thieu"];

/** Mọi con số của màn so với kỳ vọng; trả tên từng câu lệch. `gom`: DB có mã nhóm. */
async function kiem(d: Deals, t: Toa, { cloud = false, gom = true } = {}): Promise<string[]> {
  const loi: string[] = [];
  const bang = (ten: string, co: unknown, muon: unknown) => { try { assert.deepEqual(co, muon); } catch { loi.push(`${ten}: ${JSON.stringify(co)} ≠ ${JSON.stringify(muon)}`); } };
  const chay = async (sql: string, p: unknown[]) => (await c.query(sql, p)).rows as Record<string, unknown>[];
  const cuaNhom = (ds: Record<string, unknown>[]) => ds.filter((r) => ["g1", "g2", "g3"].includes(r.offer_id as string)).map((r) => [r.offer_id, Number(r.so_tin), r.so_nguoi ?? null]).sort();
  const N = await soCan(gom), muonNhom = gom ? [["g2", 3, 2]] : [["g1", 1, null], ["g2", 1, null], ["g3", 1, null]];
  const muonS06 = [["s06b", 2, null]];
  const cuaS06 = (ds: Record<string, unknown>[]) => ds.filter((r) => String(r.offer_id).startsWith("s06")).map((r) => [r.offer_id, Number(r.so_tin), r.so_nguoi ?? null]);
  const tap = ["sale", 5, null, null, null], loc = [...tap, null, null, null, null];
  // Từng câu SQL, cả hai bản máy thu và cloud.
  const nhe = await chay(d.dealsNheSql({ cloud, dacDiem: true }), loc);
  bang("dealsNheSql.tong", nhe.length, N); bang("dealsNheSql.nhom", cuaNhom(nhe), muonNhom); bang("dealsNheSql.s06", cuaS06(nhe), muonS06);
  const ds = await chay(d.dealsSql({ cloud, coBang: true }), [5, 300]);
  bang("dealsSql.tong", ds.length, N); bang("dealsSql.nhom", cuaNhom(ds), muonNhom); bang("dealsSql.s06", cuaS06(ds), muonS06);
  const dDuAn = await chay(d.dealsSql({ cloud, coBang: true, duAn: true }), [5, 300, duAn]);
  bang("dealsSql.duAn", dDuAn.length, await soCan(gom, "h.cap = 'du_an'"));
  const huong = await soCan(gom, "o.direction_faces = 'east'");
  const oHuong = async (sql: string) => Number((await chay(sql, loc)).find((r) => r.truc === "direction_faces" && r.ma === "east")?.n);
  bang("dealsSoCanSql.huong", await oHuong(d.dealsSoCanSql({ cloud })), huong);
  const tabSql = await chay(d.dealsSoCanTabSql({ cloud }), loc);
  bang("dealsSoCanTabSql.huong", tabSql.filter((r) => (r.chon as string[]).includes("direction_faces:east")).length, huong);
  bang("dealsCaySql", new Set((await chay(d.dealsCaySql({ cloud }), ["sale", 5, null])).filter((r) => r.area_id === W).map((r) => r.can_key)).size, await soCan(gom, `o.area_id = '${W}'`));
  const khoa = [];
  for (const id of ["g1", "g2", "g3"]) khoa.push((await chay(d.khoaCanTinSql(), [id]))[0]?.can_key);
  bang("khoaCanTinSql", khoa, gom ? ["g1", "g1", "g1"] : ["g1", "g2", "g3"]);
  const dsToa = await chay(t.dealsToaSql({ cloud }), ["toa", TOA, null, null, 300]);
  bang("dealsToaSql.tong", dsToa.length, gom ? 2 : 4); bang("dealsToaSql.nhom", cuaNhom(dsToa), muonNhom);
  if (cloud) return loi;
  // Đường đọc thật của màn: tổng, bốn tab, cây vị trí, «Căn cùng tiêu chí», dòng của căn, trang chứa căn.
  const trang = await Promise.all(TAB.map(async (tab) => (await d.getDealsTrang(TS({ tab })))!));
  bang("getDealsTrang.tong", trang[0].trang.tong, N); bang("getDealsTrang.tongBaTab", trang.slice(1).reduce((s, x) => s + x.trang.tong, 0), N);
  bang("getDealsTrang.dem", trang.map((x) => x.trang.tong), TAB.map((x) => trang[0].trang.dem[x]));
  bang("getDealsTrang.cay", trang[0].trang.cay.find((x) => x.value === `area:${TINH}`)?.count, await soCan(gom, `o.area_id = '${W}'`));
  bang("getDealsTrang.locHuong", (await d.getDealsTrang(TS({ direction: "east" } as Partial<ThamSoDeal>)))!.trang.tong, huong);
  const dong = trang[0].rows.filter((r) => ["g1", "g2", "g3"].includes(r.offerId)).map((r) => [r.offerId, r.soTin, r.soNguoi ?? null]).sort();
  bang("getDealsTrang.dong", dong, muonNhom);
  bang("getDealsTrang.dongS06", trang[0].rows.filter((r) => r.source === "S06").map((r) => [r.soTin, "soNguoi" in r]), [[2, false]]);
  const cungPhuong = await soCan(gom, `o.area_id = '${W}' AND o.property_type = 'apartment'`);
  bang("cungTieuChi.dong", trang[0].trang.cungTieuChi?.le?.phuong, cungPhuong - 1);
  bang("getCanCungTieuChi", (await d.getCanCungTieuChi("le", TS(), true))?.tong, cungPhuong - 1);
  bang("trangCuaCan", await Promise.all(["g1", "g2", "g3"].map(async (id) => (await d.trangCuaCan(id))?.can)), gom ? ["g2", "g2", "g2"] : ["g1", "g2", "g3"]);
  return loi;
}

test("GT19-AC-6 nhóm ba tin hai người là một dòng ở mọi con số của màn, bản máy thu và bản cloud; căn S06 giữ như cũ", { timeout: 120_000 }, async () => {
  assert.ok((await soCan(false)) === (await soCan(true)) + 2, "thước mù: gom hay không cũng cùng số");
  assert.deepEqual(await kiem(deals, toa), []);
  assert.deepEqual(await kiem(deals, toa, { cloud: true }), []);
});

test("GT19-AC-6 chữ trên dòng: số tin, và số người rao khi từ hai người", () => {
  assert.deepEqual([{}, { soTin: 1, soNguoi: 1 }, { soTin: 3, soNguoi: 2 }, { soTin: 3, soNguoi: 1 }, { soTin: 2 }].map(chuSoTin), [null, null, "3 tin · 2 người rao", "3 tin", "2 tin"]);
});

test("GT19-AC-6 đang lọc theo hướng làm rơi một tin: dòng vẫn ghi đủ ba tin, hai người", async () => {
  await c.query("BEGIN");
  try {
    await c.query(`UPDATE sale_offer_records SET direction_faces = NULL WHERE offer_id = 'g3'`);
    const r = (await deals.getDealsTrang(TS({ direction: "east" } as Partial<ThamSoDeal>)))!.rows.find((x) => x.offerId === "g2");
    assert.deepEqual([r?.soTin, r?.soNguoi], [3, 2]);
  } finally { await c.query("ROLLBACK"); }
});

/** Bản sao một tệp của lib với một chỗ đổi; `noi`: các tệp lib khác mà bản sao phải đọc từ bản sao khác. */
async function banSao<T>(ten: string, tu: string, thanh: string): Promise<{ mod: T; don: () => void }> {
  const lib = join(import.meta.dirname, "../src/lib"), goc = readFileSync(join(lib, `${ten}.ts`), "utf8");
  assert.equal(goc.split(tu).length, 2, `đột biến phải khớp đúng một chỗ: ${tu}`);
  const nha = mkdtempSync(join(tmpdir(), "gt19-")), tep = join(nha, `${ten}.ts`);
  writeFileSync(tep, goc.replace(tu, thanh).replace(/from "\.\/([\w./-]+)"/g, (_m, x: string) => `from "${pathToFileURL(join(lib, `${x}.ts`)).href}"`));
  return { mod: await import(pathToFileURL(tep).href), don: () => rmSync(nha, { recursive: true, force: true }) };
}
const KHOA_TAP = "coalesce(pk.pid, t0.nhom, t0.offer_id) AS can_key";
const DO: [string, "deals" | "deals-toa", string, string, string[]][] = [
  ["tập nhẹ về khoá mã tin", "deals", KHOA_TAP, "coalesce(pk.pid, t0.offer_id) AS can_key",
    ["dealsNheSql.tong", "dealsNheSql.nhom", "dealsSoCanSql.huong", "dealsSoCanTabSql.huong", "dealsCaySql", "getDealsTrang.tong", "getDealsTrang.tongBaTab", "getDealsTrang.cay", "getDealsTrang.locHuong", "getDealsTrang.dong", "cungTieuChi.dong", "getCanCungTieuChi", "trangCuaCan"]],
  ["danh sách một lượt về khoá mã tin", "deals", "${COT_KHOA_CAN('o', 'h')}", "${COT_KHOA_CAN('o')}", ["dealsSql.tong", "dealsSql.nhom", "dealsSql.duAn"]],
  ["trang của căn về khoá mã tin", "deals", "SELECT h.kind, ${COT_KHOA_CAN('h', 'h')}", "SELECT h.kind, ${COT_KHOA_CAN('h')}", ["khoaCanTinSql", "trangCuaCan"]],
  ["danh sách theo toà về khoá mã tin", "deals-toa", "${COT_NHOM('nh')}, o.offer_id) AS can_key,\n", "o.offer_id) AS can_key,\n", ["dealsToaSql.tong", "dealsToaSql.nhom"]],
];
for (const [ten, tep, tu, thanh, muon] of DO) test(`GT19-AC-6 chiều đỏ: ${ten} thì lệch đúng các câu ấy`, { timeout: 120_000 }, async () => {
  const { mod, don } = await banSao<Deals & Toa>(tep, tu, thanh);
  try {
    const loi = await kiem(tep === "deals" ? mod : deals, tep === "deals" ? toa : mod);
    assert.deepEqual([...new Set(loi.map((x) => x.split(":")[0]))].sort(), [...muon].sort(), loi.join("\n"));
  } finally { don(); }
});

test("GT19-AC-9, AC-10 bỏ cột giữa chừng, cùng tiến trình app: ba dòng, không lỗi; đọc thẳng tên cột thì hỏng", { timeout: 120_000 }, async () => {
  await c.query("BEGIN");
  try {
    await c.query(readFileSync(join(import.meta.dirname, "../../db/migrations/lui/lui-189.sql"), "utf8").replace(/^\s*(BEGIN|COMMIT);/gm, ""));
    assert.equal((await c.query(`SELECT count(*)::int n FROM information_schema.columns WHERE table_name = 'offer_price_rank' AND column_name = 'same_home_group'`)).rows[0].n, 0, "thước mù: cột vẫn còn");
    assert.deepEqual(await kiem(deals, toa, { gom: false }), []);
    assert.deepEqual(await kiem(deals, toa, { cloud: true, gom: false }), []);
    const { mod, don } = await banSao<Deals>("deals", "`to_jsonb(${h}) ->> 'same_home_group'`", "`${h}.same_home_group`");
    try { await assert.rejects(c.query(mod.dealsNheSql(), ["sale", 5, null, null, null]), /same_home_group does not exist/); } finally { don(); }
  } finally { await c.query("ROLLBACK"); }
});
