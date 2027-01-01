// luat-danh-ba.test.tsx — LC3 (_acceptance/kiem-luat-cau-truc-hang-dem, AC-7): khối «Luật cấu trúc danh bạ» của /ops/quality. Không DB, không mạng.
// Dòng thử do chính hàm dựng dòng của lệnh đo ghi ra (`dungDong`), nên bên ghi đổi khuôn thì ca ở đây đỏ.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { JSDOM } from "jsdom"
import type { ReactNode } from "react"

import { LUAT, LY_DO, dungDong } from "../../pipeline/lib/luat-danh-ba.mjs"
import { LUAT_DANH_BA_SQL, gomLuatDanhBa, loadLuatDanhBa, type DongLuat, type LuatDanhBaKetQua } from "../src/lib/ops/quality-luat-danh-ba"

const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://localhost:3462/ops/quality" })
const G = {
  window: dom.window,
  self: dom.window,
  document: dom.window.document,
  HTMLElement: dom.window.HTMLElement,
  Element: dom.window.Element,
  Node: dom.window.Node,
  IS_REACT_ACT_ENVIRONMENT: true,
  requestAnimationFrame: (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 0),
  cancelAnimationFrame: (id: number) => clearTimeout(id),
  getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
  MutationObserver: dom.window.MutationObserver,
  ResizeObserver: class {
    cb: ResizeObserverCallback
    constructor(cb: ResizeObserverCallback) {
      this.cb = cb
    }
    observe(el: Element) {
      this.cb([{ target: el, contentRect: { width: 320, height: 96 } } as unknown as ResizeObserverEntry], this as unknown as ResizeObserver)
    }
    unobserve() {}
    disconnect() {}
  },
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
}
Object.assign(globalThis, G)
dom.window.matchMedia = G.matchMedia as unknown as typeof dom.window.matchMedia
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true })

let goc: { render: (n: ReactNode) => void; unmount: () => void } | null = null
let soLanLamMoi = 0
const router = { refresh: () => void soLanLamMoi++, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} }
async function ve(node: ReactNode) {
  const React = await import("react")
  Object.assign(globalThis, { React })
  const { createRoot } = await import("react-dom/client")
  const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime")
  const cu = goc
  if (cu) await React.act(async () => cu.unmount())
  document.body.innerHTML = "<div id=root></div>"
  const r = createRoot(document.getElementById("root")!)
  goc = r
  await React.act(async () => r.render(<AppRouterContext.Provider value={router as never}>{node}</AppRouterContext.Provider>))
  return document.getElementById("root")!
}
const khoi = async (ketQua: LuatDanhBaKetQua) => {
  const { LuatDanhBa } = await import("../src/components/ops/quality/luat-danh-ba")
  return ve(<LuatDanhBa ketQua={ketQua} />)
}
const chu = (el: Element | null | undefined) => (el?.textContent ?? "").replace(/\s+/g, " ").trim()

