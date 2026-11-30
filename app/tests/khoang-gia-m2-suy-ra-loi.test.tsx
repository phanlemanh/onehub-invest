// khoang-gia-m2-suy-ra-loi.test.tsx — hồ sơ khoang-gia-m2-suy-ra (CG16), AC-8 trên DOM dựng thật (S4 vòng 1, finding t5 và t6):
//   (1) ST-khoang-gia-error: lấy đúng phần tử RegionError mà trang danh sách và trang một căn trả về, cho vùng con ném lỗi trong ranh giới
//       thật trên DOM → khối lỗi «Không tải được …» có nút «Thử lại»; chiều đỏ: bản chép trang bỏ khung lỗi.
//   (2) dòng giá của sheet: dựng DealSheet trên DOM (sheet đi qua portal nên HTML tĩnh không có thân), đọc đúng phần tử dòng giá
//       ([data-gia-m2]) — tin suy ra in khoảng, tin m² thật giữ giá/m²; chiều đỏ: bản chép sheet bỏ nhánh khoảng.
// Tệp riêng vì cần DOM toàn cục (khuôn deals-loc-xep-hang-loi.test.tsx của CG3).
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import React, { isValidElement, type ReactElement, type ReactNode } from "react";

import type { KhoangSuyRa } from "../src/lib/deals-chi-tiet";

const APP = join(import.meta.dirname, "..");
// Bản chép tạm nằm trong .next/cache: lint và tsc không quét chỗ này.
const thuMuc = join(APP, ".next", "cache", `cg16-ban-chep-loi-${process.pid}`);
const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://may-thu/ops/deals", pretendToBeVisual: true });
const w = dom.window as unknown as Omit<Window & typeof globalThis, "matchMedia"> & { ResizeObserver: unknown; matchMedia: unknown };
class RO { observe() {} unobserve() {} disconnect() {} }
w.ResizeObserver = RO;
w.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
Object.assign(globalThis, {
  window: w, self: w, document: w.document, ResizeObserver: RO, IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} }, getComputedStyle: w.getComputedStyle.bind(w), requestAnimationFrame: w.requestAnimationFrame.bind(w),
  cancelAnimationFrame: w.cancelAnimationFrame.bind(w), IS_REACT_ACT_ENVIRONMENT: true, React,
});
for (const k of Object.getOwnPropertyNames(w)) if (/^HTML\w*Element$|^(KeyboardEvent|MouseEvent|PointerEvent|FocusEvent|Event|CustomEvent|Text|Node|Element|DocumentFragment|ShadowRoot|SVGElement|getSelection)$/.test(k)) {
  Object.defineProperty(globalThis, k, { value: (w as unknown as Record<string, unknown>)[k], configurable: true, writable: true });
}
Object.defineProperty(globalThis, "navigator", { value: w.navigator, configurable: true });
Object.assign(w.Element.prototype, { scrollIntoView() {}, getAnimations: () => [], hasPointerCapture: () => false, releasePointerCapture() {} });
process.env.DATABASE_URL ??= "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_cg16_khong_dung";

after(() => { rmSync(thuMuc, { recursive: true, force: true }); dom.window.close(); });

let nChep = 0;
/** Chép một tệp nguồn vào thư mục tạm, thay các chuỗi đã cho (mỗi chuỗi phải có mặt), import bản chép. */
async function chep(tep: string, thay: [string, string][]): Promise<Record<string, unknown>> {
  let ma = readFileSync(join(APP, tep), "utf8");
  for (const [tu, thanh] of thay) {
    assert.ok(ma.includes(tu), `bản chép không áp được: ${tu.slice(0, 60)}`);
    ma = ma.replace(tu, thanh);
  }
  ma = ma.replace(/from "\.\/([\w-]+)"/g, `from "@/components/ops/$1"`);
  const nha = join(thuMuc, `lan-${++nChep}`);
  mkdirSync(nha, { recursive: true });
  const f = join(nha, "ban-chep.tsx");
  writeFileSync(f, `import React from "react";\n${ma}`);
  return import(pathToFileURL(f).href);
}
const PHIEN: [string, string] = [`import { getSessionUser } from "@/lib/auth";`,
  `const getSessionUser = async () => ({ id: 1, email: "ops@local.test", role: "ops" }) as never;`];
