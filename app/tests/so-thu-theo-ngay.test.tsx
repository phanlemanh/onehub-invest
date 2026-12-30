// so-thu-theo-ngay.test.tsx — BT34 biểu đồ số thu theo ngày: gộp dòng và dựng hình, KHÔNG cần DB (hồ sơ _acceptance/bieu-do-chuan-dau-ra-theo-ngay, E2, E3, E4, E7).
// Dòng thử sinh bằng hàm thật của C2 (fixtures/so-thu-dong.mjs). Phần cần DB ở so-thu-theo-ngay-db.test.tsx. Tên ca mở đầu bằng mã tiêu chí.
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

import { chu, dongLai, dung, lam } from "./fixtures/jsdom-hinh"
import { MUC_THAT, congNgay, dongCu, dongNgay, nhieuNgay, nhuSql } from "./fixtures/so-thu-dong.mjs"
import { banPha } from "./fixtures/so-thu-ban-pha"

type Lib = typeof import("../src/lib/so-thu-theo-ngay")
type DongDb = Parameters<typeof nhuSql>[0][number]
const HOM_NAY = "2026-12-26"
const NOW = Date.parse(`${HOM_NAY}T05:00:00Z`) // 12:00 giờ VN, sau giờ đo
let lib: Lib
let SoThuTheoNgay: typeof import("../src/components/ops/collections/so-thu-theo-ngay").SoThuTheoNgay
before(async () => {
  lib = await import("../src/lib/so-thu-theo-ngay")
  ;({ SoThuTheoNgay } = await import("../src/components/ops/collections/so-thu-theo-ngay"))
})
after(dongLai)

const gom = (dong: DongDb[], l: Lib = lib, now = NOW) => l.gomSoThu(nhuSql(dong), now)
const hinh = (dong: DongDb[], l: Lib = lib, now = NOW) => dung(<SoThuTheoNgay ketQua={{ ok: true, data: gom(dong, l, now) }} />)
const cua = (el: Element, code: string) => el.querySelector(`[data-so-thu-nguon=${code}]`)!
const ke = (n: Element, h: "cot" | "duong") => ({ line: n.querySelector(`[data-hinh=${h}] line.recharts-reference-line-line`), chu: chu(n.querySelector(`[data-hinh=${h}] .recharts-label`)) })
const ngayCuaCot = (n: Element, day: string) => n.querySelector(`[data-hinh=cot] [data-ngay="${day}"]`)!
const hangBang = (n: Element, bang: "cot" | "duong", day: string) => n.querySelector(`[data-bang=${bang}] tr[data-ngay="${day}"]`)
const mucDoi = (code: string, sua: (m: { completeness: Record<string, unknown>[]; pacing: Record<string, unknown>[] }) => void) => { const m = structuredClone(MUC_THAT[code]); sua(m); return m }
const vi = (n: number) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(n)

/** Đưa con trỏ bàn phím vào hình rồi đi tới ngày cần; trả nhãn ngày đang hiện. */
async function nhanNgay(n: Element, h: "cot" | "duong", day: string) {
  const svg = n.querySelector(`[data-hinh=${h}] svg.recharts-surface`) as unknown as HTMLElement
  await lam(() => svg.focus())
  for (let i = 0; i < 61; i++) {
    const d = n.querySelector(`[data-hinh=${h}] [data-nhan-ngay]`)
    if (d?.getAttribute("data-nhan-ngay") === day) return d
    await lam(() => { svg.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })) }, 0)
  }
  throw new Error(`không tới được ngày ${day} bằng phím mũi tên`)
}

// ---------- AC-1: hình vẽ, không phải bảng số ----------

