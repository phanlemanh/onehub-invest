// can-cung-tieu-chi-suy-ra-ve.test.tsx — hồ sơ can-cung-tieu-chi-gom-tin-suy-ra (CG22), AC-4 phần vẽ: dựng thật DealSimilar trên DOM
// (tab đọc toàn tập qua `tai`, kết quả nạp sau useEffect nên HTML tĩnh chỉ có khung tải), đọc ô giá/m² của từng hàng theo data-can-id.
// Chiều đỏ: bản chép deal-similar.tsx bỏ nhánh khoảng. Tệp riêng vì cần DOM toàn cục (khuôn khoang-gia-m2-suy-ra-loi.test.tsx).
// Số là số bịa; không tên nguồn thật.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import React, { type ComponentType } from "react";

import type { DealHang, KhoangSuyRa } from "../src/lib/deals-chi-tiet";

const APP = join(import.meta.dirname, "..");
// Bản chép tạm nằm trong .next/cache: lint và tsc không quét chỗ này.
const thuMuc = join(APP, ".next", "cache", `cg22-ban-chep-ve-${process.pid}`);
const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://may-thu/ops/deals", pretendToBeVisual: true });
const w = dom.window as unknown as Omit<Window & typeof globalThis, "matchMedia"> & { ResizeObserver: unknown; matchMedia: unknown };
class RO { observe() {} unobserve() {} disconnect() {} }
w.ResizeObserver = RO;
w.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
Object.assign(globalThis, {
  window: w, self: w, document: w.document, ResizeObserver: RO, IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
  getComputedStyle: w.getComputedStyle.bind(w), requestAnimationFrame: w.requestAnimationFrame.bind(w),
  cancelAnimationFrame: w.cancelAnimationFrame.bind(w), IS_REACT_ACT_ENVIRONMENT: true, React,
});
for (const k of Object.getOwnPropertyNames(w)) if (/^HTML\w*Element$|^(KeyboardEvent|MouseEvent|PointerEvent|FocusEvent|Event|CustomEvent|Text|Node|Element|DocumentFragment|ShadowRoot|SVGElement|getSelection)$/.test(k)) {
  Object.defineProperty(globalThis, k, { value: (w as unknown as Record<string, unknown>)[k], configurable: true, writable: true });
}
Object.defineProperty(globalThis, "navigator", { value: w.navigator, configurable: true });
Object.assign(w.Element.prototype, { scrollIntoView() {}, getAnimations: () => [], hasPointerCapture: () => false, releasePointerCapture() {} });

after(() => { rmSync(thuMuc, { recursive: true, force: true }); dom.window.close(); });

const M = 1_000_000;
const KHOANG: KhoangSuyRa = {
  nhan: "gia-tot-suy-ra", low: 29 * M, high: 39 * M, duoiPct: 35, canXacMinh: false, areaP10: 60, areaP90: 80, areaN: 40,
  pnNhom: 2, trungVi: 60 * M, n: 74, datNguong: true, lyDo: null,
} as unknown as KhoangSuyRa;
/** Một hàng của tab, đủ trường DealHang mà Hang đọc; còn lại để trống. */
const hang = (p: Partial<DealHang> & { offerId: string }): DealHang => ({
  phuong: "Phường thử", propertyType: "apartment", areaM2: null, bedrooms: 2, source: "S03", block: null, priceVnd: 2_352_000_000,
  pricePerm2: null, discountPct: 20, suspect: false, khoangSuyRa: null, xemAnh: false, images: [], ten: "", thieu: [], cau: null,
  tel: null, sdt: null, ...p,
}) as unknown as DealHang;
const GOC = hang({ offerId: "goc", areaM2: 60, pricePerm2: 45 * M });
const CAN = [
  hang({ offerId: "suy", khoangSuyRa: KHOANG, discountPct: 35 }),
  hang({ offerId: "that", areaM2: 60, pricePerm2: 40 * M }),
  hang({ offerId: "trong", discountPct: 10 }),
];

let nChep = 0;
/** Chép deal-similar.tsx, thay các chuỗi đã cho (mỗi chuỗi phải có mặt), import bản chép. */
async function chep(thay: [string, string][]): Promise<{ DealSimilar: ComponentType<Record<string, unknown>> }> {
  let ma = readFileSync(join(APP, "src/components/ops/deal-similar.tsx"), "utf8");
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

/** Vẽ tab toàn tập, chờ `tai` trả, đọc chữ ô giá/m² (cột thứ ba) của từng hàng theo data-can-id. */
async function oGia(DealSimilar: ComponentType<Record<string, unknown>>): Promise<Record<string, string>> {
  const { createRoot } = await import("react-dom/client");
  document.body.innerHTML = "<div id=root></div>";
  const root = createRoot(document.getElementById("root")!);
  const tai = async () => ({ moTa: ["Phường thử"], bo: [], tong: CAN.length, can: CAN });
  await React.act(async () => {
    root.render(<DealSimilar d={GOC} rows={[]} onMo={() => {}} cung={{ tieuChi: CAN.length, phuong: CAN.length }} tai={tai} />);
  });
  const ra: Record<string, string> = {};
  for (const tr of document.querySelectorAll("tr[data-can-id]")) {
    ra[tr.getAttribute("data-can-id")!] = tr.children[2]?.textContent?.trim() ?? "";
  }
  await React.act(async () => root.unmount());
  return ra;
}

function kiem(o: Record<string, string>) {
  assert.ok(o.suy !== undefined, `CG22-AC-4 tab không vẽ hàng suy ra: ${JSON.stringify(o)}`);
  if (!o.suy.includes("29–39 tr/m² · suy ra")) throw new Error(`CG22-AC-4 ô giá/m² dòng suy ra: ${o.suy}`);
  assert.ok(o.that.startsWith("40") && !o.that.includes("suy ra"), `CG22-AC-4 ô giá/m² dòng m² thật đổi: ${o.that}`);
  assert.ok(o.trong.startsWith("—"), `CG22-AC-4 ô giá/m² dòng không khoảng phải là «—»: ${o.trong}`);
}

test("CG22-AC-4-ve ô giá/m² của tab: dòng suy ra in khoảng, m² thật giữ giá/m², không khoảng là «—»", async () => {
  const { DealSimilar } = await import("../src/components/ops/deal-similar");
  kiem(await oGia(DealSimilar as unknown as ComponentType<Record<string, unknown>>));
});

test("CG22-AC-4-ve đột biến bỏ nhánh khoảng trong Hang — đỏ", async () => {
  const { DealSimilar } = await chep([["{!d.pricePerm2 && d.khoangSuyRa ? chuKhoangGiaM2(d.khoangSuyRa) : trM2(d.pricePerm2)}", "{trM2(d.pricePerm2)}"]]);
  const o = await oGia(DealSimilar);
  assert.throws(() => kiem(o), /CG22-AC-4 ô giá\/m² dòng suy ra: —/, "CG22-AC-4 đột biến bỏ nhánh khoảng không đỏ đúng thông điệp");
});
