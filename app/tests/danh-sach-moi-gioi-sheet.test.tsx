// danh-sach-moi-gioi-sheet.test.tsx — hồ sơ danh-sach-moi-gioi (NG3): sheet xem nhanh người dựng trong DOM, bấm phím thật, đếm đường
// router nhận (DSM-AC-6 phần sheet) và lỗi hồ sơ chỉ thay thân sheet, bảng còn đủ hàng (DSM-AC-8 phần sheet). Tệp riêng vì cần DOM
// toàn cục; không chạm DB. Phần máy chủ (sheet nhận đúng người qua page thật, chiều đỏ) ở danh-sach-moi-gioi.test.tsx.
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { JSDOM, VirtualConsole } from "jsdom"
import React, { act } from "react"

const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://may-thu/ops/people", pretendToBeVisual: true, virtualConsole: new VirtualConsole() })
const w = dom.window as unknown as Omit<Window & typeof globalThis, "matchMedia"> & { ResizeObserver: unknown; matchMedia: unknown }
class RO {
  observe() {}
  unobserve() {}
  disconnect() {}
}
w.ResizeObserver = RO
w.matchMedia = (q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })
Object.assign(globalThis, {
  window: w,
  document: w.document,
  ResizeObserver: RO,
  getComputedStyle: w.getComputedStyle.bind(w),
  requestAnimationFrame: w.requestAnimationFrame.bind(w),
  cancelAnimationFrame: w.cancelAnimationFrame.bind(w),
  IS_REACT_ACT_ENVIRONMENT: true,
  React,
  self: w,
  NodeFilter: (w as unknown as { NodeFilter: unknown }).NodeFilter,
})
for (const k of Object.getOwnPropertyNames(w))
  if (/^HTML\w*Element$|^(KeyboardEvent|MouseEvent|PointerEvent|FocusEvent|InputEvent|Event|CustomEvent|Text|Node|Element|DocumentFragment|ShadowRoot|SVGElement|getSelection|MutationObserver|IntersectionObserver)$/.test(k))
    Object.assign(globalThis, { [k]: (w as unknown as Record<string, unknown>)[k] })
Object.defineProperty(globalThis, "navigator", { value: w.navigator, configurable: true })
Object.assign(w.Element.prototype, { scrollIntoView() {}, getAnimations: () => [], hasPointerCapture: () => false, setPointerCapture() {}, releasePointerCapture() {} })
process.env.DATABASE_URL ??= "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_dsm_sheet_khong_dung"

after(() => dom.window.close())

const nap = async () => ({
  createRoot: (await import("react-dom/client")).createRoot,
  AppRouterContext: (await import("next/dist/shared/lib/app-router-context.shared-runtime")).AppRouterContext,
  PeopleSheet: (await import("../src/components/ops/people/people-sheet")).PeopleSheet,
  DanhSachMoiGioi: (await import("../src/components/ops/people/people-view")).DanhSachMoiGioi,
  LOC_TRONG: (await import("../src/lib/ops/people-loc-url")).LOC_TRONG,
  PeopleFilters: (await import("../src/components/ops/people/people-filters")).PeopleFilters,
  LocDuAn: (await import("../src/components/ops/people/people-filters")).LocDuAn,
})
let m: Awaited<ReturnType<typeof nap>>
before(async () => {
  m = await nap()
})

const K = (n: number) => `pty_${String(n).padStart(26, "0")}`
type HangMoiGioi = import("../src/components/ops/people/people-text").HangMoiGioi
const hang = (n: number): HangMoiGioi => ({
  partyKey: K(n),
  source: "S03",
  an: false,
  ten: `Người ${n}`,
  sdt: null,
  tel: null,
  sdtMuc: null,
  mucLienHe: "khong",
  khuChinh: null,
  duAnChinh: null,
  tinSong: 5,
  tinMoi30: 1,
  lanCuoi: "2026-12-10T03:00:00Z",
  diem: 0.5,
  diemTheoKhu: null,
  loiGiai: "Điểm 0,50",
  coNg1: true,
})

/** Dựng `el` dưới router giả; trả đường router nhận và hàm dỡ. */
async function dung(el: React.ReactNode) {
  const day: string[] = []
  const router = { refresh() {}, push: (u: string) => void day.push(u), replace() {}, back() {}, forward() {}, prefetch() {} }
  const goc = document.createElement("div")
  document.body.appendChild(goc)
  const root = m.createRoot(goc)
  await act(async () => {
    root.render(<m.AppRouterContext.Provider value={router as never}>{el}</m.AppRouterContext.Provider>)
  })
  await act(async () => {
    await new Promise((r) => setTimeout(r, 30))
  })
  const do_ = async () => {
    await act(async () => root.unmount())
    goc.remove()
    document.body.innerHTML = ""
  }
  return { day, do_ }
}
const sheet = () => document.querySelector<HTMLElement>("[data-people-sheet]")
async function phim(key: string) {
  const s = sheet()
  assert.ok(s, "DSM-AC-6 sheet không mở")
  await act(async () => {
    s.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }))
  })
}

