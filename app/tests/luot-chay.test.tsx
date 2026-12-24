// luot-chay.test.tsx — BT6b xem lượt chạy trên Ops (_acceptance/luot-chay-tren-ops E1, E2, E5, E7, E12, E13): phần đi qua DB.
// Sổ SINH BẰNG bên ghi thật của pipeline (`napJob`) từ nhật ký mẫu, trong lược đồ riêng của lượt; view job_runs dựng từ migration 178, 182.
// Tên tác vụ, bước mang tên nguồn rút lúc chạy từ tệp bọc trong kho. Câu báo lỗi về tên chỉ in số đếm, không in tên.
import { after, before, beforeEach, test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { PassThrough } from "node:stream"
import { pathToFileURL } from "node:url"
import { JSDOM, VirtualConsole } from "jsdom"
import pg from "pg"
import React from "react"

import { localDbUrl } from "../../pipeline/scripts/capture-ops-facts.mjs"
import { GOC, MUC_THAT } from "../../pipeline/scripts/so-luot-chay-tep-boc.mjs"

const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://may-thu/ops/collections", pretendToBeVisual: true, virtualConsole: new VirtualConsole() })
const w = dom.window as unknown as Omit<Window & typeof globalThis, "matchMedia"> & { ResizeObserver: unknown; matchMedia: unknown }
class RO { observe() {} unobserve() {} disconnect() {} }
w.ResizeObserver = RO
w.matchMedia = (q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })
Object.assign(globalThis, {
  window: w, document: w.document, ResizeObserver: RO, getComputedStyle: w.getComputedStyle.bind(w), requestAnimationFrame: w.requestAnimationFrame.bind(w),
  cancelAnimationFrame: w.cancelAnimationFrame.bind(w), IS_REACT_ACT_ENVIRONMENT: true, React, self: w, NodeFilter: (w as unknown as { NodeFilter: unknown }).NodeFilter,
})
for (const k of Object.getOwnPropertyNames(w))
  if (/^HTML\w*Element$|^(KeyboardEvent|MouseEvent|PointerEvent|FocusEvent|InputEvent|Event|CustomEvent|Text|Node|Element|DocumentFragment|ShadowRoot|SVGElement|MutationObserver)$/.test(k))
    (globalThis as Record<string, unknown>)[k] = (w as unknown as Record<string, unknown>)[k]
Object.defineProperty(globalThis, "navigator", { value: w.navigator, configurable: true })
Object.assign(w.Element.prototype, { scrollIntoView() {}, getAnimations: () => [], hasPointerCapture: () => false, setPointerCapture() {}, releasePointerCapture() {} })

// HOME giả và pool của app trỏ lược đồ của lượt: đặt TRƯỚC mọi import động của app.
const TAM = mkdtempSync(path.join(tmpdir(), "lco-"))
process.env.HOME = TAM
const S = `lco_${process.pid}`
const urlCua = (duong: string) => {
  const u = new URL(localDbUrl())
  u.searchParams.set("options", `-c search_path=${duong}`)
  return u.toString()
}
process.env.DATABASE_URL = urlCua(`${S},public`)

type Muc = { ten: string; schedule: string; job: string; source: string | null; steps: string[]; khai: unknown }
type Doc = typeof import("../src/lib/luot-chay-doc")
type KetQua = import("../src/lib/luot-chay").SoLuotChayKetQua
type So = import("../src/lib/luot-chay").SoLuotChay
type DanhMuc = import("../src/lib/luot-chay-doc").DanhMuc

const APP = path.join(import.meta.dirname, "..")
const CHEP = path.join(APP, ".next", "cache", `lco-chep-${process.pid}`)
const SQL_178 = readFileSync(path.join(GOC, "db/migrations/178_so_luot_chay.sql"), "utf8")
const SQL_182 = readFileSync(path.join(GOC, "db/migrations/182_so_luot_chay_theo_lich.sql"), "utf8")
const VIEW = SQL_182.slice(SQL_182.indexOf("CREATE OR REPLACE VIEW job_runs"), SQL_182.lastIndexOf("COMMIT;"))
const PHUT = 60_000
const GIO = 60 * PHUT
const NGAY = 24 * GIO

