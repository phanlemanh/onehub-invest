// deals-nhom-thue.test.tsx — GT21 gom-tin-thue-cung-can AC-6: ba tin thuê S03 của hai người, thiếu m², chung một tệp ảnh, là MỘT dòng ở mục Thuê, và mọi con số của
// màn (tổng, tab, ô lọc, cây vị trí, trang của căn, danh sách theo toà, mục «Tin cùng căn») đếm chúng là một căn.
// DB thử trắng dựng từ migration của nhánh; mã nhóm do chính xepHangGia ghi. Số, chữ, mã ảnh đều bịa.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import React from "react";
import type pg from "pg";

import type { DealHang, KetQuaTinCungCan, TabTrang, ThamSoDeal } from "../src/lib/deals-chi-tiet";

const ngoai = (rel: string) => import(pathToFileURL(join(import.meta.dirname, rel)).href);
process.env.DATABASE_URL ??= "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_gt21_khong_dung";
type Deals = typeof import("../src/lib/deals");
type Toa = typeof import("../src/lib/deals-toa");
let fx: Record<string, (...a: unknown[]) => Promise<unknown>>;
let deals: Deals, toa: Toa, pool: typeof import("../src/lib/db").pool, c: pg.Client;
const M = 1_000_000, TINH = "vn-gt21-tinh", W = "vn-gt21-a1", TOA = "bld_0000000000000000000000GT21", BA = ["t1", "t2", "t3"];
const TS = (p: Partial<ThamSoDeal> = {}): ThamSoDeal => ({ location: null, project: null, type: null, kind: "rent", tab: "all", page: 1, size: 100 as ThamSoDeal["size"], ...p });
const chuRieng = (id: string) => Array.from({ length: 12 }, (_, i) => `${id}tu${i}`).join(" ");

before(async () => {
  fx = await ngoai("../../pipeline/scripts/gia-tot-du-an-fixture.itest.mjs");
  const { xepHangGia } = await ngoai("../../pipeline/xep-hang-gia.mjs");
  deals = await import("../src/lib/deals");
  toa = await import("../src/lib/deals-toa");
  pool = (await import("../src/lib/db")).pool;
  await fx.dungMau();
  c = (await fx.dbCa()) as pg.Client;
  pool.query = ((...a: unknown[]) => (c.query as (...x: unknown[]) => unknown)(...a)) as typeof pool.query;
  await c.query("SET jit = off");
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', 'Tỉnh thử', 'vn'), ($2, $1, 'submarket', 'a1', 'vn')`, [TINH, W]);
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('gt21-snap', 'vn', 'gt21-thu', '{}'::jsonb)`);
  const d = await fx.duAn(c, { ten: "Khu thử GT21" });
  const tin = (id: string, trieu: number) => fx.tin(c, { id, duAn: d, phuong: W, kind: "rent_lt", pn: 2, gia: trieu * M });
  // Mục Bán có tin thật, để «không lẫn tin thuê» không đạt chỉ vì mục ấy rỗng.
  for (let i = 0; i < 40; i++) await fx.tin(c, { id: `ban-nen-${String(i).padStart(2, "0")}`, duAn: d, phuong: W, m2: 60, pn: 2, perm2: (50 + i / 2) * M });
  await fx.tin(c, { id: "ban-re", duAn: d, phuong: W, m2: 60, pn: 2, perm2: 42 * M });
  for (let i = 0; i < 40; i++) await tin(`nen-${String(i).padStart(2, "0")}`, 10 + i / 10);
  // t2 chèn sau cùng nên là tin thấy sau cùng, khác tin mã nhỏ nhất (t1). «le» cùng giá, ảnh khác, đứng một mình.
  for (const [id, nguoi, gia, anh] of [["t3", "tk-1", 8, "chung"], ["t1", "tk-2", 8.1, "chung"], ["t2", "tk-1", 8, "chung"], ["le", "tk-3", 8.1, "khac"]] as const) {
    await tin(id, gia);
    await c.query(`UPDATE sale_offer_records SET seller_ref = $2, direction_faces = 'east' WHERE offer_id = $1`, [id, nguoi]);
    await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, group_name, sender_id, posted_at, media_files) VALUES ($1 || '-b0', 'gt21-snap', $2, 'nhóm thử', $3, now(), $4)`,
      [id, chuRieng(id), nguoi, JSON.stringify([{ url: "u", sha256: anh }])]);
  }
  await xepHangGia(c, { log: () => {} });
  const { rows } = await c.query(`SELECT offer_id, same_home_group AS g FROM offer_price_rank WHERE same_home_group IS NOT NULL ORDER BY 1`);
  assert.deepEqual(rows, BA.map((offer_id) => ({ offer_id, g: "t1" })), "fixture mù: nhóm tin thuê chưa hình thành");
  await c.query(`INSERT INTO offer_price_rank_toa (offer_id, kind, property_type, bedrooms, thuoc, gia_tri, cap, nut, building_key, n, trung_vi, p20, hang_pct, duoi_trung_vi_pct, nhan, run_id)
    SELECT offer_id, kind, property_type, bedrooms, thuoc, gia_tri, 'toa', $1, $1, 40, trung_vi, p20, hang_pct, duoi_trung_vi_pct, 'gia-tot', 'thu' FROM offer_price_rank WHERE offer_id = ANY($2)`, [TOA, [...BA, "le"]]);
});
after(async () => { await fx.donHet(); await pool.end().catch(() => {}); });