// ---------- dòng thử ----------
const ngay = (i: number) => new Date(Date.UTC(2027, 0, 3 + i)).toISOString().slice(0, 10)
/** 12:00 giờ VN của một ngày. */
const trua = (d: string) => Date.parse(`${d}T05:00:00Z`)
const PHU: Record<string, Record<string, number>> = {
  L2: { trung: 1 }, L3: { phan_khu: 1, can_xet: 3, loai_hang: 7 }, L4: { can: 18054, chua_khai: 2, day_s09: 0 }, L6: { co_can: 17 },
  L7: { sai_loai: 3, tin_sai_loai: 707, nghi: 0, tin_nghi: 0, lech: 2, tin_lech: 8 }, L8: { tin: 0, chua_duyet: 170 },
}
/** Một đêm: số vi phạm của từng luật, hay câu «vì sao» khi không đo được. */
type Dem = Record<string, number | string>
const NEN: Dem = { L1: 3, L2: 26, L3: 4, L4: 41, L5: 5, L6: 19, L7: 5, L8: 0 }
type DongGoc = { check_name: string; status: string; detail: { ngay: string; so: number | null } }
function ghi(dem: Record<string, Dem>): { dong: DongLuat[]; goc: DongGoc[] } {
  const cu: { ma: string; ngay: string; detail: unknown }[] = []
  const goc: DongGoc[] = []
  for (const [d, so] of Object.entries(dem)) {
    const vao = LUAT.map(({ ma, ban }: { ma: string; ban: number }) => {
      const v = so[ma]
      return typeof v === "string"
        ? { ma, ban, khoa: null, daXet: 0, phu: {}, lyDo: v }
        : { ma, ban, khoa: Array.from({ length: v }, (_, i) => ({ k: `${ma}:${i}`, ten: `Vật ${ma} số ${i + 1}` })), daXet: 100, phu: PHU[ma] ?? {}, lyDo: null }
    })
    const ra = dungDong(vao, cu, d) as DongGoc[]
    for (const r of ra) cu.push({ ma: r.check_name.split(":")[1], ngay: d, detail: r.detail })
    goc.push(...ra)
  }
  return { goc, dong: goc.map((r) => ({ check_name: r.check_name, status: r.status, detail: JSON.stringify(r.detail), ngay_ghi: r.detail.ngay })) }
}
/** Mười bốn ngày: ngày 5 không đo, L4 hỏng ở ngày 8, đêm cuối L6 thêm một toà, L7 hết giờ. */
const CUOI = ngay(13)
const HAI_TUAN = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [ngay(i), { ...NEN, ...(i === 7 ? { L4: LY_DO.cauHong } : {}), ...(i === 13 ? { L6: 20, L7: LY_DO.hetGio } : {}) }] as const).filter((_, i) => i !== 4))
const HT = ghi(HAI_TUAN)
const duLieu = (dong: DongLuat[], luc = trua(CUOI)) => ({ ok: true as const, data: gomLuatDanhBa(dong, luc) })
const o = (el: Element) => [...el.querySelectorAll("[data-luat]")]
const oCua = (el: Element, ma: string) => el.querySelector(`[data-luat="${ma}"]`)!
const soCua = (el: Element, ma: string) => chu(oCua(el, ma).querySelector("[data-luat-so]"))
const nhanCua = (el: Element, ma: string) => chu(oCua(el, ma).querySelector("[data-luat-nhan]"))
const VI = new Intl.NumberFormat("vi-VN")

/** Số trên tám ô phải bằng dòng đã lưu của ngày cuối. */
function soVoiDong(el: Element, goc: DongGoc[], d: string) {
  const cuoi = goc.filter((r) => r.detail.ngay === d)
  assert.equal(cuoi.length, 8)
  for (const r of cuoi) assert.equal(soCua(el, r.check_name.split(":")[1]), r.detail.so === null ? "—" : VI.format(r.detail.so), r.check_name)
}