const admin = new pg.Client({ connectionString: urlCua(S) })
let loiDung: string | null = null
let doc: Doc
let napJob: typeof import("../../pipeline/so-luot-chay/nap.mjs").napJob
let pool: pg.Pool
let createRoot: typeof import("react-dom/client").createRoot
let LuotChay: typeof import("../src/components/ops/collections/luot-chay").LuotChay

before(async () => {
  try {
    await admin.connect()
    const { rows: [d] } = await admin.query("SELECT current_database() AS db")
    const ciDungMotLan = process.env.GITHUB_ACTIONS === "true" && process.env.CI === "true"
    if (d.db === "oneinvest" && !ciDungMotLan) throw new Error("DB oneinvest dùng chung — chạy qua probes/app.sh")
    await admin.query(`CREATE SCHEMA ${S}`)
    await admin.query(SQL_178)
    await admin.query(SQL_182)
  } catch (e) {
    loiDung = (e as Error).message
  }
  // nap.mjs có await ở cấp tệp nên phải nạp động: test của app biên dịch ra CommonJS.
  napJob = (await import(pathToFileURL(path.join(GOC, "pipeline/so-luot-chay/nap.mjs")).href)).napJob
  doc = await import("../src/lib/luot-chay-doc")
  pool = (await import("../src/lib/db")).pool
  createRoot = (await import("react-dom/client")).createRoot
  LuotChay = (await import("../src/components/ops/collections/luot-chay")).LuotChay
})
beforeEach(async () => {
  assert.equal(loiDung, null, `dựng dữ liệu không được: ${loiDung}`)
  await admin.query("TRUNCATE job_step_runs, job_step_rejects")
})
after(async () => {
  await admin.query(`DROP SCHEMA IF EXISTS ${S} CASCADE`).catch(() => {})
  await admin.end().catch(() => {})
  await pool.end().catch(() => {})
  dom.window.close()
  for (const d of [TAM, CHEP]) rmSync(d, { recursive: true, force: true })
})

// ---- Nhật ký mẫu ----

const muc = (ten: string): Muc => {
  const m = (MUC_THAT as Muc[]).find((x) => x.ten === ten)
  assert.ok(m, `không có mục ${ten}`)
  return m
}
const tron = (ms: number) => Math.floor(ms / 1000) * 1000
type LuotMau = { batDau: number; buoc?: string[]; ma?: Record<string, number>; gio?: boolean }
/** Một lượt bắt đầu đúng `batDau` (ms), mỗi bước 10 giây; khuôn dòng như job_step ghi. */
const dongLuot = (m: Muc, { batDau, buoc = m.steps, ma = {}, gio = true }: LuotMau) => buoc.map((b, i) =>
  `JOB STEP [${m.job}] bước ${b} mã ${ma[b] ?? 0} giây 10 nhanh 0${gio ? ` luc ${new Date(tron(batDau) + (i + 1) * 10_000).toISOString().replace(/\.\d{3}Z$/, "Z")}` : ""}\n`).join("")
let stt = 0
async function nap(m: Muc, luot: LuotMau[], khai: unknown = m.khai) {
  const log = path.join(TAM, `l${++stt}.log`)
  writeFileSync(log, luot.map((l) => dongLuot(m, l)).join(""))
  const kq = await napJob(admin, khai as never, { log })
  assert.equal(kq.them, luot.reduce((n, l) => n + (l.buoc ?? m.steps).length, 0), "bên ghi thật phải nhận mọi dòng mẫu")
}
/** 00:00 giờ VN của ngày đầu trong bảy ngày, tính riêng, không dùng hàm của app. */
const dauTuan = (nowMs: number) => Math.floor((nowMs + 7 * GIO) / NGAY) * NGAY - 7 * GIO - 6 * NGAY

// ---- Đọc, dựng, bấm ----