/** Đọc ngược hình ra số: ngày theo nhãn trục ngang, số theo vạch trục dọc, đúng như mắt người đọc. */
function docHinh(n: Element, h: "cot" | "duong"): Map<string, number> {
  const goc = n.querySelector(`[data-hinh=${h}]`)!
  const nhan = [...goc.querySelectorAll("text.tabular-nums")].map((t) => ({ x: Number(t.getAttribute("x")), ms: Date.parse(`2026-${chu(t).slice(3)}-${chu(t).slice(0, 2)}T00:00:00Z`) }))
  const vach = [...goc.querySelectorAll(".recharts-yAxis-tick-labels text")].map((t) => ({ y: Number(t.getAttribute("y")), v: Number(chu(t).replace(/[.%]/g, "").replace(",", ".").replace("k", "000")) }))
  assert.ok(nhan.length >= 2 && vach.length >= 2, `${h}: trục phải có ít nhất hai nhãn`)
  const [n0, n1, v0, v1] = [nhan[0], nhan.at(-1)!, vach[0], vach.at(-1)!]
  const ngay = (x: number) => new Date(Math.round((n0.ms + ((x - n0.x) * (n1.ms - n0.ms)) / (n1.x - n0.x)) / 864e5) * 864e5).toISOString().slice(0, 10)
  const so = (y: number) => v0.v + ((y - v0.y) * (v1.v - v0.v)) / (v1.y - v0.y)
  const diem = h === "cot"
    ? [...goc.querySelectorAll("path.recharts-rectangle")].map((p) => [Number(p.getAttribute("x")) + Number(p.getAttribute("width")) / 2, Number(p.getAttribute("y"))])
    : [...goc.querySelector(".recharts-line-curve")!.getAttribute("d")!.matchAll(/[ML]([\d.]+),([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])])
  return new Map(diem.map(([x, y]) => [ngay(x), so(y)]))
}
function lechHinh(el: Element, dong: DongDb[]): string[] {
  const lech: string[] = []
  const xet = (ten: string, thay: number | undefined, dung: number) => { if (thay === undefined || Math.abs(thay - dung) > 0.12) lech.push(`${ten}: hình ${thay?.toFixed(2) ?? "trống"}, dòng ${dung}`) }
  for (const code of new Set(dong.map((d) => d.entity))) {
    const cot = docHinh(cua(el, code), "cot"), duong = docHinh(cua(el, code), "duong"), cuaMa = dong.filter((d) => d.entity === code).map((d) => JSON.parse(d.detail))
    if (cot.size !== cuaMa.length || duong.size !== cuaMa.length) lech.push(`${code}: ${cot.size} cột, ${duong.size} điểm, phải ${cuaMa.length}`)
    for (const x of cuaMa) {
      xet(`${code} cột ${x.volume.day}`, cot.get(x.volume.day), x.volume.channels.find((c: { channel: string }) => c.channel === "scan").items)
      xet(`${code} đường ${x.day}`, duong.get(x.day), x.cells.completeness.measures.find((m: { measure: string }) => m.measure !== "regions_36h").value)
    }
  }
  return lech
}
test("BT34-AC-1/hinh-ve chiều cao cột và điểm của đường đọc theo trục ra đúng số và đúng ngày của dòng", async () => {
  // S06 cần số cỡ thật: trần 150.000 làm cột của số nhỏ chạm chiều cao tối thiểu 2 px.
  const dong = nhieuNgay(HOM_NAY, 30, { sua: (c: string, _d: string, k: number) => (c === "S06" ? { thu: { items: 28000 + 100 * k } } : {}) })
  assert.deepEqual(lechHinh(await hinh(dong), dong), [])
  const lui = await banPha("? [[d.volume.day, d.volume] as const] : []))])", "? [[d.day, d.volume] as const] : []))])")
  assert.match(lechHinh(await hinh(dong, lui), dong)[0] ?? "", /^S01 cột 2026-/, "bản sao vẽ cột lệch một ngày phải đỏ")
  const nhan = await banPha("du: m ? { value: m.value,", "du: m ? { value: (m.value ?? 0) * 1.01,")
  assert.match(lechHinh(await hinh(dong, nhan), dong)[0] ?? "", /^S01 đường 2026-/, "bản sao vẽ số lệch 1% phải đỏ")
})

// ---------- AC-2: mức ----------

test("BT34-AC-2/muc chữ của đường kẻ bằng mức trong dòng mới nhất ở mọi nguồn", async () => {
  const dong = nhieuNgay(HOM_NAY, 3)
  const el = await hinh(dong)
  const tranCo: string[] = []
  for (const d of dong.slice(-7)) {
    const x = JSON.parse(d.detail), n = cua(el, d.entity)
    const tran = x.cells.pacing.measures.find((m: { measure: string }) => m.measure === "scan.max_items_per_day")
    assert.equal(ke(n, "cot").chu, tran ? `trần ${vi(tran.limit)}` : "", `${d.entity} trần`)
    if (tran) tranCo.push(d.entity)
    const du = x.cells.completeness.measures.find((m: { measure: string }) => m.measure !== "regions_36h")
    assert.equal(ke(n, "duong").chu, `mức từ ${vi(du.limit)}${du.unit === "percent" ? "%" : ""}`, `${d.entity} đủ`)
    if (!tran) assert.match(chu(n), /không có trần/, d.entity)
  }
  assert.deepEqual(tranCo, ["S01", "S02", "S06"], "ba nguồn có trần số mục")
})