test("LC3-AC-7/tam-o: tám ô, tên bằng lời, số bằng dòng đã lưu, đỏ lên đầu rồi vàng, không đo được, đạt", async () => {
  const el = await khoi(duLieu(HT.dong))
  assert.deepEqual(o(el).map((x) => x.getAttribute("data-luat")), ["L6", "L1", "L2", "L3", "L4", "L5", "L7", "L8"])
  soVoiDong(el, HT.goc, CUOI)
  const TEN = {
    L1: "Nút loại toà trong cây dự án", L2: "Dự án lồng tên dự án khác, chưa rõ quan hệ", L3: "Tên mang loại hình", L4: "Khu thấp tầng đang ghi thành một toà",
    L5: "Phân khu trùng tên trong một dự án", L6: "Toà treo thẳng dưới dự án đã có phân khu", L7: "Tin trỏ sai chỗ trong cây", L8: "Dự án chưa duyệt mà đã nhận tin",
  }
  for (const [ma, ten] of Object.entries(TEN)) assert.ok(chu(oCua(el, ma)).includes(ten), ma)
  assert.match(chu(oCua(el, "L4")), /18\.054 căn/)
  assert.match(chu(oCua(el, "L8")), /170 dự án chưa duyệt/)
})
test("LC3-AC-7/bon-nhan: bốn nhãn kết quả bằng chữ, kèm số mới và cũ, lý do khi không đo được", async () => {
  const el = await khoi(duLieu(HT.dong))
  assert.deepEqual(["L6", "L1", "L7", "L8"].map((m) => nhanCua(el, m)), ["Không đạt", "Còn vi phạm cũ", "Không đo được", "Đạt"])
  assert.match(chu(oCua(el, "L6")), /1 mới, 19 cũ/)
  assert.match(chu(oCua(el, "L1")), /0 mới, 3 cũ/)
  assert.match(chu(oCua(el, "L7")), /hết giờ/)
})
test("LC3-AC-7/vi-du: tối đa năm ví dụ, chỗ mới đứng đầu và có chữ «mới»", async () => {
  const el = await khoi(duLieu(HT.dong))
  const vd = [...oCua(el, "L6").querySelectorAll("[data-luat-vi-du] li")].map(chu)
  assert.equal(vd.length, 5)
  assert.match(vd[0], /Vật L6 số 20.*mới/)
  assert.ok(vd.slice(1).every((x) => !x.includes("mới")))
  assert.equal(oCua(el, "L8").querySelectorAll("[data-luat-vi-du] li").length, 0)
})
test("LC3-AC-7/ngay-ho: ngày không đo và luật không đo được để hở, không vẽ thành 0", async () => {
  const { data } = duLieu(HT.dong)
  const l4 = data.o.find((x) => x.ma === "L4")!
  assert.equal(l4.ngay.length, 14)
  assert.deepEqual(l4.ngay.filter((n) => n.so === null).map((n) => n.day), [ngay(4), ngay(7)])
  assert.ok(l4.ngay.every((n) => n.so === null || n.so === 41))
  const el = await khoi({ ok: true, data })
  const cot = [...el.querySelectorAll("table thead th")].findIndex((h) => chu(h).startsWith("Khu thấp tầng"))
  const hang = [...el.querySelectorAll("table tbody tr")].map((r) => chu(r.children[cot]))
  assert.deepEqual([hang[4], hang[7], hang[0]], ["Không có số", "Không có số", "41"])
  // Đường đứt thành ba đoạn: hai chỗ hở.
  const duong = oCua(el, "L4").querySelector(".recharts-line-curve")?.getAttribute("d") ?? ""
  assert.equal(duong.match(/M/g)?.length, 3, duong)
  assert.ok(oCua(el, "L4").querySelector(".recharts-reference-line"), "phải có vạch mức 0")
})
test("LC3-AC-7/mot-ngay: đêm đầu chỉ có một chấm", async () => {
  const d = ngay(0)
  const el = await khoi(duLieu(ghi({ [d]: NEN }).dong, trua(d)))
  assert.equal(oCua(el, "L1").querySelectorAll(".recharts-line-dot").length, 1)
  assert.equal(nhanCua(el, "L1"), "Còn vi phạm cũ")
})
test("LC3-AC-7/dang-tai: khung đang tải có tám ô và báo cho trình đọc màn hình", async () => {
  const { LuatDanhBaSkeleton } = await import("../src/components/ops/quality/luat-danh-ba")
  const el = await ve(<LuatDanhBaSkeleton />)
  assert.equal(el.querySelectorAll("[data-luat-khung]").length, 8)
  assert.equal(el.querySelector('[role="status"]')?.getAttribute("aria-label"), "Đang tải luật cấu trúc danh bạ")
})
test("LC3-AC-7/chua-co: chưa có dòng nào thì nói khi nào có số, không hiện số 0", async () => {
  const el = await khoi(duLieu([]))
  assert.match(chu(el), /Chưa có số.*06:00/)
  assert.equal(o(el).length, 0)
})
test("LC3-AC-7/doc-hong: đọc hỏng thì báo lỗi kèm «Thử lại», không lộ câu lỗi của DB", async () => {
  const cu = console.error
  const log: unknown[][] = []
  console.error = (...a: unknown[]) => void log.push(a)
  let kq: LuatDanhBaKetQua
  try {
    kq = await loadLuatDanhBa({ query: async () => { throw new Error("relation bí-mật") } }, trua(CUOI))
  } finally { console.error = cu }
  assert.deepEqual(kq, { ok: false })
  assert.equal(log.length, 1)
  const el = await khoi(kq)
  assert.ok(el.querySelector('[role="alert"]'))
  assert.ok(!chu(el).includes("bí-mật"))
  const nut = [...el.querySelectorAll("button")].find((b) => chu(b) === "Thử lại")!
  const truoc = soLanLamMoi
  nut.click()
  assert.equal(soLanLamMoi, truoc + 1)
})
test("LC3-AC-7/dung-do: bước đo đứng thì ghi «Chưa đo từ ngày …»; hôm nay chưa tới giờ đo thì không", async () => {
  const el = await khoi(duLieu(HT.dong, trua(ngay(16))))
  assert.match(chu(el), /Chưa đo từ ngày 17\/01/)
  assert.equal(o(el).length, 8, "số cũ vẫn hiện")
  assert.doesNotMatch(chu(await khoi(duLieu(HT.dong, trua(ngay(14))))), /Chưa đo từ ngày/)
})
test("LC3-AC-7/hong-json: dòng của một luật hỏng thì chỉ ô ấy báo, bảy ô kia giữ số", async () => {
  for (const hong of ["{hỏng", "null", JSON.stringify({ ngay: CUOI, so: "3" }), null]) {
    const dong = HT.dong.map((r) => (r.check_name.endsWith(":L1") && r.ngay_ghi === CUOI ? { ...r, detail: hong } : r))
    const el = await khoi(duLieu(dong))
    assert.equal(o(el).length, 8)
    assert.deepEqual([soCua(el, "L1"), nhanCua(el, "L1")], ["—", "Không đo được"])
    assert.match(chu(oCua(el, "L1")), /dòng đã lưu không đọc được/)
    assert.deepEqual([soCua(el, "L2"), soCua(el, "L4")], ["26", "41"])
  }
})
test("LC3-AC-7/thieu-dong: ngày cuối thiếu dòng của một luật thì ô ấy báo, không mượn số ngày trước", async () => {
  const el = await khoi(duLieu(HT.dong.filter((r) => !(r.check_name.endsWith(":L2") && r.ngay_ghi === CUOI))))
  assert.deepEqual([soCua(el, "L2"), nhanCua(el, "L2")], ["—", "Không đo được"])
})
test("LC3-AC-7/ghi-lai: hai dòng cùng ngày thì lấy dòng ghi sau", async () => {
  const them = ghi({ [CUOI]: { ...NEN, L1: 9 } }).dong.find((r) => r.check_name.endsWith(":L1"))!
  assert.equal(soCua(await khoi(duLieu([...HT.dong, them])), "L1"), "9")
})
test("LC3-AC-7/cau-doc: câu đọc chỉ chạm dq_check_results và chỉ tám tên kiểm của khối", async () => {
  const goi: [string, unknown[] | undefined][] = []
  const kq = await loadLuatDanhBa({ query: async (s: string, t?: unknown[]) => { goi.push([s, t]); return { rows: HT.dong } } }, trua(CUOI))
  assert.ok(kq.ok && kq.data.o.length === 8)
  assert.deepEqual(goi, [[LUAT_DANH_BA_SQL, [LUAT.map((l: { ma: string }) => `luat-danh-ba:${l.ma}`).sort()]]])
  assert.deepEqual([...LUAT_DANH_BA_SQL.matchAll(/\b(?:FROM|JOIN)\s+([a-z_]+)/g)].map((m) => m[1]).filter((b) => b !== "dq_check_results"), [])
})
test("LC3-AC-7/gan-trang: khối đứng trên trang Chất lượng, ngay trước bảng «Kiểm chất lượng», lỗi và lúc tải chỉ ở khối", () => {
  const trang = readFileSync(new URL("../src/app/ops/quality/page.tsx", import.meta.url), "utf8")
  assert.match(trang, /<RegionError what="luật cấu trúc danh bạ">\s*<Suspense fallback=\{<LuatDanhBaSkeleton \/>\}>\s*<LuatDanhBaKhoi nowMs=\{requestTime\(\)\} \/>\s*<\/Suspense>\s*<\/RegionError>\s*(?:\{\/\*[^}]*\*\/\}\s*)?<DqChecksTable /)
  assert.match(trang, /<LuatDanhBa ketQua=\{await loadLuatDanhBa\(pool, nowMs\)\} \/>/)
})
test("LC3-AC-7/chieu-do: đổi một số trong dòng thì phép so số đỏ và gọi tên luật", async () => {
  const dong = HT.dong.map((r) => (r.check_name.endsWith(":L2") && r.ngay_ghi === CUOI ? { ...r, detail: r.detail!.replace('"so":26', '"so":27') } : r))
  assert.notDeepEqual(dong, HT.dong)
  const el = await khoi(duLieu(dong))
  assert.throws(() => soVoiDong(el, HT.goc, CUOI), /luat-danh-ba:L2/)
})