test("DSM-AC-6 sheet: thân đúng người, «Mở hồ sơ» đúng đường, j sang người kế, k về người trước, biên đứng yên", async () => {
  const href = (n: number) => `/ops/people?source=S03&person=${K(n)}`
  const { day, do_ } = await dung(
    <m.PeopleSheet partyKey={K(2)} ten="Người 2" source="S03" viTri={1} tong={3} truoc={href(1)} sau={href(3)} dong="/ops/people?source=S03">
      <div data-ho-so-than={K(2)} />
    </m.PeopleSheet>,
  )
  try {
    assert.equal(sheet()?.getAttribute("data-people-sheet"), K(2), "DSM-AC-6 sheet mở sai người")
    assert.equal(document.querySelector("[data-ho-so-than]")?.getAttribute("data-ho-so-than"), K(2), "DSM-AC-6 sheet mở sai người")
    assert.equal(document.querySelector("[data-people-mo-ho-so]")?.getAttribute("href"), `/ops/people/${K(2)}`, "DSM-AC-6 «Mở hồ sơ» sai đường")
    assert.match(sheet()?.textContent ?? "", /Mở hồ sơ/)
    await phim("j")
    assert.deepEqual(day, [href(3)], "DSM-AC-6 j không sang người kế")
    await phim("k")
    assert.deepEqual(day, [href(3), href(1)], "DSM-AC-6 k không về người trước")
  } finally {
    await do_()
  }
  // Biên trang: người đầu không có «trước», người cuối không có «kế».
  const dau = await dung(
    <m.PeopleSheet partyKey={K(1)} ten={null} source="S03" viTri={0} tong={3} truoc={null} sau={href(2)} dong="/ops/people?source=S03">
      <div data-ho-so-than={K(1)} />
    </m.PeopleSheet>,
  )
  try {
    assert.match(sheet()?.textContent ?? "", new RegExp(K(1)), "DSM-AC-6 vai ẩn tên phải hiện khoá người ở đầu sheet")
    await phim("k")
    assert.deepEqual(dau.day, [], "DSM-AC-6 k ở người đầu trang phải đứng yên")
  } finally {
    await dau.do_()
  }
})

function Nem(): React.ReactNode {
  throw new Error("hồ sơ giả hỏng")
}

test("DSM-AC-8 sheet: hồ sơ ném lỗi → «Thử lại» trong sheet, bảng còn đủ hàng", async () => {
  const rows = [hang(1), hang(2), hang(3)]
  const goc = console.error
  console.error = () => {}
  const { do_ } = await dung(
    <>
      <m.DanhSachMoiGioi rows={rows} total={3} page={1} pages={1} loc={m.LOC_TRONG} coDiem boTim={false} />
      <m.PeopleSheet partyKey={K(2)} ten="Người 2" source="S03" viTri={1} tong={3} truoc={null} sau={null} dong="/ops/people">
        <Nem />
      </m.PeopleSheet>
    </>,
  )
  try {
    assert.match(sheet()?.textContent ?? "", /Không tải được hồ sơ người/, "DSM-AC-8 lỗi hồ sơ không hiện trong sheet")
    assert.match(sheet()?.textContent ?? "", /Thử lại/, "DSM-AC-8 sheet thiếu «Thử lại»")
    assert.equal(document.querySelectorAll("[data-people-mo]").length, 3, "DSM-AC-8 lỗi hồ sơ làm mất bảng")
    assert.ok(document.querySelector("[data-people-mo-ho-so]"), "DSM-AC-8 lỗi hồ sơ làm mất «Mở hồ sơ»")
  } finally {
    console.error = goc
    await do_()
  }
})