async function docSo(nowMs: number, m: Doc = doc, danhMuc?: DanhMuc): Promise<So> {
  return m.docSoLuotChay(pool, nowMs, danhMuc)
}
/** Bản phá của bộ đọc: thay đúng một đoạn rồi nạp như mô-đun thật. */
async function docPha(tu: string, thanh: string): Promise<Doc> {
  const goc = readFileSync(path.join(APP, "src/lib/luot-chay-doc.ts"), "utf8")
  assert.equal(goc.split(tu).length, 2, `bản phá: không thấy đúng một chỗ «${tu}»`)
  mkdirSync(CHEP, { recursive: true })
  const f = path.join(CHEP, `doc-${++stt}.ts`)
  writeFileSync(f, goc.replace(tu, () => thanh).replace(/from "\.\//g, 'from "@/lib/'))
  return (await import(pathToFileURL(f).href)) as Doc
}
const cuaTen = (so: So, ten: string) => {
  const t = so.tacVu.find((x) => x.ten === ten)
  assert.ok(t, `không có hàng «${ten}»`)
  return t
}
async function dung(ketQua: KetQua) {
  document.body.innerHTML = "<div id=root></div>"
  const root = createRoot(document.getElementById("root")!)
  await React.act(async () => { root.render(<LuotChay ketQua={ketQua} />) })
  return () => React.act(async () => root.unmount())
}
async function bam(el: Element | undefined, ten: string) {
  assert.ok(el, `không thấy ${ten}`)
  await React.act(async () => {
    for (const [loai, Lop] of [["pointerdown", w.PointerEvent ?? w.MouseEvent], ["mousedown", w.MouseEvent], ["pointerup", w.PointerEvent ?? w.MouseEvent], ["mouseup", w.MouseEvent], ["click", w.MouseEvent]] as const)
      el.dispatchEvent(new (Lop as typeof MouseEvent)(loai, { bubbles: true, cancelable: true, button: 0, pointerType: "mouse" } as MouseEventInit))
  })
  await React.act(async () => { await new Promise((r) => setTimeout(r, 20)) })
}
const chu = (el: Element | null | undefined) => (el?.textContent ?? "").replace(/\s+/g, " ").trim()
const tab = (ten: string) => [...document.querySelectorAll('[role="tab"]')].find((n) => chu(n).startsWith(ten))
const hangBang = () => [...document.querySelectorAll("[data-luot-chay] tbody tr")]
const hangCua = (ten: string) => hangBang().find((tr) => [...tr.querySelectorAll("button, span")].some((n) => chu(n) === ten))
const nganMo = () => document.querySelector('[role="dialog"]')
async function moNgan(ten: string) {
  await bam([...document.querySelectorAll("[data-luot-chay] tbody button")].find((n) => chu(n) === ten), `nút «${ten}»`)
  assert.ok(nganMo(), "ngăn từng lượt phải mở")
  return [...nganMo()!.querySelectorAll("tbody tr")].map(chu)
}

// ---- AC-1 ----

/** Câu đếm viết riêng trên bảng bước: không dùng view, không dùng mốc giờ của app. */
const DEM_RIENG = `SELECT schedule, extract(epoch FROM dau) * 1000 AS luc, extract(epoch FROM cuoi - dau) AS giay,
    CASE WHEN hong THEN 'failed' WHEN so >= can THEN 'ok' ELSE 'khac' END AS kq
  FROM (SELECT schedule, job, run_key, min(started_at) AS dau, max(ended_at) AS cuoi, bool_or(exit_code <> 0) AS hong, count(DISTINCT step_no) AS so, max(steps_expected) AS can
          FROM job_step_runs GROUP BY 1, 2, 3) x
 WHERE (dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date > (to_timestamp($1 / 1000.0) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 7
 ORDER BY schedule, dau DESC`

test("LCO-AC-1 số lượt, giờ, thời lượng, kết quả bằng câu đếm riêng; mép 00:00 giờ VN; hai lịch một tên tác vụ là hai hàng", async () => {
  const nowMs = Date.now()
  const dau = dauTuan(nowMs)
  const nhanh = muc("s03-nap-15phut")
  await nap(nhanh, [
    { batDau: dau - 1000 }, // 23:59:59 của ngày thứ tám, vắt qua nửa đêm
    { batDau: dau }, // đúng 00:00:00
    { batDau: dau + 5 * GIO, ma: { [nhanh.steps[2]]: 7 } },
    { batDau: dau + NGAY - 20_000 }, // vắt nửa đêm: thuộc ngày bắt đầu
    { batDau: nowMs - 5 * GIO },
  ])
  await nap(muc("s03-nap-dem"), [{ batDau: dau + 2 * NGAY }, { batDau: dau + 3 * NGAY }])
  await nap(muc("cloud-sync"), [{ batDau: nowMs - 4 * GIO }])

  const kiem = async (m: Doc) => {
    const so = await docSo(nowMs, m)
    const rieng = (await admin.query(DEM_RIENG, [nowMs])).rows
    const ten: Record<string, string> = { "s03-nap-15phut": "Nạp 15 phút", "s03-nap-dem": "Nạp đêm", "cloud-sync": "Đồng bộ máy chủ" }
    for (const [lich, nhan] of Object.entries(ten)) {
      const mong = rieng.filter((r) => r.schedule === lich).map((r) => `${Number(r.luc)}/${Number(r.giay)}/${r.kq}`)
      const co = cuaTen(so, nhan).luot.map((l) => `${l.luc}/${l.giay}/${l.ketQua}`)
      assert.deepEqual(co, mong, `LCO-AC-1 ${lich}: lượt trên màn lệch câu đếm riêng`)
    }
    return so
  }
  const so = await kiem(doc)
  assert.equal(cuaTen(so, "Nạp 15 phút").luot.length, 4, "lượt 23:59:59 ngày thứ tám không tính, lượt 00:00:00 tính")
  const { bayNgay } = await import("../src/lib/luot-chay")
  const mong = Array<number>(7).fill(0)
  for (const luc of [dau, dau + 5 * GIO, dau + NGAY - 20_000, nowMs - 5 * GIO]) mong[Math.floor((luc - dau) / NGAY)] += 1
  assert.deepEqual(bayNgay(cuaTen(so, "Nạp 15 phút"), nowMs).map((n) => n.luot), mong, "lượt vắt nửa đêm thuộc ngày bắt đầu")

  const go = await dung({ ok: true, data: so })
  assert.equal(chu(hangCua("Nạp 15 phút")?.querySelector("[data-so-luot]")), "4")
  assert.equal(chu(hangCua("Nạp đêm")?.querySelector("[data-so-luot]")), "2")
  assert.equal((await moNgan("Nạp 15 phút")).length, 4, "ngăn liệt kê đủ bốn lượt")
  await go()

  const utc = await docPha("vnDayStart(vnDayKey(nowMs - (SO_NGAY - 1) * NGAY_MS))", "new Date(Math.floor((nowMs - (SO_NGAY - 1) * NGAY_MS) / NGAY_MS) * NGAY_MS)")
  await assert.rejects(kiem(utc), /LCO-AC-1 s03-nap-15phut: lượt trên màn lệch câu đếm riêng/, "chiều đỏ: mốc theo giờ UTC phải làm ca mép đỏ")
})

// ---- AC-2 ----

test("LCO-AC-2 lượt hỏng nêu đúng bước, giờ, mã thoát ở bảng và ngăn; hai bước hỏng thì nêu bước đầu", async () => {
  const nowMs = Date.now()
  const m = muc("s03-nap-15phut")
  await nap(m, [{ batDau: nowMs - 6 * GIO }, { batDau: nowMs - 5 * GIO, ma: { [m.steps[1]]: 1 } }, { batDau: nowMs - 4 * GIO }])
  const gio = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" }).format(nowMs - 5 * GIO)
  const go = await dung({ ok: true, data: await docSo(nowMs) })
  await bam(tab("Có lượt hỏng"), "tab «Có lượt hỏng»")
  assert.equal(hangBang().length, 1, "đúng một hàng ở tab «Có lượt hỏng»")
  const h = chu(hangCua("Nạp 15 phút"))
  assert.ok(h.includes("1 hỏng") && h.includes("hỏng ở bước 2/6 «Chuyển bài thành tin»") && h.includes(gio), `hàng phải nêu giờ và bước hỏng, có: ${h}`)
  const luot = await moNgan("Nạp 15 phút")
  assert.equal(luot.length, 3)
  assert.deepEqual(luot.map((t) => t.includes("Hỏng")), [false, true, false], "đúng một lượt mang nhãn «Hỏng», đúng chỗ")
  assert.ok(luot[1].includes("Ở bước 2/6 «Chuyển bài thành tin», mã thoát 1") && luot[1].includes(gio))
  await go()

  // Đối chứng: cùng nhật ký, mọi mã 0.
  await admin.query("TRUNCATE job_step_runs")
  await nap(m, [{ batDau: nowMs - 6 * GIO }, { batDau: nowMs - 5 * GIO }, { batDau: nowMs - 4 * GIO }])
  const go2 = await dung({ ok: true, data: await docSo(nowMs) })
  await bam(tab("Có lượt hỏng"), "tab «Có lượt hỏng»")
  assert.equal(hangCua("Nạp 15 phút"), undefined, "đối chứng: không lượt hỏng thì không hàng nào ở tab ấy")
  await go2()

  await admin.query("TRUNCATE job_step_runs")
  await nap(m, [{ batDau: nowMs - 5 * GIO, ma: { [m.steps[1]]: 3, [m.steps[3]]: 9 } }])
  const kiem = async () => {
    const l = cuaTen(await docSo(nowMs), "Nạp 15 phút").luot[0]
    assert.deepEqual([l.buoc?.so, l.buoc?.tong, l.ma], [2, 6, 3], "LCO-AC-2 hai bước hỏng: phải nêu bước hỏng đầu tiên")
  }
  await kiem()
  const cuoi = VIEW.replace("(array_agg(step ORDER BY id) FILTER", "(array_agg(step ORDER BY id DESC) FILTER")
  assert.notEqual(cuoi, VIEW, "bản phá view phải khác bản gốc")
  await admin.query(cuoi)
  try {
    await assert.rejects(kiem, /LCO-AC-2 hai bước hỏng/, "chiều đỏ: lấy bước hỏng cuối phải đỏ")
  } finally {
    await admin.query(VIEW)
  }
})

// ---- AC-3 ----

test("LCO-AC-3 bốn kết quả đi qua sổ thật ra đúng bốn nhãn cho đúng bốn lượt", async () => {
  const nowMs = Date.now()
  const m = muc("s03-nap-15phut")
  await nap(m, [
    { batDau: nowMs - 9 * GIO },
    { batDau: nowMs - 7 * GIO, ma: { [m.steps[4]]: 2 } },
    { batDau: nowMs - 5 * GIO, buoc: m.steps.slice(0, 1) },
    { batDau: nowMs - 30_000, buoc: m.steps.slice(0, 2) },
  ])
  const kiem = async (d: Doc) => {
    const go = await dung({ ok: true, data: await docSo(nowMs, d) })
    try {
      const luot = await moNgan("Nạp 15 phút")
      const nhan = ["Đang chạy", "Dừng giữa chừng", "Hỏng", "Xong"]
      assert.equal(luot.length, 4)
      luot.forEach((t, i) => assert.ok(t.includes(nhan[i]), `LCO-AC-3 lượt ${i + 1} phải là «${nhan[i]}», có: ${t}`))
      assert.ok(luot[1].includes("Sau bước 1/6 «Nạp bài và hồ sơ»"), "lượt dừng giữa chừng nêu bước cuối đã chạy")
      assert.equal(cuaTen(await docSo(nowMs, d), "Nạp 15 phút").luot.filter((l) => l.ketQua === "failed").length, 1, "lượt đang chạy không tính là hỏng")
    } finally {
      await go()
    }
  }
  await kiem(doc)
  const doi = await docPha("ketQua: r.status,", 'ketQua: r.status === "open" ? "incomplete" : r.status === "incomplete" ? "open" : r.status,')
  await assert.rejects(kiem(doi), /LCO-AC-3 lượt 1 phải là «Đang chạy»/, "chiều đỏ: đổi chỗ hai nhãn phải đỏ")
})

// ---- AC-4 ----

test("LCO-AC-4 lượt không giờ không tính; mỗi lịch một mốc «chưa ghi giờ»; lịch khai chưa đo mà có sổ hiện như đã đo", async () => {
  const nowMs = Date.now()
  const dau = dauTuan(nowMs)
  const nhanh = muc("s03-nap-15phut")
  const dem = muc("s03-nap-dem")
  await nap(nhanh, [{ batDau: 0, gio: false }, { batDau: 0, gio: false }, { batDau: dau + 2 * NGAY + GIO }])
  await nap(dem, [{ batDau: dau + 4 * NGAY + GIO }])
  const thu: Muc = { ten: "s02-ngay", schedule: "s02-ngay", job: "thu-hang-ngay-mau", source: "S02", steps: ["mot", "hai"], khai: null }
  await nap(thu, [{ batDau: nowMs - 3 * GIO }], { schedule: thu.schedule, job: thu.job, source: thu.source, steps: thu.steps })
  const { bayNgay, nguonThieuSo } = await import("../src/lib/luot-chay")
  const kiem = async (d: Doc) => {
    const so = await docSo(nowMs, d)
    const cua = (ten: string) => bayNgay(cuaTen(so, ten), nowMs).map((n) => n.muc)
    assert.deepEqual(cua("Nạp 15 phút"), ["chua-ghi-gio", "chua-ghi-gio", "dat", "khong-luot", "khong-luot", "khong-luot", "khong-luot"], "LCO-AC-4 lịch 15 phút: mốc «chưa ghi giờ» sai")
    assert.deepEqual(cua("Nạp đêm"), ["chua-ghi-gio", "chua-ghi-gio", "chua-ghi-gio", "chua-ghi-gio", "dat", "khong-luot", "khong-luot"], "LCO-AC-4 lịch đêm: mốc «chưa ghi giờ» sai")
    return so
  }
  const so = await kiem(doc)
  assert.equal(cuaTen(so, "Nạp 15 phút").luot.length, 1, "hai lượt không giờ không vào ngày nào")
  assert.deepEqual([cuaTen(so, "Thu hằng ngày").luot.length, cuaTen(so, "Thu hằng ngày").nguon], [1, "S02"], "lịch khai chưa đo mà có sổ thì hiện như đã đo")
  assert.equal(so.chuaDo.length, 17, "lịch ấy rời danh sách chưa đo")
  assert.ok(!nguonThieuSo(so).chua.includes("S02"), "mã nguồn rời chú thích «chưa đo»")
  const gom = await docPha("min(started_at) AS tu", "min(min(started_at)) OVER (PARTITION BY job) AS tu")
  await assert.rejects(kiem(gom), /LCO-AC-4 lịch đêm/, "chiều đỏ: gom mốc theo tên tác vụ, bỏ lịch, phải đỏ")
})

// ---- AC-5 ----

test("LCO-AC-5 không tên thô nào của sổ xuống trình duyệt; bước, tác vụ lạ nói «chưa có nhãn»", async () => {
  const nowMs = Date.now()
  const GIA = "nguongiaxyz"
  const bam256 = (c: string) => `sha256:${createHash("sha256").update(c).digest("hex")}`
  const mau = (lich: string, job: string, steps: string[], source: string | null): Muc => ({ ten: lich, schedule: lich, job, source, steps, khai: { schedule: lich, job, source, steps } })
  const coNhan = mau(`${GIA}-dem`, `${GIA}-daily`, [`thu-${GIA}`, "chuyen-tin", "buoc-chua-nhan", "buoc-bon", "buoc-nam", "buoc-sau"], "S05")
  const la = mau(`${GIA}-la`, `la-${GIA}`, [`mo-${GIA}`, "dong-la"], "S06")
  const la2 = mau(`hai-${GIA}`, `la-hai-${GIA}`, ["mot-la"], null)
  await nap(coNhan, [{ batDau: nowMs - 6 * GIO, ma: { [coNhan.steps[0]]: 4 } }, { batDau: nowMs - 5 * GIO, ma: { "buoc-chua-nhan": 5 } }], coNhan.khai)
  await nap(la, [{ batDau: nowMs - 4 * GIO, ma: { [la.steps[0]]: 1 } }], la.khai)
  await nap(la2, [{ batDau: nowMs - 3 * GIO }], la2.khai)
  for (const m of ["s06-ngay", "nap-s05", "cloud-sync"].map(muc)) await nap(m, [{ batDau: nowMs - 2 * GIO - 5 * PHUT, ma: { [m.steps[0]]: 1 } }])
  const { TAC_VU, CHUA_DO } = await import("../src/lib/luot-chay-danh-muc")
  const danhMuc: DanhMuc = {
    chuaDo: CHUA_DO,
    tacVu: [...TAC_VU, { id: "gia", schedule: bam256(coNhan.schedule), job: bam256(coNhan.job), nguon: "S05", ten: "Tác vụ mẫu có băm", buoc: [[bam256(coNhan.steps[0]), "Thu mẫu"], ["chuyen-tin", "Chuyển mẫu"]] }],
  }
  const ten = (await admin.query("SELECT DISTINCT unnest(ARRAY[schedule, job, step]) AS t FROM job_step_runs")).rows.map((r) => r.t as string)
  assert.ok(ten.length >= 25, "phải có đủ tên để quét")
  // Tên giả bắt cả khi nằm trong chuỗi dài hơn; tên thường so trọn từ để «nap» không trúng chữ khác.
  const coMat = (chuoi: string) => ten.filter((t) => new RegExp(`(?<![\\w-])${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`).test(chuoi)).length + (chuoi.includes(GIA) ? 1 : 0)

  const kiem = async (d: Doc) => {
    const so = await docSo(nowMs, d, danhMuc)
    const go = await dung({ ok: true, data: so })
    try {
      let html = document.body.innerHTML
      const chuHang = hangBang().map(chu).join(" | ")
      await bam(tab("Có lượt hỏng"), "tab «Có lượt hỏng»")
      for (const t of ["Tác vụ mẫu có băm", "Tác vụ chưa có nhãn 1", "Tác vụ chưa có nhãn 2"].filter((x) => hangCua(x))) {
        const luot = await moNgan(t)
        html += document.body.innerHTML
        if (t === "Tác vụ mẫu có băm") {
          assert.ok(luot[0].includes("Ở bước 3/6 (chưa có nhãn), mã thoát 5"), "bước chưa có nhãn phải hiện «bước 3/6 (chưa có nhãn)»")
          assert.ok(luot[1].includes("Ở bước 1/6 «Thu mẫu», mã thoát 4"), "bước có nhãn qua băm phải hiện nhãn")
        }
        await React.act(async () => { document.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true })) })
        await React.act(async () => { await new Promise((r) => setTimeout(r, 30)) })
      }
      assert.equal(coMat(html), 0, "LCO-AC-5 HTML có tên thô của sổ")
      assert.equal(coMat(JSON.stringify(so)), 0, "LCO-AC-5 dữ liệu truyền xuống có tên thô của sổ")
      return { so, chuHang }
    } finally {
      await go()
    }
  }
  const { so, chuHang } = await kiem(doc)
  const la0 = so.tacVu.filter((t) => t.ten.startsWith("Tác vụ chưa có nhãn"))
  assert.deepEqual(la0.map((t) => t.nguon).sort(), ["S06", null], "tác vụ lạ vẫn có hàng, kèm mã nguồn khi sổ có")
  assert.ok(chuHang.includes("Tác vụ chưa có nhãn"), "hàng của tác vụ lạ có trên màn")
  console.log(`LCO-AC-5 đã quét ${ten.length} tên của sổ, có mặt 0`)
  const kem = await docPha("?.[1] ?? null }", "?.[1] ?? null, goc: xau } as never")
  await assert.rejects(kiem(kem), /LCO-AC-5 dữ liệu truyền xuống có tên thô/, "đối chứng: truyền kèm tên gốc thì phép quét phải đỏ")
})

