// deals-vi-tri-dai.test.tsx — hồ sơ huong-view-noi-that (CG12) AC-8: tên vị trí dài cắt bằng «…» ở 390 px, bấm vào thấy đủ tên (Mạnh 03/12).
// Tệp riêng vì cần DOM toàn cục. Số là số bịa; không tên nguồn thật.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM, VirtualConsole } from "jsdom";
import React from "react";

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
process.env.DATABASE_URL ??= "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_hvn_khong_dung";
after(() => { dom.window.close(); });

// Nạp sau khi đã có DOM toàn cục: các bộ chọn đọc window ngay lúc nạp.
const nap = async () => ({
  createRoot: (await import("react-dom/client")).createRoot,
  AppRouterContext: (await import("next/dist/shared/lib/app-router-context.shared-runtime")).AppRouterContext,
  DealsGridTrang: (await import("../src/components/ops/deals-grid")).DealsGridTrang,
  LOAI_LOC: (await import("../src/lib/deals-chi-tiet")).LOAI_LOC,
});
let m: Awaited<ReturnType<typeof nap>>;
before(async () => { m = await nap(); });
type TrangDeal = import("../src/lib/deals-chi-tiet").TrangDeal;
type ThamSoDeal = import("../src/lib/deals-chi-tiet").ThamSoDeal;
type DealHang = import("../src/lib/deals-chi-tiet").DealHang;

const TEN = "Phân khu Vịnh Thiên Đường của khu đô thị Một";
const CAY: TrangDeal["cay"] = [{ value: "area:vn-t1", label: "Tỉnh Một", count: 30, children: [
  { value: "nhom:du-an:vn-t1", label: "Dự án", count: 10, children: [{ value: "project:7", label: TEN, count: 10 }] },
] }];
const DEM = { all: 100, du: 11, "xac-minh": 22, thieu: 67 };
const TS = (p: Partial<ThamSoDeal> = {}): ThamSoDeal => ({ location: null, project: null, type: null, kind: "sale", tab: "all", page: 1, size: 15, ...p });
const trangMau = (t: Partial<ThamSoDeal> = {}, o: Partial<TrangDeal> = {}): TrangDeal => {
  const thamSo = TS(t);
  return { thamSo, dem: DEM, tong: DEM[thamSo.tab], page: thamSo.page, cay: CAY, tabDong: {}, ...o };
};
const dong = (id: string): DealHang => ({
  offerId: id, source: "S03", priceVnd: 2e9, areaM2: 60, pricePerm2: 33e6, bedrooms: 2, phuong: "Phường Một", areaPath: null, medianPerm2: 50e6, rulerN: 40, discountPct: 33.7,
  suspect: false, confidence: "high", firstSeen: "2026-11-01", lastSeen: "2026-11-02", nReposts: 1, sellerName: null, sellerPhone: null, groupName: null, brokerNAds: null, brokerMedianGap: null,
  propertyType: "apartment", block: null, floor: null, unit: null, streetNumber: null, street: null, district: null, images: [], postTextFull: null, roiDanhSach: null, ten: "Căn", thieu: [], cau: null, tel: null, sdt: null, xemAnh: false,
} as DealHang);

async function dung(trang: TrangDeal, rows: DealHang[] = [dong("x")]) {
  const day: string[] = [];
  const router = { refresh() {}, push: (u: string) => { day.push(u); }, replace() {}, back() {}, forward() {}, prefetch() {} };
  document.body.innerHTML = "<div id=root></div>";
  const root = m.createRoot(document.getElementById("root")!);
  await React.act(async () => {
    root.render(<m.AppRouterContext.Provider value={router as never}><m.DealsGridTrang rows={rows} xemNoiDung mayThu trang={trang} /></m.AppRouterContext.Provider>);
  });
  return { day, go: () => React.act(async () => root.unmount()) };
}
/** Bấm như con trỏ thật: đủ chuỗi sự kiện mà các bộ chọn lắng nghe. */
async function bam(el: Element) {
  await React.act(async () => {
    for (const [ten, Lop] of [["pointerdown", w.PointerEvent ?? w.MouseEvent], ["mousedown", w.MouseEvent], ["pointerup", w.PointerEvent ?? w.MouseEvent], ["mouseup", w.MouseEvent], ["click", w.MouseEvent]] as const) {
      el.dispatchEvent(new (Lop as typeof MouseEvent)(ten, { bubbles: true, cancelable: true, button: 0, pointerType: "mouse" } as MouseEventInit));
    }
  });
  await React.act(async () => { await new Promise((r) => setTimeout(r, 20)); });
}

const nut = () => document.querySelector<HTMLElement>('[aria-label="Chọn vị trí"]')!;
const du = () => document.querySelector("[data-deals-vi-tri-du]")?.textContent?.trim() ?? null;

test("HVN-AC-8 tên vị trí dài: nút có trần rộng và lớp cắt «…» ở khổ điện thoại, mở ô thấy đủ tên", async () => {
  const { go } = await dung(trangMau({ project: "7" as never }));
  assert.equal(nut().textContent?.trim(), TEN, "HVN-AC-8: nút phải mang tên vị trí đang chọn");
  assert.match(nut().className, /max-sm:max-w-/, "HVN-AC-8: nút vị trí không có trần rộng ở khổ điện thoại");
  assert.match(nut().querySelector("[data-slot=cascader-value]")?.className ?? "", /(^| )truncate( |$)/, "HVN-AC-8: chữ trong nút không cắt bằng «…»");
  assert.equal(du(), null, "ô chưa mở thì chưa có dòng đủ tên");
  await bam(nut());
  assert.equal(du(), `Đang chọn: ${TEN}`, "HVN-AC-8: mở ô Vị trí không thấy đủ tên");
  assert.doesNotMatch(document.querySelector("[data-deals-vi-tri-du] [data-slot=cascader-value]")?.className ?? "truncate", /(^| )truncate( |$)/, "HVN-AC-8: dòng đủ tên vẫn bị cắt");
  await go();
});

test("HVN-AC-8 chưa chọn vị trí thì mở ô không có dòng «Đang chọn»", async () => {
  const { go } = await dung(trangMau());
  await bam(nut());
  assert.ok(document.querySelector("[data-slot=cascader-content]"), "ô Vị trí phải mở được");
  assert.equal(du(), null, "HVN-AC-8: chưa chọn mà vẫn hiện «Đang chọn»");
  await go();
});