/** Vị trí đường kẻ phải khớp trục dọc: nội suy từ hai vạch trục có chữ. */
function lechViTri(n: Element, h: "cot" | "duong", muc: number): number {
  const vach = [...n.querySelectorAll(`[data-hinh=${h}] .recharts-yAxis-tick-labels text`)].map((t) => ({ y: Number(t.getAttribute("y")), v: Number(chu(t).replace(/[.%]/g, "").replace(",", ".").replace("k", "000")) }))
  const [a, b] = [vach[0], vach.at(-1)!]
  return Math.abs(Number(ke(n, h).line!.getAttribute("y1")) - (a.y + ((muc - a.v) * (b.y - a.y)) / (b.v - a.v)))
}
test("BT34-AC-2/doi-muc đổi mức 200 thành 237 thì chữ và vị trí đổi theo; ngày cũ giữ mức cũ", async () => {
  const moi = mucDoi("S03", (m) => { m.completeness[0].min = 237 })
  const goc = nhieuNgay(HOM_NAY, 5, { nguon: ["S03"] })
  const el0 = await hinh(goc)
  assert.equal(ke(cua(el0, "S03"), "duong").chu, "mức từ 200")
  const y0 = ke(cua(el0, "S03"), "duong").line!.getAttribute("y1")
  assert.ok(lechViTri(cua(el0, "S03"), "duong", 200) < 1.5, "đường 200 đứng đúng chỗ trên trục")
  const dong = nhieuNgay(HOM_NAY, 5, { nguon: ["S03"], sua: (_c: string, _d: string, k: number) => (k < 2 ? { muc: moi } : {}) })
  const el = await hinh(dong)
  assert.equal(ke(cua(el, "S03"), "duong").chu, "mức từ 237")
  assert.notEqual(ke(cua(el, "S03"), "duong").line!.getAttribute("y1"), y0)
  assert.ok(lechViTri(cua(el, "S03"), "duong", 237) < 1.5, "đường 237 đứng đúng chỗ trên trục")
  assert.match(chu(await nhanNgay(cua(el, "S03"), "duong", congNgay(HOM_NAY, -3))), /mức từ 200/)
  assert.match(chu(await nhanNgay(cua(el, "S03"), "duong", congNgay(HOM_NAY, -1))), /mức từ 237/)
  // chiều đỏ: bản sao viết cứng 200
  const pha = await banPha(`{ loai: m.verdict === "chua-khai" ? "cho-duyet" : "duyet", so: m.limit }`, `{ loai: m.verdict === "chua-khai" ? "cho-duyet" : "duyet", so: 200 }`)
  assert.equal(ke(cua(await hinh(dong, pha), "S03"), "duong").chu, "mức từ 200", "bản sao viết cứng phải ra chữ sai để ca trên đỏ")
})

test("BT34-AC-2/ba-dang không có trần, chưa khai mức, mức chờ duyệt: mỗi dạng một câu, không đường kẻ nào", async () => {
  const chua = { completeness: [], pacing: [] }
  const cho = mucDoi("S01", (m) => { delete m.completeness[0].approved; delete m.pacing[0].approved })
  const khongTran = mucDoi("S01", (m) => { delete m.pacing[0].max_items_per_day })
  for (const [muc, tran, du] of [[khongTran, "không có trần", null], [chua, "chưa khai trần", "chưa khai mức"], [cho, "trần 600 đang chờ duyệt", "mức từ 1.000 đang chờ duyệt"]] as const) {
    const n = cua(await hinh(dongNgay(HOM_NAY, { S01: { muc } })), "S01")
    assert.ok(chu(n).includes(tran), `thiếu «${tran}»: ${chu(n).slice(0, 300)}`)
    assert.equal(ke(n, "cot").line, null, `${tran}: không được kẻ trần`)
    if (du) { assert.ok(chu(n).includes(du), `thiếu «${du}»`); assert.equal(ke(n, "duong").line, null, `${du}: không được kẻ mức`) }
  }
  // Mức chờ duyệt phải nói «đang chờ duyệt» ở cả dòng thước phụ và nhãn ngày; mức đã duyệt thì không.
  const choS06 = mucDoi("S06", (m) => { for (const e of m.completeness) delete e.approved })
  for (const [muc, duoi] of [[choS06, " đang chờ duyệt"], [MUC_THAT.S06, ""]] as const) {
    const n = cua(await hinh(dongNgay(HOM_NAY, { S06: { muc } })), "S06"), nhan = await nhanNgay(n, "duong", HOM_NAY)
    assert.ok(chu(n.querySelectorAll("figure")[1]).includes(`vùng có tin trong 36 giờ 5, mức từ 5${duoi}`), `dòng thước phụ: ${chu(n.querySelectorAll("figure")[1]).slice(0, 200)}`)
    assert.match(chu(nhan), new RegExp(`tin bán trong 36 giờ: 28\\.000, mức từ 25\\.000${duoi}Đúng khuôn`), chu(nhan))
    assert.match(chu(nhan.querySelector("[data-nhan-o=completeness]")), new RegExp(`mức từ [\\d.]+${duoi}, và 1 số đo khác`), chu(nhan))
    if (!duoi) assert.doesNotMatch(chu(n), /đang chờ duyệt/)
  }
})

