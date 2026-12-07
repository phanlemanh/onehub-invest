// deals-dac-diem-o.test.tsx — hồ sơ huong-view-noi-that (CG12) E8 · AC-8: số phủ nằm TRONG từng ô lọc, không gom về một dòng chung.
// Thuần jsdom, không DB. Chiều đỏ: cùng dữ liệu, bốn số dời ra một dòng dưới thanh lọc thì thước gọi tên cả bốn ô.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import { LOC_DAC_DIEM, MA_DAC_DIEM, type DacDiemTrang, type ThamSoDeal } from "@/lib/deals-chi-tiet";
import { DealsBoLocKhiLoi } from "@/components/ops/deals-grid";

const SO = [477, 424, 1398, 826], Y = 2053;
const dacDiem = {
  co: true,
  phu: Object.fromEntries(LOC_DAC_DIEM.map(({ truc }, i) => [truc, { x: SO[i], y: Y, theoGiaTri: Object.fromEntries(MA_DAC_DIEM[truc].map((v) => [v, 1])) }])),
} as unknown as DacDiemTrang;
const thamSo = { location: null, project: null, type: "apartment", kind: "sale", tab: "all", page: 1, size: 15 } as unknown as ThamSoDeal;
const dung = () => new JSDOM(renderToStaticMarkup(<DealsBoLocKhiLoi thamSo={thamSo} dacDiem={dacDiem} />)).window.document;
const so = (n: number) => n.toLocaleString("vi-VN").replace(/\./g, "[.,]?");

/** Ô nào không mang đúng số của mình, hoặc mang thêm số của ô khác. */
function oSai(dom: Document): string[] {
  return LOC_DAC_DIEM.filter(({ nhan }, i) => {
    const chu = dom.querySelector(`[aria-label="${nhan}"]`)?.closest("[data-slot=field]")?.textContent ?? "";
    return !new RegExp(`Có giá trị ${so(SO[i])} / ${so(Y)} tin`).test(chu) || (chu.match(/Có giá trị/g) ?? []).length !== 1;
  }).map(({ nhan }) => nhan);
}

test("HVN-AC-8 số phủ nằm trong từng ô Hướng, View, Nội thất, Pháp lý; nút mở nối mô tả", () => {
  const dom = dung();
  assert.deepEqual(oSai(dom), [], "HVN-AC-8: ô thiếu số phủ của mình");
  assert.equal(dom.querySelector("[data-deals-phu]"), null, "HVN-AC-8: còn dòng số phủ chung");
  for (const { nhan } of LOC_DAC_DIEM) {
    const id = dom.querySelector(`[aria-label="${nhan}"]`)?.getAttribute("aria-describedby");
    assert.match(dom.getElementById(id ?? "")?.textContent ?? "", /^Có giá trị /, `HVN-AC-8: ô ${nhan} không nối mô tả`);
  }
});

test("HVN-AC-8 chiều đỏ: dời bốn số ra một dòng chung thì cả bốn ô bị gọi tên", () => {
  const dom = dung();
  const chung = dom.createElement("p");
  for (const p of [...dom.querySelectorAll("[data-slot=field-description]")]) { chung.textContent += ` ${p.textContent}`; p.remove(); }
  dom.querySelector("[data-deals-bo-loc]")!.append(chung);
  assert.deepEqual(oSai(dom), LOC_DAC_DIEM.map((o) => o.nhan));
});

test("HVN-AC-8 ô đang chọn chỉ hiện nhãn, không kèm số căn (nhãn kèm số bị cắt ở 390 px)", () => {
  const t = { ...thamSo, legal: "hop_dong_mua_ban" } as unknown as ThamSoDeal;
  const dom = new JSDOM(renderToStaticMarkup(<DealsBoLocKhiLoi thamSo={t} dacDiem={dacDiem} />)).window.document;
  const chu = dom.querySelector('[aria-label="Pháp lý"]')?.textContent ?? "";
  assert.match(chu, /Hợp đồng mua bán/);
  assert.doesNotMatch(chu, /\(\d/, "HVN-AC-8: ô đang chọn còn kèm số căn");
});