const BO_KHUNG: [string, string] = [`import { RegionError } from "@/components/states/region-error";`,
  `const RegionError = ({ children }: { children?: React.ReactNode; what?: string; leading?: React.ReactNode }) => <>{children}</>;`];

/** Phần tử RegionError (thật) trong cây trang trả về. */
function timKhung(n: ReactNode, RE: unknown): ReactElement<Record<string, unknown>> | null {
  if (Array.isArray(n)) { for (const x of n) { const r = timKhung(x, RE); if (r) return r; } return null; }
  if (!isValidElement(n)) return null;
  if (n.type === RE) return n as ReactElement<Record<string, unknown>>;
  return timKhung((n.props as { children?: ReactNode }).children, RE);
}
/** Tên các thành phần đọc dữ liệu nằm dưới khung (qua Suspense). */
function tenDuoi(n: ReactNode, ra: string[] = []): string[] {
  if (Array.isArray(n)) { for (const x of n) tenDuoi(x, ra); return ra; }
  if (!isValidElement(n)) return ra;
  if (typeof n.type === "function" && n.type.name) ra.push(n.type.name);
  return tenDuoi((n.props as { children?: ReactNode }).children, ra);
}

async function veDom(node: ReactNode) {
  const { createRoot } = await import("react-dom/client");
  const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
  const router = { refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} };
  document.body.innerHTML = "<div id=root></div>";
  const root = createRoot(document.getElementById("root")!, { onCaughtError() {}, onUncaughtError() {} });
  const im = console.error;
  console.error = () => {};
  try {
    await React.act(async () => { root.render(<AppRouterContext.Provider value={router as never}>{node}</AppRouterContext.Provider>); });
  } finally { console.error = im; }
  return () => React.act(async () => root.unmount());
}