test("BT34-AC-2/hai-thuoc S06 vẽ tin bán, in số vùng", async () => {
  const n = cua(await hinh(dongNgay(HOM_NAY, { S06: { du: 28123 } })), "S06")
  assert.match(chu(n.querySelectorAll("figure")[1]), /^tin bán trong 36 giờ26\/12: 28\.123 · mức từ 25\.000 · vùng có tin trong 36 giờ 5, mức từ 5/)
})

// ---------- AC-3: trống hay là 0 ----------

type Thu = { runs?: number; items?: number | null; snapshots?: number; unreadable?: number }
const TAM: Record<string, Thu | "bo" | "homnay" | "cu"> = {
  "có mục": { items: 321, runs: 2, snapshots: 3 }, "0 mục": { items: 0, runs: 1, snapshots: 1 }, "không có bản": { items: 0, runs: 0, snapshots: 0 },
  "không đọc được trọn": { items: null, runs: 1, snapshots: 2, unreadable: 2 }, "không đọc được một phần": { items: 321, runs: 1, snapshots: 20, unreadable: 1 },
  "chưa đo": "bo", "chưa trọn": "homnay", "chỉ có số cũ": "cu",
}
/** Bảng viết trước: [chữ ở chân cột, số ở bảng, chữ ghi chú] theo nhịp của nguồn. `don` là đơn vị của nguồn. */
const DAP = (hangNgay: boolean, don: string): Record<string, [string, string, string]> => ({
  "có mục": ["", "321", `321 ${don}, 2 lượt`], "0 mục": ["0", "0", `0 ${don}, 1 lượt`],
  "không có bản": hangNgay ? ["0", "0", "0, không có lượt nào"] : ["", "", "không có lượt nào"],
  "không đọc được trọn": ["?", "", "không đọc được số mục của 2 bản"], "không đọc được một phần": ["?", "321", `321 ${don}, 1 lượt, 1 bản không đọc được`],
  "chưa đo": ["", "", "chưa đo"], "chưa trọn": ["", "", "ngày chưa trọn"], "chỉ có số cũ": ["", "87", `87 ${don}, 1 lượt`],
})
/** Dòng thử của một trạng thái, và ngày mang trạng thái ấy. */
function caThu(code: string, thu: (typeof TAM)[string], t: Record<string, unknown>): { dong: DongDb[]; ngay: string } {
  const hai = congNgay(HOM_NAY, -2), motNgay = congNgay(HOM_NAY, -1)
  if (thu === "homnay") return { dong: dongNgay(HOM_NAY, { [code]: t }), ngay: HOM_NAY }
  if (thu === "bo") return { dong: [...dongNgay(hai, { [code]: t }), ...dongNgay(HOM_NAY, { [code]: t })], ngay: hai }
  if (thu === "cu") return { dong: [...dongNgay(HOM_NAY, { [code]: t }), dongCu(code, [{ day: congNgay(HOM_NAY, -20), runs: 1, items: 87, snapshots: 1, unreadable: 0 }], "2026-12-26T04:30:00Z")], ngay: congNgay(HOM_NAY, -20) }
  return { dong: dongNgay(HOM_NAY, { [code]: { ...t, thu } }), ngay: motNgay }
}
const NGUON_THU: [string, string, Record<string, unknown>, boolean, string][] = [
  ["hằng ngày", "S03", {}, true, "bài"], ["hằng tuần", "S08", {}, false, "căn"], ["S02, hai mức tuổi", "S02", {}, true, "mục"], ["không có hạn tươi", "S01", { han: null }, false, "căn"],
]
async function xetBang(l: Lib): Promise<string[]> {
  const sai: string[] = []
  for (const [ten, code, t, hangNgay, don] of NGUON_THU) for (const [tt, thu] of Object.entries(TAM)) {
    const { dong, ngay } = caThu(code, thu, t)
    const n = cua(await hinh(dong, l), code)
    const td = hangBang(n, "cot", ngay)!.querySelectorAll("td")
    const thay = [chu(ngayCuaCot(n, ngay).querySelector("[data-chan]")), chu(td[0]), chu(td[1])]
    const dap = DAP(hangNgay, don)[tt]
    if (thay.join("|") !== dap.join("|")) sai.push(`${ten} × ${tt}: thấy ${JSON.stringify(thay)}, phải ${JSON.stringify(dap)}`)
    const cot = n.querySelectorAll("[data-hinh=cot] path.recharts-rectangle").length
    const duong = [...n.querySelectorAll("[data-bang=cot] tbody data")].filter((d) => Number(d.getAttribute("value")) > 0).length
    if (cot !== duong) sai.push(`${ten} × ${tt}: ${cot} cột mà ${duong} ngày có số`)
  }
  return sai
}
test("BT34-AC-3/tam-trang-thai tám trạng thái của một ngày × bốn loại nguồn", async () => {
  assert.deepEqual(await xetBang(lib), [])
})
test("BT34-AC-3/chieu-do bản sao đổi null thành 0 thì đỏ và gọi tên ô", async () => {
  const sai = await xetBang(await banPha("items: so(v.items),", "items: so(v.items) ?? 0,"))
  assert.ok(sai.some((s) => s.startsWith("hằng ngày × không đọc được trọn")), sai.join("\n") || "bản sao phá mà không ca nào đỏ")
})