/** Số căn kỳ vọng ở mục Thuê, đếm từ bảng, không qua mã của app: ba tin của nhóm là một. */
const soCan = async (gom = true): Promise<number> => (await c.query(`SELECT count(DISTINCT CASE WHEN $1 AND offer_id = ANY($2) THEN 'nhom' ELSE offer_id END)::int AS n
  FROM offer_price_rank WHERE kind = 'rent_lt' AND nhan IS NOT NULL AND duoi_trung_vi_pct BETWEEN 5 AND 50`, [gom, BA])).rows[0].n;
const TAB: TabTrang[] = ["all", "du", "xac-minh", "thieu"];

/** Mọi con số của mục Thuê so với kỳ vọng; trả tên từng câu lệch. */
async function kiem(d: Deals, t: Toa, cloud = false): Promise<string[]> {
  const loi: string[] = [];
  const bang = (ten: string, co: unknown, muon: unknown) => { try { assert.deepEqual(co, muon); } catch { loi.push(`${ten}: ${JSON.stringify(co)} ≠ ${JSON.stringify(muon)}`); } };
  const chay = async (sql: string, p: unknown[]) => (await c.query(sql, p)).rows as Record<string, unknown>[];
  const cuaNhom = (ds: Record<string, unknown>[]) => ds.filter((r) => BA.includes(r.offer_id as string)).map((r) => [r.offer_id, Number(r.so_tin), r.so_nguoi ?? null]);
  const N = await soCan(), MOT = [["t2", 3, 2]], loc = ["rent_lt", 5, null, null, null, null, null, null, null];
  const nhe = await chay(d.dealsNheSql({ cloud, dacDiem: true }), loc);
  bang("dealsNheSql.tong", nhe.length, N); bang("dealsNheSql.nhom", cuaNhom(nhe), MOT);
  bang("dealsSoCanSql.huong", Number((await chay(d.dealsSoCanSql({ cloud }), loc)).find((r) => r.truc === "direction_faces" && r.ma === "east")?.n), 2);
  bang("dealsSoCanTabSql.huong", (await chay(d.dealsSoCanTabSql({ cloud }), loc)).filter((r) => (r.chon as string[]).includes("direction_faces:east")).length, 2);
  bang("dealsCaySql", new Set((await chay(d.dealsCaySql({ cloud }), ["rent_lt", 5, null])).filter((r) => r.area_id === W).map((r) => r.can_key)).size, N);
  const khoa = [];
  for (const id of BA) khoa.push((await chay(d.khoaCanTinSql(), [id]))[0]?.can_key);
  bang("khoaCanTinSql", khoa, ["t1", "t1", "t1"]);
  const dsToa = await chay(t.dealsToaSql({ cloud }), ["toa", TOA, null, null, 300]);
  bang("dealsToaSql.tong", dsToa.length, 2); bang("dealsToaSql.nhom", cuaNhom(dsToa), MOT);
  if (cloud) return loi;
  const trang = await Promise.all(TAB.map(async (tab) => (await d.getDealsTrang(TS({ tab })))!));
  bang("getDealsTrang.tong", trang[0].trang.tong, N);
  bang("getDealsTrang.tongBaTab", trang.slice(1).reduce((s, x) => s + x.trang.tong, 0), N);
  bang("getDealsTrang.cay", trang[0].trang.cay.find((x) => x.value === `area:${TINH}`)?.count, N);
  bang("getDealsTrang.locHuong", (await d.getDealsTrang(TS({ direction: "east" } as Partial<ThamSoDeal>)))!.trang.tong, 2);
  bang("getDealsTrang.dong", trang[0].rows.filter((r) => BA.includes(r.offerId)).map((r) => [r.offerId, r.soTin, r.soNguoi]), MOT);
  bang("trangCuaCan", await Promise.all(BA.map(async (id) => (await d.trangCuaCan(id))?.can)), ["t2", "t2", "t2"]);
  const k = await d.getTinCungCan("t2");
  bang("getTinCungCan", [k?.nguon, k?.tin.map((x) => x.offerId).sort(), k?.tin.filter((x) => x.dangXem).map((x) => x.offerId)], ["nhom", BA, ["t2"]]);
  return loi;
}