/** Trang trả về khung RegionError bọc thành phần đọc dữ liệu; cho vùng ném lỗi → khối lỗi có «Thử lại». */
async function kiemKhungLoi(trang: { default: (p: never) => Promise<ReactNode> }, p: unknown, docDuLieu: string[], ten: string) {
  const { RegionError } = await import("../src/components/states/region-error");
  const khung = timKhung(await trang.default(p as never), RegionError);
  assert.ok(khung, `CG16-AC-8 ${ten}: trang không bọc vùng dữ liệu trong khung lỗi`);
  const duoi = tenDuoi(khung.props.children as ReactNode);
  assert.ok(docDuLieu.some((x) => duoi.includes(x)), `CG16-AC-8 ${ten}: khung lỗi không bọc thành phần đọc dữ liệu (${duoi.join(", ")})`);
  const Nem = () => { throw new Error("cg16-bang-moi-loi"); };
  const go = await veDom(<RegionError what={khung.props.what as string} leading={khung.props.leading as ReactNode}><Nem /></RegionError>);
  try {
    const alert = document.querySelector('[role="alert"]');
    assert.match(alert?.textContent ?? "", /Không tải được/, `CG16-AC-8 ${ten}: không hiện khối lỗi`);
    const nut = [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Thử lại");
    assert.ok(nut, `CG16-AC-8 ${ten}: khối lỗi thiếu nút «Thử lại»`);
  } finally { await go(); }
}

test("CG16-AC-8 ST-khoang-gia-error: danh sách và trang một căn hiện khối lỗi có «Thử lại» trên DOM; chiều đỏ bỏ khung lỗi", async () => {
  const ds = await chep("src/app/ops/deals/page.tsx", [PHIEN]);
  await kiemKhungLoi(ds as never, { searchParams: Promise.resolve({ kind: "sale" }) }, ["DealsTrangContent", "DealsContent"], "danh sách");
  const mot = await chep("src/app/ops/deals/[offerId]/page.tsx", [PHIEN]);
  await kiemKhungLoi(mot as never, { params: Promise.resolve({ offerId: "cg16-o" }) }, ["DealContent"], "trang một căn");
  const dsDo = await chep("src/app/ops/deals/page.tsx", [PHIEN, BO_KHUNG]);
  await assert.rejects(kiemKhungLoi(dsDo as never, { searchParams: Promise.resolve({ kind: "sale" }) }, ["DealsTrangContent"], "danh sách"),
    /CG16-AC-8 danh sách: trang không bọc vùng dữ liệu trong khung lỗi/);
  const motDo = await chep("src/app/ops/deals/[offerId]/page.tsx", [PHIEN, BO_KHUNG]);
  await assert.rejects(kiemKhungLoi(motDo as never, { params: Promise.resolve({ offerId: "cg16-o" }) }, ["DealContent"], "trang một căn"),
    /CG16-AC-8 trang một căn: trang không bọc vùng dữ liệu trong khung lỗi/);
});

// ---------- dòng giá của sheet ----------
const M = 1_000_000;
const KHOANG: KhoangSuyRa = { low: 29.4 * M, high: 39.2 * M, areaP10: 60, areaP90: 80, areaN: 40, pnNhom: 2, n: 74, trungVi: 60 * M,
  p20: 40 * M, duoiPct: 34.7, nhan: "gia-tot-suy-ra", lyDo: null, canXacMinh: false, bedrooms: 2, kind: "sale", tenDuAn: "Khu thử" };
/** DealHang tối thiểu (cùng khuôn với khoang-gia-m2-suy-ra.test.tsx). */
const hang = (k: KhoangSuyRa | null, offerId: string) => ({
  offerId, source: "S03", priceVnd: 2.352e9, areaM2: k ? null : 60, pricePerm2: k ? null : 4e7, bedrooms: 2, phuong: "Phường thử",
  areaPath: "/vn/x", medianPerm2: k ? null : 6e7, rulerN: k ? null : 74, discountPct: k ? k.duoiPct : 33.3, suspect: false, confidence: "high",
  firstSeen: "2026-11-01", lastSeen: "2026-11-07", nReposts: 1, sellerName: null, sellerPhone: null, groupName: null, brokerNAds: null,
  brokerMedianGap: null, propertyType: "apartment", block: null, floor: null, unit: null, streetNumber: null, street: null, district: null,
  images: [], postTextFull: null, roiDanhSach: null, ten: "Căn thử", thieu: [], cau: null, tel: null, sdt: null, xemAnh: false,
  rank: k ? { n: null, median: null, p20: null, pct: null, below: null, label: null, needsVerification: false, bedroomsGroup: null, reason: "thieu-gia", metric: null, level: null, node: null, nodeName: null }
    : { n: 74, median: 6e7, p20: 4e7, pct: 5, below: 33.3, label: "gia-tot", needsVerification: false, bedroomsGroup: 2, reason: null, metric: "gia-m2", level: "du_an", node: "1", nodeName: "Khu thử" },
  khoangSuyRa: k, daiM2: k ? { p10: k.areaP10, p90: k.areaP90 } : null,
});

async function dongGia(Sheet: unknown, d: unknown, rows: unknown[]): Promise<string | null> {
  const C = Sheet as (p: Record<string, unknown>) => ReactNode;
  const go = await veDom(<C d={d} rows={rows} xemNoiDung mayThu viTri={0} tong={rows.length} onChuyen={() => {}} onMoCan={() => {}} onOpenChange={() => {}} />);
  try {
    const els = [...document.querySelectorAll("[data-gia-m2]")];
    assert.equal(els.length, 1, `CG16-AC-8 sheet phải có đúng một dòng giá/m² (thấy ${els.length})`);
    return els[0].textContent?.trim() ?? null;
  } finally { await go(); }
}
async function kiemDongGia(Sheet: unknown) {
  const suy = hang(KHOANG, "cg16-suy"), that = hang(null, "cg16-that");
  const rows = [that, suy];
  assert.equal(await dongGia(Sheet, suy, rows), "29–39 tr/m² · suy ra", "CG16-AC-8 sheet dòng giá của tin suy ra không in khoảng");
  assert.equal(await dongGia(Sheet, that, rows), "40 tr/m²", "CG16-AC-8 sheet dòng giá của tin m² thật đổi");
}

test("CG16-AC-8 dòng giá của sheet trên DOM: tin suy ra in khoảng, tin m² thật giữ giá/m²; chiều đỏ bỏ nhánh khoảng", async () => {
  const { DealSheet } = await import("../src/components/ops/deal-sheet");
  await kiemDongGia(DealSheet);
  const dot = await chep("src/components/ops/deal-sheet.tsx",
    [["{trM2(d.pricePerm2) ?? (d.khoangSuyRa ? chuKhoangGiaM2(d.khoangSuyRa) : null)}", "{trM2(d.pricePerm2)}"]]);
  await assert.rejects(kiemDongGia(dot.DealSheet), /CG16-AC-8 sheet dòng giá của tin suy ra không in khoảng/);
});