test("BT34-AC-3/bo-mot-dong bỏ dòng đo ngày D: cột ngày trước và dấu ngày D cùng hở, đường đứt làm hai đoạn", async () => {
  const D = congNgay(HOM_NAY, -4), truoc = congNgay(D, -1)
  const n = cua(await hinh(nhieuNgay(HOM_NAY, 10, { nguon: ["S03"], sua: (_c: string, day: string) => (day === D ? null : {}) })), "S03")
  assert.equal(chu(hangBang(n, "cot", truoc)!.querySelectorAll("td")[1]), "chưa đo")
  assert.equal(ngayCuaCot(n, D).querySelectorAll("[data-dau]").length, 0)
  assert.equal(ngayCuaCot(n, truoc).querySelectorAll("[data-dau]").length, 4)
  assert.equal(chu(hangBang(n, "cot", D)!.querySelectorAll("td")[2]), "chưa đo")
  const d = n.querySelector("[data-hinh=duong] .recharts-line-curve")!.getAttribute("d")!
  assert.equal(d.match(/M/g)!.length, 2, `đường phải thành hai đoạn: ${d}`)
  assert.equal(d.match(/L/g)!.length, 7, "chín điểm, hai đoạn thì bảy khúc")
  assert.match(chu(await nhanNgay(n, "cot", D)), /Bốn chuẩn: chưa đo ngày này/)
})

test("BT34-AC-3/ngay-cu ngày cũ không có bản nào của nguồn hằng ngày hiện 0; hạn 72 giờ là hằng ngày, 73 giờ là hằng tuần", async () => {
  const day = congNgay(HOM_NAY, -30)
  const cu = dongCu("S03", [{ day, runs: 0, items: 0, snapshots: 0, unreadable: 0 }], "2026-12-26T04:30:00Z")
  for (const [han, chan, nhip] of [[72, "0", "Thu hằng ngày"], [73, "", "Thu hằng tuần"]] as const) {
    const n = cua(await hinh([...dongNgay(HOM_NAY, { S03: { han } }), cu]), "S03")
    assert.equal(chu(ngayCuaCot(n, day).querySelector("[data-chan]")), chan, `hạn ${han}`)
    assert.ok(chu(n).includes(nhip), `hạn ${han}: ${nhip}`)
  }
})

test("BT34-AC-3/diem-le một điểm nằm giữa hai ngày trống vẫn thấy một chấm", async () => {
  const D = congNgay(HOM_NAY, -4)
  const n = cua(await hinh(nhieuNgay(HOM_NAY, 10, { nguon: ["S03"], sua: (_c: string, day: string) => (day === congNgay(D, -1) || day === congNgay(D, 1) ? null : {}) })), "S03")
  assert.equal(n.querySelectorAll("[data-hinh=duong] [data-dau=diem]").length, 2, "điểm lẻ và điểm cuối")
})

// ---------- AC-4: bốn kết luận ----------

const TEN_O = { shape: "Đúng khuôn", freshness: "Tươi", completeness: "Đủ", pacing: "Nhịp, trần" } as const
const TEN_KL = { dat: "đạt", lech: "lệch", "khong-do-duoc": "không đo được", "chua-khai": "chưa khai chuẩn" } as const
/** Ghi đè kết luận của một ô (và mọi số đo của nó) trong dòng thật. */
function epKetLuan(dong: DongDb[], o: string, v: string): DongDb[] {
  return dong.map((d) => { const x = JSON.parse(d.detail); x.cells[o].verdict = v; for (const m of x.cells[o].measures) m.verdict = v; return { ...d, status: v === "dat" ? d.status : "fail", detail: JSON.stringify(x) } })
}
test("BT34-AC-4/muoi-sau-ca bốn kết luận × bốn ô: hình dấu riêng, nhãn ngày đúng tên, có số đo và mức", async () => {
  const hinhDau = new Set<string>()
  for (const o of Object.keys(TEN_O) as (keyof typeof TEN_O)[]) for (const v of Object.keys(TEN_KL) as (keyof typeof TEN_KL)[]) {
    const n = cua(await hinh(epKetLuan(dongNgay(HOM_NAY, { S01: {} }), o, v)), "S01")
    const d = ngayCuaCot(n, HOM_NAY).querySelector(`[data-o=${o}] [data-dau]`)!
    assert.equal(d.getAttribute("data-dau"), v, `${o} × ${v}`)
    hinhDau.add(`${d.tagName}|${d.getAttribute("d")?.replace(/[\d. -]+/g, "#") ?? ""}|${d.classList.contains("fill-none")}`)
    const nhan = chu((await nhanNgay(n, "cot", HOM_NAY)).querySelector(`[data-nhan-o=${o}]`))
    assert.ok(nhan.startsWith(`${TEN_O[o]}: ${TEN_KL[v]} · `), `${o} × ${v}: ${nhan}`)
    assert.match(nhan, /\d.*, mức (từ|tới) \d/, `${o} × ${v}: nhãn phải có số đo và mức: ${nhan}`)
    const dau = chu(n.querySelector("[data-so-thu-nhan]"))
    assert.equal(dau, v === "dat" ? "Đạt cả bốn chuẩn" : `${{ lech: "Lệch", "khong-do-duoc": "Không đo được", "chua-khai": "Chưa khai chuẩn" }[v]}: ${TEN_O[o].toLowerCase()}`)
  }
  assert.equal(hinhDau.size, 4, `bốn hình dấu khác nhau: ${[...hinhDau].join(" ; ")}`)
})