test("DSM-AC-8 ô lọc dự án: mục lọc lỗi → «Thử lại» ngay trong ô, các ô lọc khác vẫn dùng được", async () => {
  const loc = { ...m.LOC_TRONG, source: "S03" }
  const { day, do_ } = await dung(
    <m.PeopleFilters loc={loc} sources={["S03", "S05"]} mucKhu={null} oDuAn={<m.LocDuAn loc={loc} mucDuAn={null} />} coTim coLienHe />,
  )
  try {
    const o = document.querySelector<HTMLButtonElement>("[data-people-loc-du-an-loi]")
    assert.ok(o, "DSM-AC-8 ô dự án lỗi không báo lỗi tại chỗ")
    assert.match(o.textContent ?? "", /Không tải được dự án/, "DSM-AC-8 ô dự án lỗi không báo lỗi tại chỗ")
    assert.match(o.textContent ?? "", /Thử lại/, "DSM-AC-8 ô dự án lỗi thiếu «Thử lại»")
    assert.equal(o.disabled, false, "DSM-AC-8 «Thử lại» của ô dự án bị tắt")
    const k = document.querySelector<HTMLButtonElement>("[data-people-loc-khu-loi]")
    assert.ok(k && /Thử lại/.test(k.textContent ?? "") && !k.disabled, "DSM-AC-8 ô Khu lỗi thiếu «Thử lại» tại chỗ")
    for (const nhan of ["Nguồn", "Hoạt động", "Liên hệ"])
      assert.ok(document.querySelector(`[data-people-filters] [aria-label="${nhan}"]`), `DSM-AC-8 lỗi ô dự án làm mất ô lọc ${nhan}`)
    const xoa = [...document.querySelectorAll("button")].find((b) => b.textContent === "Xoá bộ lọc")
    assert.ok(xoa, "DSM-AC-8 lỗi ô dự án làm mất «Xoá bộ lọc»")
    await act(async () => xoa.click())
    assert.deepEqual(day, ["/ops/people"], "DSM-AC-8 lỗi ô dự án làm hỏng các ô lọc khác")
  } finally {
    await do_()
  }
  // Mục lọc đọc được: ô là bộ chọn dự án, không báo lỗi.
  const tot = await dung(
    <m.PeopleFilters loc={loc} sources={["S03"]} mucKhu={null} oDuAn={<m.LocDuAn loc={loc} mucDuAn={[{ id: "16", ten: "Dự án A", soNguoi: 3 }]} />} coTim coLienHe />,
  )
  try {
    assert.equal(document.querySelector("[data-people-loc-du-an-loi]"), null, "DSM-AC-8 ô dự án báo lỗi khi mục lọc đọc được")
    assert.match(document.querySelector("[data-people-filters]")?.textContent ?? "", /Mọi dự án/, "DSM-AC-8 ô dự án không hiện bộ chọn")
  } finally {
    await tot.do_()
  }
})

const MUC_KHU = {
  thiTruong: [{ id: "vn-hcmc", ten: "TP. Hồ Chí Minh", soNguoi: 9, phuong: [{ id: "vn-hcmc-p1", ten: "Phường Một", soNguoi: 4 }] }],
  chuaBietKhu: 2,
}

/** Bấm như con trỏ thật: đủ chuỗi sự kiện mà bộ chọn lắng nghe (cùng cách tests/deals-loc-xep-hang-bam.test.tsx). */
async function bam(el: Element) {
  await act(async () => {
    for (const [ten, Lop] of [
      ["pointerdown", PointerEvent],
      ["mousedown", MouseEvent],
      ["pointerup", PointerEvent],
      ["mouseup", MouseEvent],
      ["click", MouseEvent],
    ] as const)
      el.dispatchEvent(new (Lop as typeof MouseEvent)(ten, { bubbles: true, cancelable: true, button: 0, pointerType: "mouse" } as MouseEventInit))
  })
  await act(async () => {
    await new Promise((r) => setTimeout(r, 30))
  })
}

test("DSM-AC-3 ô Khu: bấm một thị trường (nút có phường con) chọn được thị trường ấy, bấm phường chọn phường", async () => {
  const chon = async (ten: string, tim?: string) => {
    const x = await dung(<m.PeopleFilters loc={m.LOC_TRONG} sources={["S03"]} mucKhu={MUC_KHU} oDuAn={null} coTim coLienHe />)
    try {
      const nut = document.querySelector('[data-people-filters] [aria-label="Khu"]')
      assert.ok(nut, "DSM-AC-3 thiếu ô Khu")
      await bam(nut)
      const hang = (chu: string) => [...document.querySelectorAll<HTMLElement>('[role="option"]')].find((n) => n.textContent?.startsWith(chu))
      if (tim) {
        const o = document.querySelector<HTMLInputElement>('[data-slot="cascader-input"]')
        assert.ok(o, "DSM-AC-3 ô Khu thiếu ô tìm")
        await act(async () => {
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(o, tim)
          o.dispatchEvent(new Event("input", { bubbles: true }))
        })
        await act(async () => {
          await new Promise((r) => setTimeout(r, 30))
        })
      }
      const h = hang(ten)
      assert.ok(h, `DSM-AC-3 ô Khu không có mục ${ten}`)
      await bam(h)
      return x.day
    } finally {
      await x.do_()
    }
  }
  assert.deepEqual(await chon("TP. Hồ Chí Minh"), ["/ops/people?area=vn-hcmc"], "DSM-AC-3 không chọn được thị trường trong ô Khu")
  assert.deepEqual(await chon("Phường Một", "Phường Một"), ["/ops/people?area=vn-hcmc-p1"], "DSM-AC-3 không chọn được phường trong ô Khu")
})