test("GT21-AC-6 nhóm ba tin thuê hai người là một dòng ở mọi con số của mục Thuê, bản máy thu và bản cloud", { timeout: 120_000 }, async () => {
  assert.equal(await soCan(false), (await soCan()) + 2, "thước mù: gom hay không cũng cùng số");
  assert.deepEqual(await kiem(deals, toa), []);
  assert.deepEqual(await kiem(deals, toa, true), []);
});

test("GT21-AC-6 mục Bán hiện đúng các tin bán, không lẫn tin thuê", async () => {
  const ma = async (kind: string) => (await c.query(`SELECT offer_id FROM offer_price_rank WHERE kind = $1 AND nhan IS NOT NULL AND duoi_trung_vi_pct BETWEEN 5 AND 50 ORDER BY 1`, [kind])).rows.map((r) => r.offer_id as string);
  const [ban, thue, trang] = [await ma("sale"), await ma("rent_lt"), (await deals.getDealsTrang(TS({ kind: "sale" })))!];
  assert.ok(ban.includes("ban-re") && thue.length > 0, "fixture mù: phải có cả tin bán lẫn tin thuê mang nhãn");
  assert.equal(trang.trang.tong, ban.length);
  assert.deepEqual(trang.rows.map((r) => r.offerId).sort(), ban);
});

