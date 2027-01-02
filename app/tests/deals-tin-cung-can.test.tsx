// deals-tin-cung-can.test.tsx — GT19 gia-tot-khong-lap-can AC-7: sheet của một dòng nhiều tin liệt kê đủ từng tin. Đọc bằng server action
// thật trên DB thử trắng (mã nhóm do chính xepHangGia ghi), rồi dựng lưới + sheet trong DOM và bấm. Số bịa, không tên nguồn thật.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";
import React from "react";
import type pg from "pg";

import type { DealHang, KetQuaTinCungCan, ThamSoDeal, TrangDeal } from "../src/lib/deals-chi-tiet";

const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://may-thu/ops/deals", pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
const w = dom.window as unknown as Omit<Window & typeof globalThis, "matchMedia"> & { ResizeObserver: unknown; matchMedia: unknown };
class RO { observe() {} unobserve() {} disconnect() {} }
w.ResizeObserver = RO;
w.matchMedia = (q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
Object.assign(globalThis, {
  window: w, document: w.document, ResizeObserver: RO, getComputedStyle: w.getComputedStyle.bind(w), requestAnimationFrame: w.requestAnimationFrame.bind(w),
  cancelAnimationFrame: w.cancelAnimationFrame.bind(w), IS_REACT_ACT_ENVIRONMENT: true, React, self: w, NodeFilter: (w as unknown as { NodeFilter: unknown }).NodeFilter,
});
for (const k of Object.getOwnPropertyNames(w)) if (/^HTML\w*Element$|^(KeyboardEvent|MouseEvent|PointerEvent|FocusEvent|InputEvent|Event|CustomEvent|Text|Node|Element|DocumentFragment|ShadowRoot|SVGElement|getSelection|MutationObserver|IntersectionObserver)$/.test(k)) Object.assign(globalThis, { [k]: (w as unknown as Record<string, unknown>)[k] });
Object.defineProperty(globalThis, "navigator", { value: w.navigator, configurable: true });
Object.assign(w.Element.prototype, { scrollIntoView() {}, getAnimations: () => [], hasPointerCapture: () => false, setPointerCapture() {}, releasePointerCapture() {} });
process.env.DATABASE_URL ??= "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_gt19_khong_dung";

const APP = join(import.meta.dirname, "..");
// Bản chép tạm nằm trong .next/cache: lint và tsc không quét chỗ này.
const CHEP = join(APP, ".next", "cache", `gt19-tin-chep-${process.pid}`);
const ngoai = (rel: string) => import(pathToFileURL(join(import.meta.dirname, rel)).href);
type Vai = "user" | "viewer" | "ops" | null;
type Thay = { tep: string; tu: string; thanh: string };
type Action = { layTinCungCan: (id: string) => Promise<KetQuaTinCungCan | null>; layTinCungCanToa: (cap: string, nut: string, id: string) => Promise<KetQuaTinCungCan | null> };

const M = 1_000_000, TINH = "vn-gt19t-tinh", W = "vn-gt19t-a1", TOA = "bld_0000000000000000000000GT1T";
let fx: Record<string, (...a: unknown[]) => Promise<unknown>>;
let c: pg.Client, action: Action, deals: typeof import("../src/lib/deals"), pool: typeof import("../src/lib/db").pool;
let createRoot: typeof import("react-dom/client").createRoot;
let AppRouterContext: typeof import("next/dist/shared/lib/app-router-context.shared-runtime").AppRouterContext;
let Luoi: typeof import("../src/components/ops/deals-grid").DealsGridTrang;

const DONG_PHIEN = `import { getSessionUser } from "@/lib/auth";`;
let nChep = 0;
/** Chép actions.ts (và lib đọc khi có đột biến), thay bước đọc phiên bằng vai của ca. */
async function napAction(thay?: Thay): Promise<Action> {
  mkdirSync(CHEP, { recursive: true });
  const nha = join(CHEP, `a${++nChep}`);
  mkdirSync(nha);
  let ma = readFileSync(join(APP, "src/app/ops/deals/actions.ts"), "utf8");
  assert.ok(ma.includes(DONG_PHIEN), "bản chép không áp được bước đọc phiên");
  ma = ma.replace(DONG_PHIEN, `const getSessionUser = async () => { const v = (globalThis as { __gt19Vai?: string | null }).__gt19Vai; return v ? ({ id: 1, email: v + "@gt19.test", role: v }) as never : null; };`).replace(`"use server";`, "");
  if (thay) {
    const goc = thay.tep === "actions.ts" ? ma : readFileSync(join(APP, "src/lib", thay.tep), "utf8");
    assert.ok(goc.includes(thay.tu), `đột biến không áp được: ${thay.tu}`);
    const moi = goc.replace(thay.tu, thay.thanh);
    if (thay.tep === "actions.ts") ma = moi;
    else {
      const f = join(nha, thay.tep);
      writeFileSync(f, moi.replace(/from "\.\/([\w./-]+)"/g, (_m, ten: string) => `from "${pathToFileURL(join(APP, "src/lib", `${ten}.ts`)).href}"`));
      ma = ma.replaceAll(`from "@/lib/${thay.tep.replace(".ts", "")}"`, `from "${pathToFileURL(f).href}"`);
    }
  }
  const f = join(nha, "actions.ts");
  writeFileSync(f, ma);
  return import(pathToFileURL(f).href);
}
const theoVai = <T,>(v: Vai, fn: () => Promise<T>) => { (globalThis as { __gt19Vai?: Vai }).__gt19Vai = v; return fn(); };

const chuRieng = (id: string) => Array.from({ length: 12 }, (_, i) => `${id}tu${i}`).join(" ");
before(async () => {
  fx = await ngoai("../../pipeline/scripts/gia-tot-du-an-fixture.itest.mjs");
  const xep = (await ngoai("../../pipeline/xep-hang-gia.mjs")).xepHangGia as (c: pg.Client, o?: object) => Promise<unknown>;
  deals = await import("../src/lib/deals");
  pool = (await import("../src/lib/db")).pool;
  ({ createRoot } = await import("react-dom/client"));
  ({ AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime"));
  Luoi = (await import("../src/components/ops/deals-grid")).DealsGridTrang;
  await fx.dungMau();
  c = (await fx.dbCa()) as pg.Client;
  pool.query = ((...a: unknown[]) => (c.query as (...x: unknown[]) => unknown)(...a)) as typeof pool.query;
  action = await napAction();
  await c.query("SET jit = off");
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', 'Tỉnh thử', 'vn'), ($2, $1, 'submarket', 'a1', 'vn')`, [TINH, W]);
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('gt19t-snap', 'vn', 'gt19-thu', '{}'::jsonb)`);
  const d = await fx.duAn(c, { ten: "Khu thử GT19 T" });
  const tin = (id: string, perm2: number) => fx.tin(c, { id, duAn: d, phuong: W, m2: 60, pn: 2, perm2: perm2 * M });
  for (let i = 0; i < 40; i++) await tin(`nen-${String(i).padStart(2, "0")}`, 50 + i / 2);
  // Nhóm ba tin hai người; g1 đắt nhất và không ghi hướng, nên lọc hướng Đông làm rơi đúng g1.
  for (const [id, chu, nguoi, gia, huong] of [["g3", "Mã Z12345", "A", 39.5, "east"], ["g1", "căn góc #Z12345", "B", 40.5, null], ["g2", "Z12345", "A", 40, "east"], ["le", "", "C", 41, "east"]] as const) {
    await tin(id, gia);
    await c.query(`UPDATE sale_offer_records SET seller_ref = $2, seller_name = $3, direction_faces = $4 WHERE offer_id = $1`, [id, `tk-${nguoi}`, `Người thử ${nguoi}`, huong]);
    await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, group_name, sender_id, posted_at) VALUES ($1 || '-b0', 'gt19t-snap', $2, 'nhóm thử', $3, now())`, [id, `${chu} ${chuRieng(id)}`, `tk-${nguoi}`]);
  }
  for (const id of ["s06a", "s06b"]) await fx.tinS06(c, { id, duAn: d, phuong: W, m2: 60, pn: 2, perm2: 40 * M });
  await fx.can(c, ["s06a", "s06b"]);
  await xep(c, { log: () => {} });
  const { rows } = await c.query(`SELECT count(*)::int AS n FROM offer_price_rank WHERE same_home_group = 'g1'`);
  assert.equal(rows[0].n, 3, "fixture mù: nhóm chưa hình thành");
  await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, 'urn:vnre:upi:1:VN:VN-HN:' || $1, 'VN-HN', 'xac_minh')`, [TOA, d]);
  // Hạng cấp toà gồm cả tin không rẻ: g1 ở đó không có nhãn.
  await c.query(`INSERT INTO offer_price_rank_toa (offer_id, kind, property_type, bedrooms, thuoc, gia_tri, cap, nut, building_key, n, trung_vi, p20, hang_pct, duoi_trung_vi_pct, nhan, run_id)
    SELECT offer_id, kind, property_type, bedrooms, thuoc, gia_tri, 'toa', $1, $1, 40, trung_vi, p20, hang_pct, duoi_trung_vi_pct, CASE WHEN offer_id <> 'g1' THEN 'gia-tot' END, 'thu' FROM offer_price_rank WHERE offer_id = ANY($2)`, [TOA, ["g1", "g2", "le"]]);
});
after(async () => { await fx.donHet(); await pool.end().catch(() => {}); dom.window.close(); rmSync(CHEP, { recursive: true, force: true }); });

const gon = (k: KetQuaTinCungCan | null) => k && [k.nguon, k.tin.map((t) => [t.offerId, t.sellerName, t.dangXem])];
const BA_TIN = [["g3", "Người thử A", false], ["g2", "Người thử A", true], ["g1", "Người thử B", false]];

test("GT19-AC-7 máy chủ trả đủ mọi tin của căn: giá tăng dần, đúng một tin đang xem", async () => {
  const kiem = async (a: Action) => {
    const k = await theoVai("ops", () => a.layTinCungCan("g2"));
    assert.equal(k?.tin.length, 3, `GT19-AC-7 nhóm ba tin phải đủ ba, đang ${k?.tin.length ?? 0}`);
    assert.deepEqual(gon(k), ["nhom", BA_TIN], "GT19-AC-7 thứ tự, tên người rao hay tin đang xem sai");
    const { rows } = await c.query(`SELECT offer_id, price_vnd::float8 AS gia, last_seen FROM sale_offers WHERE offer_id = ANY($1) ORDER BY price_vnd`, [["g1", "g2", "g3"]]);
    assert.deepEqual(k!.tin.map((t) => [t.offerId, Number(t.priceVnd), new Date(t.lastSeen).getTime()]), rows.map((r) => [r.offer_id, r.gia, new Date(r.last_seen).getTime()]), "GT19-AC-7 giá hay ngày thấy sai");
  };
  await kiem(action);
  for (const id of ["g1", "g3"]) assert.equal((await theoVai("ops", () => action.layTinCungCan(id)))?.tin.find((t) => t.dangXem)?.offerId, id, "GT19-AC-7 mở từ tin nào thì tin ấy đang xem");
  assert.equal(await theoVai("ops", () => action.layTinCungCan("le")), null, "GT19-AC-7 căn một tin không có mục");
  assert.equal(await theoVai("ops", () => action.layTinCungCan("khong-co")), null, "GT19-AC-7 mã lạ không có mục");
  // Chiều đỏ: câu đọc bỏ một tin.
  const boMot = await napAction({ tep: "deals.ts", tu: "WHERE t.can_key = $4`", thanh: "WHERE t.can_key = $4 AND t.offer_id <> 'g1'`" });
  await assert.rejects(kiem(boMot), /phải đủ ba, đang 2/);
});

test("GT19-AC-7 căn S06 nối nhà có hai tin: đủ hai, nguồn là nhà", async () => {
  const k = await theoVai("ops", () => action.layTinCungCan("s06a"));
  assert.deepEqual([k?.nguon, k?.tin.map((t) => t.offerId).sort()], ["nha", ["s06a", "s06b"]]);
});

test("GT19-AC-7 số tin trong sheet bằng số ghi trên dòng, kể cả khi lọc làm rơi một tin và ở danh sách theo toà", async () => {
  const TS = { location: null, project: null, type: null, kind: "sale", tab: "all", page: 1, size: 100, direction: "east" } as unknown as ThamSoDeal;
  const { rows } = (await deals.getDealsTrang(TS))!;
  const dong = rows.find((r) => ["g1", "g2", "g3"].includes(r.offerId))!;
  assert.deepEqual([dong.soTin, dong.soNguoi], [3, 2], "GT19-AC-7 lọc hướng: dòng vẫn ghi đủ ba tin hai người");
  assert.equal((await theoVai("ops", () => action.layTinCungCan(dong.offerId)))?.tin.length, 3, "GT19-AC-7 lọc hướng: sheet vẫn liệt kê ba");
  const { getDealsToa } = await import("../src/lib/deals-toa");
  const kiemToa = async (a: Action) => {
    const toa = (await getDealsToa({ building: TOA })).rows.find((r) => ["g1", "g2"].includes(r.offerId))!;
    const k = await theoVai("ops", () => a.layTinCungCanToa("toa", TOA, toa.offerId));
    assert.deepEqual([toa.soTin, k?.nguon, k?.tin.map((t) => t.offerId)], [2, "nhom", ["g2", "g1"]], "GT19-AC-7 danh sách theo toà: sheet lệch số trên dòng");
  };
  await kiemToa(action);
  const chiNhan = await napAction({ tep: "deals-toa.ts", tu: "WHERE h.cap = $1 AND h.nut = $2 AND h.hang_pct IS NOT NULL\n         AND o.last_seen >= now() - interval '${NGAY_TOI_DA} days'\n     )\n", thanh: "WHERE h.cap = $1 AND h.nut = $2 AND h.nhan IS NOT NULL\n     )\n" });
  await assert.rejects(kiemToa(chiNhan), /danh sách theo toà: sheet lệch/);
});

test("GT19-AC-7 dòng gộp nhiều tin và mục «Tin cùng căn» đều che tên nguồn (HT95): không tin nào của nhóm lọt tên thật", async () => {
  const BA = ["g1", "g2", "g3"], LO = /zorvanegia/i, { getDealsToa } = await import("../src/lib/deals-toa");
  await c.query(`INSERT INTO source_registry (code, real_name, label_vi) VALUES ('S99', 'Zorvanegia', 'Nguồn thử')`);
  await c.query(`UPDATE sale_offer_records SET seller_name = 'Zorvanegia ' || offer_id, block_raw = 'Toà Zorvanegia', street_raw = 'Phố Zorvanegia', district_raw = 'Khu Zorvanegia' WHERE offer_id = ANY($1)`, [BA]);
  try {
    const TS = { location: null, project: null, type: null, kind: "sale", tab: "all", page: 1, size: 100 } as unknown as ThamSoDeal;
    const dong = (await deals.getDealsTrang(TS))!.rows.find((r) => BA.includes(r.offerId))!;
    assert.deepEqual([dong.soTin, dong.sellerName, dong.block, dong.street, dong.district], [3, `S99 ${dong.offerId}`, "Toà S99", "Phố S99", "Khu S99"], "GT19-AC-7 dòng gộp không che tên nguồn");
    assert.doesNotMatch(JSON.stringify(dong), LO);
    const toa = (await getDealsToa({ building: TOA })).rows.find((r) => BA.includes(r.offerId))!;
    assert.equal(toa.soTin, 2);
    assert.doesNotMatch(JSON.stringify(toa), LO, "GT19-AC-7 dòng gộp ở danh sách theo toà không che tên nguồn");
    const kiem = async (a: Action) => {
      const sheet = await theoVai("ops", () => a.layTinCungCan("g2")), oToa = await theoVai("ops", () => a.layTinCungCanToa("toa", TOA, "g2"));
      assert.deepEqual([sheet, oToa].map((k) => k?.tin.map((t) => t.sellerName)), [["S99 g3", "S99 g2", "S99 g1"], ["S99 g2", "S99 g1"]], "GT19-AC-7 mục Tin cùng căn không che tên nguồn");
    };
    await kiem(action);
    // Chiều đỏ: mục Tin cùng căn đọc thẳng dòng, không qua bước che.
    const boChe = await napAction({ tep: "deals.ts", tu: "(await hoanTat(rows.map(toDealRow), mayThu)).rows", thanh: "(void mayThu, rows.map(toDealRow))" });
    await assert.rejects(kiem(boChe), /mục Tin cùng căn không che tên nguồn/);
  } finally {
    await c.query(`DELETE FROM source_registry WHERE code = 'S99'`);
    await c.query(`UPDATE sale_offer_records SET seller_name = 'Người thử ' || CASE WHEN offer_id = 'g1' THEN 'B' ELSE 'A' END, block_raw = NULL, street_raw = NULL, district_raw = NULL WHERE offer_id = ANY($1)`, [BA]);
  }
});

test("GT19-AC-7 hàng rào: tên người rao bỏ trước khi rời máy chủ, phiên không có quyền Ops bị từ chối", async () => {
  const kiem = async (a: Action) => {
    for (const goi of [() => a.layTinCungCan("g2"), () => a.layTinCungCanToa("toa", TOA, "g2")]) {
      const k = await theoVai("viewer", goi);
      assert.ok(k && k.tin.length > 1, "ca mù: vai Người xem không nhận được tin nào");
      assert.ok(!JSON.stringify(k).includes("Người thử"), "GT19-AC-7 vai Người xem nhận tên người rao");
    }
  };
  await kiem(action);
  await assert.rejects(kiem(await napAction({ tep: "actions.ts", tu: "({ ...t, sellerName: null })", thanh: "({ ...t })" })), /nhận tên người rao/);
  for (const v of [null, "user"] as const) {
    await assert.rejects(theoVai(v, () => action.layTinCungCan("g2")), /Cần đăng nhập ops/);
    await assert.rejects(theoVai(v, () => action.layTinCungCanToa("toa", TOA, "g2")), /Cần đăng nhập ops/);
  }
  for (const xau of ["", "x".repeat(201), 5 as unknown as string]) await assert.rejects(theoVai("ops", () => action.layTinCungCan(xau)), /Mã căn không hợp lệ/);
  await assert.rejects(theoVai("ops", () => action.layTinCungCanToa("du_an", TOA, "g2")), /không hợp lệ/);
});

// ---- Trên màn ----
const dong = (id: string, o: Partial<DealHang> = {}): DealHang => ({
  offerId: id, source: "S03", priceVnd: 2e9, areaM2: 60, pricePerm2: 33e6, bedrooms: 2, phuong: "Phường Một", areaPath: null, medianPerm2: 50e6, rulerN: 40, discountPct: 33.7,
  suspect: false, confidence: "high", firstSeen: "2026-11-01", lastSeen: "2026-11-02", nReposts: 1, sellerName: null, sellerPhone: null, groupName: null, brokerNAds: null, brokerMedianGap: null,
  propertyType: "apartment", block: `Toà ${id}`, floor: null, unit: null, streetNumber: null, street: null, district: null, images: [], postTextFull: null, roiDanhSach: null, ten: `Căn ${id}`, thieu: [],
  cau: null, tel: null, sdt: null, xemAnh: false, ...o,
} as DealHang);
const TRANG: TrangDeal = { thamSo: { location: null, project: null, type: null, kind: "sale", tab: "all", page: 1, size: 15 }, dem: { all: 1, du: 1, "xac-minh": 0, thieu: 0 }, tong: 1, page: 1, cay: [], tabDong: {} } as unknown as TrangDeal;
const doi = () => React.act(async () => { await new Promise((r) => setTimeout(r, 20)); });
async function mo(d: DealHang, tai: (id: string) => Promise<KetQuaTinCungCan | null>, xemNoiDung = true) {
  document.body.innerHTML = "<div id=root></div>";
  const root = createRoot(document.getElementById("root")!);
  const router = { refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} };
  await React.act(async () => {
    root.render(<AppRouterContext.Provider value={router as never}><Luoi rows={[d]} moBanDau={d.offerId} xemNoiDung={xemNoiDung} mayThu trang={TRANG} taiTinCungCan={tai} /></AppRouterContext.Provider>);
  });
  return () => React.act(async () => root.unmount());
}
const muc = () => document.querySelector<HTMLElement>("[data-cung-can]");
const hang = () => [...document.querySelectorAll<HTMLElement>("[data-tin-cung-can]")];
const nut = (dau: string) => [...document.querySelectorAll<HTMLElement>("button")].find((n) => n.textContent?.trim().startsWith(dau));
const bam = (el: HTMLElement) => React.act(async () => { el.click(); await new Promise((r) => setTimeout(r, 20)); });
const CAU_MAY = "Máy gom theo mã, ảnh hoặc chữ bài giống nhau, chưa ai gọi xác minh.";

test("GT19-AC-7 sheet: khung tải ba dòng, rồi ba tin của máy chủ, mỗi tin khác có đường mở trang tin", async () => {
  const kq = await theoVai("ops", () => action.layTinCungCan("g2"));
  let tra: (k: KetQuaTinCungCan | null) => void = () => {};
  const goi: string[] = [];
  const go = await mo(dong("g2", { soTin: 3, soNguoi: 2 }), (id) => { goi.push(id); return new Promise((r) => { tra = r; }); });
  assert.equal(muc()?.dataset.cungCan, "tai");
  assert.equal(muc()!.querySelectorAll('[data-slot="skeleton"]').length, 3, "khung tải phải có ba dòng");
  assert.ok(muc()!.textContent!.includes("3 tin · 2 người rao"));
  await React.act(async () => { tra(kq); });
  assert.deepEqual(goi, ["g2"], "mở sheet đọc máy chủ đúng một lần");
  assert.deepEqual(hang().map((h) => h.dataset.tinCungCan), ["g3", "g2", "g1"]);
  assert.deepEqual(hang().map((h) => h.querySelector("a")?.getAttribute("href") ?? null), ["/ops/deals/g3", null, "/ops/deals/g1"]);
  assert.deepEqual(hang().map((h) => h.textContent!.includes("Đang xem")), [false, true, false], "đúng một tin đang xem");
  assert.deepEqual(hang().map((h) => /Người thử [AB]/.exec(h.textContent!)?.[0]), ["Người thử A", "Người thử A", "Người thử B"]);
  assert.deepEqual(hang().map((h) => /[\d,]+ tỷ/.exec(h.textContent!)?.[0]), ["2,37 tỷ", "2,4 tỷ", "2,43 tỷ"], "giá sát nhau phải đọc ra khác nhau");
  for (const h of hang()) assert.match(h.textContent!, /tỷ.*\d{4}-\d{2}-\d{2}/, "mỗi tin phải có giá và ngày thấy");
  assert.equal(document.querySelector("[data-so-tin]")?.textContent, "3 tin · 2 người rao", "dòng của danh sách có một dòng chữ riêng, không bị cắt");
  assert.ok(muc()!.textContent!.includes(CAU_MAY), "nhóm máy gom phải nói rõ là máy gom");
  await go();
});

test("GT19-AC-7 sheet: căn S06 hai tin không có câu «Máy gom»; căn một tin không có mục và không gọi máy chủ", async () => {
  const kq = await theoVai("ops", () => action.layTinCungCan("s06a"));
  let go = await mo(dong("s06a", { source: "S06", soTin: 2 }), async () => kq);
  await doi();
  assert.deepEqual([hang().length, muc()!.textContent!.includes(CAU_MAY)], [2, false]);
  await go();
  let goi = 0;
  go = await mo(dong("le", { soTin: 1 }), async () => { goi++; return null; });
  await doi();
  assert.deepEqual([muc(), goi], [null, 0]);
  await go();
  go = await mo(dong("roi", { soTin: 2 }), async () => null);
  await doi();
  assert.equal(muc(), null, "căn vừa còn một tin thì mục ẩn đi, không báo lỗi");
  await go();
});

test("GT19-AC-7 sheet: đọc hỏng báo lỗi, «Thử lại» đọc lại", async () => {
  const kq = await theoVai("ops", () => action.layTinCungCan("g2"));
  let lan = 0;
  const go = await mo(dong("g2", { soTin: 3, soNguoi: 2 }), async () => { if (++lan === 1) throw new Error("đứt"); return kq; });
  await doi();
  assert.equal(muc()?.dataset.cungCan, "loi");
  assert.ok(muc()!.textContent!.includes("Chưa tải được các tin cùng căn"));
  await bam(nut("Thử lại")!);
  assert.deepEqual([lan, muc()?.dataset.cungCan, hang().length], [2, "co", 3]);
  await go();
});

test("GT19-AC-7 sheet: quá tám tin thì có nút mở hết, tin đang xem luôn thấy; vai Người xem không bị nói là thiếu tên", async () => {
  const tin = Array.from({ length: 12 }, (_, i) => ({ offerId: `t${i}`, priceVnd: 2e9 + i, lastSeen: "2026-11-02", sellerName: null, dangXem: i === 10 }));
  const go = await mo(dong("t10", { source: "S06", soTin: 12 }), async () => ({ nguon: "nha", tin }), false);
  await doi();
  assert.deepEqual(hang().map((h) => h.dataset.tinCungCan), [...Array.from({ length: 8 }, (_, i) => `t${i}`), "t10"]);
  assert.ok(!muc()!.textContent!.includes("chưa có tên"));
  await bam(nut("Xem cả 12 tin")!);
  assert.equal(hang().length, 12);
  assert.equal(nut("Xem cả"), undefined);
  await go();
});