// ---- AC-7 ----

/** Dựng TRỌN trang như máy chủ: trả phần gửi về đầu tiên và toàn bộ. */
async function dungTrang(nowMs: number): Promise<{ dau: string; het: string; giay: number }> {
  const { CollectionsContent } = await import("../src/components/ops/collections/collections-content")
  const { renderToPipeableStream } = await import("react-dom/server")
  const t0 = Date.now()
  const cay = await CollectionsContent({ nowMs, getUser: async () => null })
  return new Promise((xong, hong) => {
    const ra = new PassThrough()
    const khuc: string[] = []
    let dau = ""
    ra.on("data", (b: Buffer) => khuc.push(b.toString("utf8")))
    ra.on("end", () => xong({ dau, het: khuc.join(""), giay: (Date.now() - t0) / 1000 }))
    const luong = renderToPipeableStream(cay, {
      onShellReady() {
        luong.pipe(ra)
        setTimeout(() => { dau = khuc.join("") }, 300)
      },
      onShellError: hong,
      onError: (e) => { console.error("lỗi dựng trang:", (e as Error).message) },
    })
  })
}
/** Thành phần NguonVaLenh, đứng ngay trước vùng lượt chạy; tên trên màn là «Sức khoẻ nguồn». */
const VUNG_KHAC = "Sức khoẻ nguồn"