test("BT34-AC-4/khong-phai-lech dòng fail mà chỉ «không đo được» thì nhãn không ghi «Lệch»", async () => {
  const dong = dongNgay(HOM_NAY, { S03: { du: null } })
  assert.equal(dong[0].status, "fail")
  assert.equal(chu(cua(await hinh(dong), "S03").querySelector("[data-so-thu-nhan]")), "Không đo được: đủ")
  const pha = await banPha("cuoi?.[o].verdict === verdict)", `(verdict === "lech" ? cuoi?.[o].verdict !== "dat" : false))`)
  assert.equal(chu(cua(await hinh(dong, pha), "S03").querySelector("[data-so-thu-nhan]")), "Lệch: đủ", "bản sao đọc pass/fail phải ra «Lệch» để ca trên đỏ")
})

test("BT34-AC-4/so-qua-cu số có mà «không đo được» là vòng rỗng, đường không nối qua", async () => {
  const D = congNgay(HOM_NAY, -3)
  const dong = nhieuNgay(HOM_NAY, 7, { nguon: ["S03"], sua: (_c: string, day: string) => (day === D ? { tuoiDo: 80 } : {}) })
  const m = JSON.parse(dong.find((d) => JSON.parse(d.detail).day === D)!.detail).cells.completeness.measures[0]
  assert.equal(m.verdict, "khong-do-duoc"); assert.ok(m.value > 0)
  const n = cua(await hinh(dong), "S03")
  assert.equal(n.querySelectorAll("[data-hinh=duong] [data-dau=khong-do-duoc]").length, 1)
  assert.equal(n.querySelector("[data-hinh=duong] .recharts-line-curve")!.getAttribute("d")!.match(/M/g)!.length, 2)
})

test("BT34-AC-4/don-vi ngày chưa khai mức chỉ có số đếm thô thì không lên đường phần trăm", async () => {
  const chua = { completeness: [], pacing: [] }
  const dong = nhieuNgay(HOM_NAY, 6, { nguon: ["S09"], sua: (_c: string, _d: string, k: number) => (k > 2 ? { muc: chua } : {}) })
  const so = async (l: Lib) => [...cua(await hinh(dong, l), "S09").querySelectorAll("[data-bang=duong] tbody td:first-of-type data")].map((d) => Number(d.getAttribute("value")))
  const thay = await so(lib)
  assert.equal(thay.length, 3, "chỉ ba ngày có mức")
  assert.ok(thay.every((v) => v <= 110), thay.join())
  assert.ok((await so(await banPha(" && x.unit === chinh.unit", ""))).some((v) => v > 400), "bản sao bỏ điều kiện đơn vị phải trộn số đếm vào để ca trên đỏ")
})

test("BT34-AC-4/phim mũi tên đi từng ngày, nhãn đổi theo", async () => {
  const n = cua(await hinh(nhieuNgay(HOM_NAY, 3, { nguon: ["S03"] })), "S03")
  await nhanNgay(n, "cot", congNgay(HOM_NAY, -2))
  const svg = n.querySelector("[data-hinh=cot] svg.recharts-surface")!
  const di = async (key: string) => { await lam(() => { svg.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true })) }); return n.querySelector("[data-hinh=cot] [data-nhan-ngay]")!.getAttribute("data-nhan-ngay") }
  assert.equal(await di("ArrowRight"), congNgay(HOM_NAY, -1))
  assert.equal(await di("ArrowRight"), HOM_NAY)
  assert.equal(await di("ArrowLeft"), congNgay(HOM_NAY, -1))
})

test("BT34-AC-4/ngay-trong ngày không có số thu vẫn hiện nhãn ở cả hai hình", async () => {
  const n = cua(await hinh(nhieuNgay(HOM_NAY, 4, { nguon: ["S01"], sua: (_c: string, _d: string, k: number) => ({ thu: { runs: 0, items: 0, snapshots: 0 }, ...(k === 2 ? { du: null } : {}) }) })), "S01")
  for (const h of ["cot", "duong"] as const) {
    const nhan = await nhanNgay(n, h, congNgay(HOM_NAY, -2))
    assert.equal((nhan.closest(".recharts-tooltip-wrapper") as HTMLElement).style.visibility, "visible", h)
  }
})