const CAU = "Máy gom theo mã, ảnh hoặc chữ bài giống nhau, chưa ai gọi xác minh.";
test("GT21-AC-6 mục «Tin cùng căn» hiện ba tin thuê và đúng câu giải thích; nhóm nối qua nhà thì không có câu ấy", async () => {
  const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://may-thu/ops/deals", pretendToBeVisual: true }), w = dom.window;
  const dat = { window: w, document: w.document, self: w, React, IS_REACT_ACT_ENVIRONMENT: true, HTMLElement: w.HTMLElement, Element: w.Element, Node: w.Node, getComputedStyle: w.getComputedStyle.bind(w) };
  const cu = Object.fromEntries(Object.keys(dat).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  for (const [k, v] of Object.entries(dat)) Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  try {
    const { createRoot } = await import("react-dom/client"), { DealCungCan } = await import("../src/components/ops/deal-cung-can");
    const kq = await deals.getTinCungCan("t2");
    const ve = async (k: KetQuaTinCungCan | null) => {
      const root = createRoot(w.document.getElementById("root")!);
      await React.act(async () => { root.render(<DealCungCan d={{ offerId: "t2", soTin: 3, soNguoi: 2 } as DealHang} tai={async () => k} xemNoiDung />); });
      const tin = [...w.document.querySelectorAll("[data-tin-cung-can]")].map((x) => x.getAttribute("data-tin-cung-can")).sort(), chu = w.document.body.textContent ?? "";
      await React.act(async () => root.unmount());
      return [tin, chu.split(CAU).length - 1, chu.includes("3 tin · 2 người rao")];
    };
    assert.deepEqual(await ve(kq), [BA, 1, true]);
    assert.deepEqual(await ve({ ...kq!, nguon: "nha" } as KetQuaTinCungCan), [BA, 0, true]);
  } finally {
    for (const [k, v] of Object.entries(cu)) if (v) Object.defineProperty(globalThis, k, v); else delete (globalThis as Record<string, unknown>)[k];
    w.close();
  }
});

/** Bản sao một tệp của lib với một chỗ đổi. */
async function banSao<T>(ten: string, tu: string, thanh: string): Promise<{ mod: T; don: () => void }> {
  const lib = join(import.meta.dirname, "../src/lib"), goc = readFileSync(join(lib, `${ten}.ts`), "utf8");
  assert.equal(goc.split(tu).length, 2, `đột biến phải khớp đúng một chỗ: ${tu}`);
  const nha = mkdtempSync(join(tmpdir(), "gt21-")), tep = join(nha, `${ten}.ts`);
  writeFileSync(tep, goc.replace(tu, thanh).replace(/from "\.\/([\w./-]+)"/g, (_m, x: string) => `from "${pathToFileURL(join(lib, `${x}.ts`)).href}"`));
  return { mod: await import(pathToFileURL(tep).href), don: () => rmSync(nha, { recursive: true, force: true }) };
}
const DO: [string, "deals" | "deals-toa", string, string, string[]][] = [
  ["tập nhẹ về khoá mã tin", "deals", "coalesce(pk.pid, t0.nhom, t0.offer_id) AS can_key", "coalesce(pk.pid, t0.offer_id) AS can_key",
    ["dealsNheSql.tong", "dealsNheSql.nhom", "dealsSoCanSql.huong", "dealsSoCanTabSql.huong", "dealsCaySql", "getDealsTrang.tong", "getDealsTrang.tongBaTab", "getDealsTrang.cay", "getDealsTrang.locHuong", "getDealsTrang.dong", "trangCuaCan", "getTinCungCan"]],
  ["trang của căn về khoá mã tin", "deals", "SELECT h.kind, ${COT_KHOA_CAN('h', 'h')}", "SELECT h.kind, ${COT_KHOA_CAN('h')}", ["khoaCanTinSql", "trangCuaCan", "getTinCungCan"]],
  ["danh sách theo toà về khoá mã tin", "deals-toa", "${COT_NHOM('nh')}, o.offer_id) AS can_key,\n", "o.offer_id) AS can_key,\n", ["dealsToaSql.tong", "dealsToaSql.nhom"]],
];
for (const [ten, tep, tu, thanh, muon] of DO) test(`GT21-AC-6 chiều đỏ: ${ten} thì lệch đúng các câu ấy`, { timeout: 120_000 }, async () => {
  const { mod, don } = await banSao<Deals & Toa>(tep, tu, thanh);
  try {
    const loi = await kiem(tep === "deals" ? mod : deals, tep === "deals" ? toa : mod);
    assert.deepEqual([...new Set(loi.map((x) => x.split(":")[0]))].sort(), [...muon].sort(), loi.join("\n"));
  } finally { don(); }
});