test("LCO-AC-7 trống, lỗi, chậm, sổ cũ đều có trạng thái riêng, các vùng khác của trang vẫn hiện; sổ lành lại thì ra số", async () => {
  const nowMs = Date.now()
  const m = muc("s03-nap-15phut")

  const trong = await dungTrang(nowMs)
  assert.match(trong.het, /data-luot-chay-trong/, "sổ trống ra trạng thái trống")
  assert.ok(trong.het.includes("Tải lại") && trong.het.includes(VUNG_KHAC))

  await nap(m, [{ batDau: nowMs - 3 * GIO }])
  const datNap = (phut: number) => admin.query("UPDATE job_step_runs SET loaded_at = to_timestamp($1 / 1000.0)", [nowMs - phut * PHUT])
  await datNap(46)
  const cu = await dungTrang(nowMs)
  const gioCu = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" }).format(nowMs - 46 * PHUT)
  assert.match(cu.het, /data-so-cu/, "46 phút không nạp phải có cảnh báo")
  assert.ok(cu.het.includes("Sổ lượt chạy ngừng cập nhật") && cu.het.includes(gioCu) && cu.het.includes(VUNG_KHAC), "cảnh báo kèm giờ nạp cuối")
  await datNap(44)
  assert.doesNotMatch((await dungTrang(nowMs)).het, /data-so-cu/, "44 phút thì chưa cảnh báo")

  // Sổ ngừng lâu hơn bảy ngày: vẫn là «ngừng cập nhật», không phải «chưa có lượt».
  await admin.query("UPDATE job_step_runs SET started_at = started_at - interval '9 days', ended_at = ended_at - interval '9 days', loaded_at = loaded_at - interval '9 days'")
  const rat = await dungTrang(nowMs)
  assert.match(rat.het, /data-so-cu/)
  assert.doesNotMatch(rat.het, /data-luot-chay-trong/, "sổ có dòng cũ thì không nói «chưa có lượt chạy nào»")

  // Lược đồ chung của DB thử cũng có view này, nên chỉ xoá thì câu đọc rơi sang đó: thay bằng view thiếu cột.
  await admin.query("DROP VIEW job_runs; CREATE VIEW job_runs AS SELECT 1 AS hong")
  const loi = await dungTrang(nowMs)
  assert.match(loi.het, /data-luot-chay-loi/, "không đọc được sổ thì ra hộp lỗi")
  assert.ok(loi.het.includes("Thử lại") && loi.het.includes(VUNG_KHAC))
  assert.doesNotMatch(loi.het, /job_runs|job_step_runs|does not exist|relation/, "câu lỗi của DB không xuống trình duyệt")
  await admin.query(`DROP VIEW job_runs; ${VIEW}`)

  await admin.query("TRUNCATE job_step_runs")
  await nap(m, [{ batDau: nowMs - 2 * GIO - PHUT }])
  const lanh = await dungTrang(nowMs)
  assert.doesNotMatch(lanh.het, /data-luot-chay-loi/)
  assert.match(lanh.het, /data-so-luot="[^"]+">1</, "dựng lại view rồi đọc lại: vùng ra số")

  const khoa = new pg.Client({ connectionString: urlCua(S) })
  await khoa.connect()
  try {
    await khoa.query("BEGIN; LOCK TABLE job_step_runs IN ACCESS EXCLUSIVE MODE")
    const cham = await dungTrang(nowMs)
    assert.ok(cham.dau.includes("Đang tải lượt chạy") && cham.dau.includes(VUNG_KHAC), "phần đầu trang có khung chờ và các vùng khác")
    assert.doesNotMatch(cham.dau, /data-luot-chay-loi/)
    assert.match(cham.het, /data-luot-chay-loi/, "quá hạn thì vùng ra hộp lỗi")
    assert.ok(cham.giay >= 4.5 && cham.giay < 9, `hạn 5 giây, đo ${cham.giay}`)
  } finally {
    await khoa.query("ROLLBACK")
    await khoa.end()
  }
})

// ---- AC-8, đối chứng ----

test("LCO-AC-8 đối chứng ở máy thu: phép ghi câu SQL bắt được câu đọc sổ", async () => {
  const cau: string[] = []
  const goc = pg.Client.prototype.query
  pg.Client.prototype.query = function (this: pg.Client, ...a: unknown[]) {
    cau.push(typeof a[0] === "string" ? a[0] : String((a[0] as { text?: string })?.text ?? ""))
    return (goc as (...x: unknown[]) => unknown).apply(this, a)
  } as never
  try {
    const { het } = await dungTrang(Date.now())
    assert.match(het, /id="luot-chay"/, "máy thu có vùng lượt chạy")
  } finally {
    pg.Client.prototype.query = goc
  }
  assert.ok(cau.some((c) => c.includes("job_step_runs")), "phép ghi phải bắt được câu đọc sổ")
})