test("BT34-AC-4/ten-thuoc mọi thước và kênh trong khuôn C2 có nhãn tiếng Việt; tên lạ in nguyên tên", () => {
  const ten = new Set(nhieuNgay(HOM_NAY, 1).flatMap((d) => Object.values(JSON.parse(d.detail).cells as Record<string, { measures: { measure: string; key: string | null }[] }>).flatMap((c) => c.measures.map((m) => m.measure))))
  for (const t of ["scan.limit", "tail.limit", "seller.limit", "watchdog.limit", "scan.max_days_per_week", "scan.max_snapshots_per_day", "watchdog.silent_minutes"]) ten.add(t)
  // Mọi tên viết thẳng trong hàm xét của C2, kể cả thước chỉ ra khi nguồn chưa khai mức.
  const trongXet = [...readFileSync(new URL("../../scripts/chuan-dau-ra/xet.mjs", import.meta.url), "utf8").matchAll(/phanDo\("([\w.]+)"/g)].map((m) => m[1])
  assert.ok(trongXet.includes("completeness.limit") && trongXet.length >= 6, `đọc được ${trongXet.length} tên trong xet.mjs`)
  for (const t of trongXet) ten.add(t)
  assert.ok(ten.size >= 18, `mới có ${ten.size} thước`)
  for (const t of ten) assert.doesNotMatch(lib.tenThuoc(t), /[a-z]_|\./, `${t} chưa có nhãn`)
  for (const t of ["thuoc_moi", "scan.thuoc_moi", "constructor", "scan.toString"]) assert.equal(lib.tenThuoc(t), t)
})

// ---------- AC-7: chưa có dòng, bước đo đứng, dòng hỏng, nguồn dừng, nguồn mới ----------

test("BT34-AC-7/chua-co-dong bảng không có dòng nào thì nói chưa có số", async () => {
  const el = await hinh([])
  assert.match(chu(el), /Chưa có số.*mỗi ngày từ 11:00/)
  assert.equal(el.querySelectorAll("[data-so-thu-nguon]").length, 0)
})
test("BT34-AC-7/dung-do bước đo đứng 3 và 10 ngày: hình cũ còn nguyên, câu «Chưa đo từ ngày» đúng ngày", async () => {
  for (const k of [3, 10]) {
    const cuoi = congNgay(HOM_NAY, -k)
    const el = await hinh(nhieuNgay(cuoi, 30))
    const v = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`
    assert.ok(chu(el.querySelector("[data-so-thu-dung-do]")).startsWith(`Chưa đo từ ngày ${v(congNgay(cuoi, 1))}`), chu(el.querySelector("[data-so-thu-dung-do]")))
    assert.equal(el.querySelectorAll("[data-so-thu-nguon]").length, 7)
    for (const n of el.querySelectorAll("[data-so-thu-nguon]")) {
      assert.ok(chu(n).includes(`Đo ngày ${v(cuoi)}`))
      assert.equal(n.querySelectorAll("[data-hinh=cot] path.recharts-rectangle").length, 30)
    }
  }
  assert.equal((await hinh(nhieuNgay(congNgay(HOM_NAY, -1), 3))).querySelector("[data-so-thu-dung-do]"), null, "sáng sớm, lượt đo hôm nay chưa tới giờ thì không báo")
})
test("BT34-AC-7/dong-cut một dòng JSON cụt: đúng ngày ấy trống, nguồn khác không đổi", async () => {
  const goc = nhieuNgay(HOM_NAY, 10)
  const D = congNgay(HOM_NAY, -4)
  const cut = (day: string) => goc.map((d) => (d.entity === "S03" && JSON.parse(d.detail).day === day ? { ...d, detail: d.detail.slice(0, 200) } : d))
  const a = gom(goc), b = gom(cut(D))
  assert.deepEqual(b.nguon.filter((n) => n.code !== "S03"), a.nguon.filter((n) => n.code !== "S03"))
  const s = (x: typeof a) => x.nguon.find((n) => n.code === "S03")!
  assert.deepEqual(s(b).ngay.filter((d, i) => JSON.stringify(d) !== JSON.stringify(s(a).ngay[i])).map((d) => d.day), [congNgay(D, -1), D], "cột ngày trước và dấu ngày ấy")
  // cụt đúng ở ngày đo mới nhất: nguồn vẫn còn hình
  const n = cua(await hinh(cut(HOM_NAY)), "S03")
  assert.equal(chu(n.querySelector("[data-so-thu-nhan]")), "Không đọc được dòng đo")
  assert.equal(n.querySelectorAll("[data-hinh=cot] path.recharts-rectangle").length, 9)
})
test("BT34-AC-7/dung-va-moi nguồn tạm dừng rời hình ở lượt đo kế tiếp; nguồn mới S18 tự có hình", async () => {
  const dong = nhieuNgay(HOM_NAY, 3, { nguon: ["S03", "S08", "S18"], sua: (c: string, _d: string, k: number) => (c === "S08" && k === 0 ? null : {}) })
  const el = await hinh(dong)
  assert.deepEqual([...el.querySelectorAll("[data-so-thu-nguon]")].map((n) => n.getAttribute("data-so-thu-nguon")), ["S03", "S18"])
  assert.match(chu(cua(el, "S18")), /số mục thu mỗi ngày/)
})
test("BT34-AC-7/s02-tam-dung trang Chất lượng: S02 dừng mà bước đo vẫn chạy thì hình mất, không báo «Chưa đo từ ngày»", async () => {
  const dong = nhieuNgay(HOM_NAY, 10, { sua: (c: string, _d: string, k: number) => (c === "S02" && k < 5 ? null : {}) })
  const ve = async (l: Lib) => dung(<SoThuTheoNgay ketQua={{ ok: true, data: l.gomSoThu(nhuSql(dong, (c: string) => c === "S02"), NOW) }} />)
  const el = await ve(lib)
  assert.equal(el.querySelectorAll("[data-so-thu-nguon]").length, 0)
  assert.equal(el.querySelector("[data-so-thu-dung-do]"), null)
  assert.match(chu(el), /Nguồn đang tạm dừng/)
  const cu = await ve(await banPha("rows[0]?.ngay_moi ?? null", "[...dong.values()].flat().map((d) => d.day).sort().at(-1) ?? null"))
  assert.ok(cu.querySelector("[data-so-thu-dung-do]"), "bản sao lấy ngày đo trong phạm vi của trang phải báo sai để ca trên đỏ")
})
test("BT34-AC-7/loi câu đọc ném lỗi: có câu lỗi và nút Thử lại, câu lỗi của DB không xuống trình duyệt", async () => {
  const db = { query: async () => { throw new Error("chuỗi-lỗi-của-db") } }
  const goc = console.error
  let log = ""
  console.error = (...a: unknown[]) => { log += a.join(" ") }
  try {
    const kq = await lib.docSoThuAnToan(db, NOW, "khac-s02")
    const el = await dung(<SoThuTheoNgay ketQua={kq} ghiChuS02 />)
    assert.match(chu(el.querySelector("[data-so-thu-loi]")), /Không đọc được số thu theo ngày.*Thử lại$/)
    assert.ok(!el.innerHTML.includes("chuỗi-lỗi-của-db") && !JSON.stringify(kq).includes("chuỗi-lỗi-của-db"))
    assert.ok(log.includes("chuỗi-lỗi-của-db"), "câu lỗi phải còn ở nhật ký máy chủ")
    const pha = await banPha("    return { ok: false }", "    throw e")
    await assert.rejects(pha.docSoThuAnToan(db, NOW, "khac-s02"), "bản sao bỏ bọc lỗi phải ném")
  } finally { console.error = goc }
})

// ---------- AC-5 (phần hình), AC-9 (phần logic) ----------

test("BT34-AC-5/c2-thang ngày có cả hai số thì vẽ số của C2", async () => {
  const D = congNgay(HOM_NAY, -1)
  const dong = [...dongNgay(HOM_NAY, { S03: { thu: { items: 555 } } }), dongCu("S03", [{ day: D, runs: 1, items: 111, snapshots: 1, unreadable: 0 }], "2026-12-26T04:30:00Z")]
  const so = async (l: Lib) => chu(hangBang(cua(await hinh(dong, l), "S03"), "cot", D)!.querySelector("td"))
  assert.equal(await so(lib), "555")
  const pha = await banPha("new Map([...cu, ...dong.flatMap((d) => (d.volume ? [[d.volume.day, d.volume] as const] : []))])", "new Map([...dong.flatMap((d) => (d.volume ? [[d.volume.day, d.volume] as const] : [])), ...cu])")
  assert.equal(await so(pha), "111", "bản sao để số cũ thắng phải ra số khác để ca trên đỏ")
})
test("BT34-AC-9/khoang chọn 14, 30, 60 ngày đổi hình tại chỗ", async () => {
  const el = await hinh(nhieuNgay(HOM_NAY, 40, { nguon: ["S03"] }))
  const dem = () => cua(el, "S03").querySelectorAll("[data-hinh=cot] [data-ngay]").length
  assert.equal(dem(), 60)
  for (const k of [14, 30, 60]) {
    const nut = [...el.querySelectorAll("button")].find((b) => chu(b) === `${k} ngày`)!
    await lam(() => nut.click())
    assert.equal(dem(), k)
  }
})
