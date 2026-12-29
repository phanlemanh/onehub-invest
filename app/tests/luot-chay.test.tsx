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
const SQL_186 = readFileSync(path.join(GOC, "db/migrations/186_luot_ngan_hien_xong_ngay.sql"), "utf8")
const viewCua = (sql: string) => sql.slice(sql.indexOf("CREATE OR REPLACE VIEW job_runs"), sql.lastIndexOf("COMMIT;"))
const VIEW = viewCua(SQL_186)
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
    await admin.query(SQL_186)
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
type LuotMau = { batDau: number; buoc?: string[]; ma?: Record<string, number>; gio?: boolean; giay?: number }
/** Một lượt bắt đầu đúng `batDau` (ms), mỗi bước `giay` giây; khuôn dòng như job_step ghi. */
const NHANH = 0 // tách ra để lưới quét JSG-AC-4 không đọc nhầm mẫu chuỗi này thành bộ đọc neo cuối dòng
const dongLuot = (m: Muc, { batDau, buoc = m.steps, ma = {}, gio = true, giay = 10 }: LuotMau) => buoc.map((b, i) =>
  `JOB STEP [${m.job}] bước ${b} mã ${ma[b] ?? 0} giây ${giay} nhanh ${NHANH}${gio ? ` luc ${new Date(tron(batDau) + (i + 1) * giay * 1000).toISOString().replace(/\.\d{3}Z$/, "Z")}` : ""}\n`).join("")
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
async function docPha(...cap: [tu: string, thanh: string][]): Promise<Doc> {
  let ma = readFileSync(path.join(APP, "src/lib/luot-chay-doc.ts"), "utf8")
  for (const [tu, thanh] of cap) {
    assert.equal(ma.split(tu).length, 2, `bản phá: không thấy đúng một chỗ «${tu}»`)
    ma = ma.replace(tu, () => thanh)
  }
  mkdirSync(CHEP, { recursive: true })
  const f = path.join(CHEP, `doc-${++stt}.ts`)
  writeFileSync(f, ma.replace(/from "\.\//g, 'from "@/lib/'))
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

/** Pool mượn kết nối thật rồi cho ca chạm vào kết nối trước khi trao cho câu đọc. */
const muonQua = (cham: (c: pg.PoolClient) => void) => ({
  connect: (xong: (e: Error | undefined, c?: pg.PoolClient, tra?: (l?: Error | boolean) => void) => void) => { pool.connect((e, c, tra) => { if (c) cham(c); xong(e, c, tra) }) },
}) as unknown as Pick<pg.Pool, "connect">

// ---- AC-1 ----

/** Câu đếm viết riêng trên bảng bước: không dùng view, không dùng mốc giờ của app. */
const DEM_RIENG = `SELECT schedule, extract(epoch FROM dau) * 1000 AS luc, extract(epoch FROM cuoi - dau) AS giay,
    CASE WHEN hong THEN 'failed' WHEN so >= can THEN 'ok' ELSE 'khac' END AS kq
  FROM (SELECT schedule, job, run_key, min(started_at) AS dau, max(ended_at) AS cuoi, bool_or(exit_code <> 0) AS hong, count(DISTINCT step_no) AS so, max(steps_expected) AS can
          FROM job_step_runs GROUP BY 1, 2, 3) x
 WHERE (dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date > (to_timestamp($1 / 1000.0) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 7
 ORDER BY schedule, dau DESC`

/** Chữ mong đợi trên màn, viết riêng ở đây, không dùng hàm định dạng của app. */
const NHAN_RIENG: Record<string, string> = { ok: "Xong", failed: "Hỏng" }
const lucRieng = (ms: number) => { const d = new Date(ms + 7 * GIO).toISOString(); return `${d.slice(11, 16)} · ${d.slice(8, 10)}/${d.slice(5, 7)}` }
const giayRieng = (s: number) => {
  const [g, p, d] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]
  return (g ? [g && `${g} giờ`, p && `${p} phút`] : [p && `${p} phút`, d && `${d} giây`]).filter(Boolean).join(" ")
}
/** Từng lượt trên MÀN (ngăn và cột «Lượt gần nhất») so với câu đếm riêng. */
async function kiemMan(so: So, rieng: { schedule: string; luc: string; giay: string; kq: string }[], ten: Record<string, string>) {
  for (const [lich, nhan] of Object.entries(ten)) {
    const mong = rieng.filter((r) => r.schedule === lich).map((r) => [lucRieng(Number(r.luc)), NHAN_RIENG[r.kq], giayRieng(Number(r.giay))])
    const go = await dung({ ok: true, data: so })
    try {
      const hang = chu(hangCua(nhan))
      assert.ok(hang.includes(`${mong[0][1]}${mong[0][0]} · ${mong[0][2]}`), `LCO-AC-1 ${lich}: «Lượt gần nhất» trên màn phải là ${mong[0].join(", ")}, có: ${hang}`)
      await moNgan(nhan)
      const co = [...nganMo()!.querySelectorAll("tbody tr")].map((tr) => [...tr.querySelectorAll("td")].map(chu)).map(([luc, kq, giay]) => [luc, Object.values(NHAN_RIENG).find((n) => kq.startsWith(n)) ?? kq, giay])
      assert.deepEqual(co, mong, `LCO-AC-1 ${lich}: giờ, kết quả, thời lượng trên màn lệch câu đếm riêng`)
    } finally {
      await go()
    }
  }
}

test("LCO-AC-1 số lượt, giờ, thời lượng, kết quả bằng câu đếm riêng; mép 00:00 giờ VN; hai lịch một tên tác vụ là hai hàng", async () => {
  const nowMs = Date.now()
  const dau = dauTuan(nowMs)
  const nhanh = muc("s03-nap-15phut")
  await nap(nhanh, [
    { batDau: dau - 1000 }, // 23:59:59 của ngày thứ tám, vắt qua nửa đêm
    { batDau: dau, giay: 12 }, // đúng 00:00:00
    { batDau: dau + 5 * GIO, ma: { [nhanh.steps[2]]: 7 }, giay: 1 },
    { batDau: dau + NGAY - 20_000, giay: 1250 }, // vắt nửa đêm: thuộc ngày bắt đầu
    { batDau: nowMs - 5 * GIO },
  ])
  await nap(muc("s03-nap-dem"), [{ batDau: dau + 2 * NGAY }, { batDau: dau + 3 * NGAY }])
  await nap(muc("cloud-sync"), [{ batDau: nowMs - 4 * GIO }])

  const ten: Record<string, string> = { "s03-nap-15phut": "Nạp 15 phút", "s03-nap-dem": "Nạp đêm", "cloud-sync": "Đồng bộ máy chủ" }
  const rieng = (await admin.query(DEM_RIENG, [nowMs])).rows
  const kiem = async (m: Doc) => {
    const so = await docSo(nowMs, m)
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

  await kiemMan(so, rieng, ten)
  // Chiều đỏ của phép so trên màn: đổi đúng một ô của một lượt cũ (không phải lượt gần nhất) rồi dựng.
  const doi = (them: (l: So["tacVu"][number]["luot"][number]) => object): So => ({ ...so, tacVu: so.tacVu.map((t) => (t.ten === "Nạp 15 phút" ? { ...t, luot: t.luot.map((l, i) => (i === 1 ? { ...l, ...them(l) } : l)) } : t)) })
  for (const [o, sai] of [["giờ", doi((l) => ({ luc: l.luc + PHUT }))], ["thời lượng", doi((l) => ({ giay: (l.giay ?? 0) + PHUT }))], ["kết quả", doi(() => ({ ketQua: "failed" }))]] as const)
    await assert.rejects(kiemMan(sai, rieng, ten), /trên màn lệch câu đếm riêng/, `chiều đỏ: sai ${o} trên màn phải đỏ`)

  const utc = await docPha(["vnDayStart(vnDayKey(nowMs - (SO_NGAY - 1) * NGAY_MS))", "new Date(Math.floor((nowMs - (SO_NGAY - 1) * NGAY_MS) / NGAY_MS) * NGAY_MS)"])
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
  assert.ok(h.includes("1 hỏng") && h.includes(`hỏng ở bước 2/${m.steps.length} «Chuyển bài thành tin»`) && h.includes(gio), `hàng phải nêu giờ và bước hỏng, có: ${h}`)
  const luot = await moNgan("Nạp 15 phút")
  assert.equal(luot.length, 3)
  assert.deepEqual(luot.map((t) => t.includes("Hỏng")), [false, true, false], "đúng một lượt mang nhãn «Hỏng», đúng chỗ")
  assert.ok(luot[1].includes(`Ở bước 2/${m.steps.length} «Chuyển bài thành tin», mã thoát 1`) && luot[1].includes(gio))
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
    assert.deepEqual([l.buoc?.so, l.buoc?.tong, l.ma], [2, m.steps.length, 3], "LCO-AC-2 hai bước hỏng: phải nêu bước hỏng đầu tiên")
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
      assert.ok(luot[1].includes(`Sau bước 1/${m.steps.length} «Nạp bài và hồ sơ»`), "lượt dừng giữa chừng nêu bước cuối đã chạy")
      assert.equal(cuaTen(await docSo(nowMs, d), "Nạp 15 phút").luot.filter((l) => l.ketQua === "failed").length, 1, "lượt đang chạy không tính là hỏng")
    } finally {
      await go()
    }
  }
  await kiem(doc)
  const doi = await docPha(["ketQua: r.status,", 'ketQua: r.status === "open" ? "incomplete" : r.status === "incomplete" ? "open" : r.status,'])
  await assert.rejects(kiem(doi), /LCO-AC-3 lượt 1 phải là «Đang chạy»/, "chiều đỏ: đổi chỗ hai nhãn phải đỏ")
})

test("LCO-AC-3 lượt ngắn vẫn «Xong» nhưng nêu số bước đã chạy; ngăn không nói lượt nào cũng đủ bước", async () => {
  const nowMs = Date.now()
  const m = muc("cloud-sync")
  // Lượt bốn bước chỉ là đã kết khi tệp bọc in dòng bỏ bước đo ngay sau nó.
  const log = path.join(TAM, "dang-ngan.log")
  writeFileSync(log, dongLuot(m, { batDau: nowMs - 7 * GIO }) + dongLuot(m, { batDau: nowMs - 6 * GIO, buoc: m.steps.slice(0, 4) })
    + "bước đo: lượt đo khác đang chạy, bỏ trong lượt này\n" + dongLuot(m, { batDau: nowMs - 5 * GIO, buoc: ["sync-cloud"] }))
  assert.equal((await napJob(admin, m.khai as never, { log })).them, 16)
  const go = await dung({ ok: true, data: await docSo(nowMs) })
  const luot = await moNgan("Đồng bộ máy chủ")
  assert.deepEqual(luot.map((t) => t.includes("Xong")), [true, true, true])
  assert.deepEqual(luot.map((t) => /Chạy (\d+\/\d+) bước/.exec(t)?.[1] ?? null), ["1/11", "4/11", null], "lượt ngắn nêu số bước đã chạy, lượt đủ bước thì không")
  assert.ok(chu(nganMo()).includes("11 bước khi chạy đủ") && !chu(nganMo()).includes("bước mỗi lượt"))
  await go()

  // Lượt mới nhất vừa kết ở dạng ngắn: «Xong» ngay, nêu số bước đã chạy. Lượt dở thật thì «Đang chạy».
  await nap(m, [{ batDau: nowMs - 10 * PHUT, buoc: ["sync-cloud"] }])
  const dem = muc("s03-nap-dem")
  await nap(dem, [{ batDau: nowMs - 10 * PHUT, buoc: dem.steps.slice(0, 2) }])
  const kiemMoi = async () => {
    const go2 = await dung({ ok: true, data: await docSo(nowMs) })
    try {
      const dongBo = chu(hangCua("Đồng bộ máy chủ"))
      assert.ok(dongBo.includes("Xong") && dongBo.includes("chạy 1/11 bước") && !dongBo.includes("Đang chạy"), `BT33 hàng Đồng bộ máy chủ phải là «Xong», «chạy 1/11 bước», có: ${dongBo}`)
      const napDem = chu(hangCua("Nạp đêm"))
      assert.ok(napDem.includes("Đang chạy") && napDem.includes(`đã chạy 2/${dem.steps.length} bước`), `lượt dở vẫn «Đang chạy», có: ${napDem}`)
      assert.match((await moNgan("Đồng bộ máy chủ"))[0], /XongChạy 1\/11 bước/)
    } finally {
      await go2()
    }
  }
  await kiemMoi()
  await admin.query(viewCua(SQL_182))
  try {
    await assert.rejects(kiemMoi, /BT33 hàng Đồng bộ máy chủ .*Đang chạy/, "chiều đỏ: view của 182 còn để lượt ngắn đang chạy")
  } finally {
    await admin.query(VIEW)
  }
})

// ---- AC-4 ----

test("LCO-AC-4 lượt không giờ không tính; mỗi lịch một mốc «chưa ghi giờ»; lịch khai chưa đo mà có sổ hiện như đã đo", async () => {
  const nowMs = Date.now()
  const dau = dauTuan(nowMs)
  const nhanh = muc("s03-nap-15phut")
  const dem = muc("s03-nap-dem")
  await nap(nhanh, [{ batDau: 0, gio: false }, { batDau: 0, gio: false }, { batDau: dau + 2 * NGAY + GIO }])
  await nap(dem, [{ batDau: dau + 4 * NGAY + GIO }])
  const thu: Muc = { ten: "s03-nhip", schedule: "s03-nhip", job: "kiem-nhip-mau", source: "S03", steps: ["mot", "hai"], khai: null }
  await nap(thu, [{ batDau: nowMs - 3 * GIO }], { schedule: thu.schedule, job: thu.job, source: thu.source, steps: thu.steps })
  await nap(muc("s10-bang-hang"), [{ batDau: nowMs - 2 * GIO }])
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
  assert.deepEqual([cuaTen(so, "Kiểm nhịp kênh").luot.length, cuaTen(so, "Kiểm nhịp kênh").nguon], [1, "S03"], "lịch khai chưa đo mà có sổ thì hiện như đã đo")
  assert.equal(so.chuaDo.length, 5, "lịch ấy rời danh sách chưa đo")
  assert.deepEqual([nguonThieuSo(so).chua.includes("S09"), nguonThieuSo(so).chua.includes("S10")], [true, false], "S10 có lượt đầu thì rời chú thích «chưa đo», S09 còn")
  const go = await dung({ ok: true, data: so })
  const hang = chu(hangCua("Kiểm nhịp kênh"))
  assert.ok(hang.includes("S03") && hang.includes("Xong") && !hang.includes("Chưa đo"), `hàng trên màn phải như đã đo, có: ${hang}`)
  assert.equal(chu(hangCua("Kiểm nhịp kênh")?.querySelector("[data-so-luot]")), "1")
  const chuThich = /Chưa đo tác vụ nào của ([^.]*)\./.exec(chu(document.querySelector("[data-luot-chay]")))?.[1]
  assert.ok(chuThich?.includes("S09") && !chuThich.includes("S10"), `chú thích không còn S10, có: ${chuThich}`)
  // Danh mục có tác vụ mà sổ chưa có dòng nào ghi giờ: «Chưa đo», không phải «không có lượt».
  await bam(tab("Chưa đo"), "tab «Chưa đo»")
  assert.ok(chu(hangCua("Thu và nạp")).includes("Chưa đo"), "tác vụ chưa có dòng nào trong sổ đứng ở tab «Chưa đo»")
  await go()
  const gom = await docPha(["min(s.started_at) AS tu", "min(min(s.started_at)) OVER (PARTITION BY s.job) AS tu"])
  await assert.rejects(kiem(gom), /LCO-AC-4 lịch đêm/, "chiều đỏ: gom mốc theo tên tác vụ, bỏ lịch, phải đỏ")
})

test("LCO-AC-4 BT31 bốn lịch đo và sao lưu có sổ: bản phụ hỏng (tệp bọc thoát 20) là «Hỏng» ở bước «Chép bản phụ», ba lịch kia «Xong»", async () => {
  const nowMs = Date.now()
  const chinh = muc("sao-luu-ssd")
  await nap(chinh, [{ batDau: nowMs - 26 * GIO }, { batDau: nowMs - 2 * GIO, ma: { "ban-phu": 1 } }])
  const LANH = { "do-chi-tieu-thu": "Đo chỉ tiêu thu", "sao-luu-ssd-kiem": "Kiểm bản sao lưu", "sao-luu-ssd-kiem-db": "Kiểm bản sao lưu cơ sở dữ liệu" }
  for (const lich of Object.keys(LANH)) await nap(muc(lich), [{ batDau: nowMs - 3 * GIO }])
  const so = await docSo(nowMs)
  assert.equal(so.chuaDo.length, 6)
  for (const ten of ["Sao lưu ổ ngoài", ...Object.values(LANH)]) assert.ok(!so.chuaDo.some((k) => k.ten === ten), `«${ten}» phải rời danh sách «Chưa đo»`)
  assert.deepEqual(cuaTen(so, "Sao lưu ổ ngoài").luot.map((l) => l.ketQua), ["failed", "ok"], "bản phụ hỏng không được đọc thành lượt đạt")
  const go = await dung({ ok: true, data: so })
  for (const ten of Object.values(LANH)) assert.ok(chu(hangCua(ten)).includes("Xong"), `hàng «${ten}» phải là «Xong», có: ${chu(hangCua(ten))}`)
  const luot = await moNgan("Sao lưu ổ ngoài")
  assert.ok(luot[0].includes("Hỏng") && luot[0].includes("Ở bước 3/5 «Chép bản phụ»"), `lượt mới nhất phải «Hỏng» ở bước «Chép bản phụ», có: ${luot[0]}`)
  assert.ok(luot[1].includes("Xong"))
  await go()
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
  await nap(coNhan, [{ batDau: nowMs - 6 * GIO, ma: { [coNhan.steps[0]]: 4 } }, { batDau: nowMs - 5 * GIO, ma: { "buoc-chua-nhan": 5 } },
    // Bước tệp bọc đã in mà bên ghi chưa khai: sổ để trống số thứ tự.
    { batDau: nowMs - 4.5 * GIO, buoc: [...coNhan.steps.slice(0, 2), "buoc-ngoai-khai"], ma: { "buoc-ngoai-khai": 6 } },
    { batDau: nowMs - 4 * GIO, buoc: [...coNhan.steps, "buoc-them-cuoi"], ma: { "buoc-them-cuoi": 7 } }], coNhan.khai)
  assert.equal((await admin.query("SELECT count(*)::int AS n FROM job_step_runs WHERE step_no IS NULL")).rows[0].n, 2, "hai bước ngoài khai phải vào sổ không số thứ tự")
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
      const co = ["Tác vụ mẫu có băm", "Tác vụ chưa có nhãn 1", "Tác vụ chưa có nhãn 2"].filter((x) => hangCua(x))
      assert.ok(co.includes("Tác vụ mẫu có băm") && co.length === 2, `tab «Có lượt hỏng» phải có tác vụ mẫu và đúng một tác vụ lạ hỏng, có ${co.length}`)
      for (const t of co) {
        const luot = await moNgan(t)
        html += document.body.innerHTML
        if (t === "Tác vụ mẫu có băm") {
          assert.ok(luot[1].includes("Ở bước 3/6 (chưa có nhãn), mã thoát 6"), `LCO-AC-5 bước ngoài khai phải có số thứ tự, có: ${luot[1]}`)
          assert.ok(luot[0].includes("Ở bước 7/7 (chưa có nhãn), mã thoát 7"), "bước ngoài khai đứng sau bước cuối: tổng không nhỏ hơn số thứ tự")
          assert.ok(luot[2].includes("Ở bước 3/6 (chưa có nhãn), mã thoát 5"), "bước chưa có nhãn phải hiện «bước 3/6 (chưa có nhãn)»")
          assert.ok(luot[3].includes("Ở bước 1/6 «Thu mẫu», mã thoát 4"), "bước có nhãn qua băm phải hiện nhãn")
        }
        await React.act(async () => { document.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true })) })
        await React.act(async () => { await new Promise((r) => setTimeout(r, 30)) })
      }
      assert.equal(coMat(html), 0, "LCO-AC-5 HTML có tên thô của sổ")
      assert.equal(coMat(JSON.stringify(so)), 0, "LCO-AC-5 dữ liệu truyền xuống có tên thô của sổ")
      // `next dev` đẩy cả giá trị trung gian của lượt dựng xuống trình duyệt (kênh gỡ lỗi RSC), nên tên thô phải ở lại trong DB.
      const dongTho: unknown[] = []
      type Xong = (e: Error | null, r?: { rows?: unknown[] }) => void
      const nghe = muonQua((c) => {
        const q = c.query.bind(c) as (cau: string, thamSo: unknown[], xong: Xong) => void
        c.query = ((cau: string, thamSo: unknown[], xong: Xong) => q(cau, thamSo, (e, r) => { dongTho.push(...(r?.rows ?? [])); xong(e, r) })) as never
        const tra = c.release.bind(c)
        c.release = (e) => { delete (c as unknown as Record<string, unknown>).query; tra(e) }
      })
      await d.docSoLuotChay(nghe, nowMs, danhMuc)
      assert.ok(dongTho.length >= 10, "phép nghe phải bắt được dòng DB trả về")
      assert.equal(coMat(JSON.stringify(dongTho)), 0, "LCO-AC-5 dòng DB trả về còn tên thô của sổ")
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
  // Bản phá: câu SQL trả tên thô, app tự băm rồi so.
  const THO: [string, string][] = [["`'sha256:' || encode(sha256(convert_to(${cot}, 'UTF8')), 'hex')`", "cot"], ["boolean => bam === (", "boolean => `sha256:${createHash(\"sha256\").update(bam).digest(\"hex\")}` === ("]]
  await assert.rejects(kiem(await docPha(...THO)), /LCO-AC-5 dòng DB trả về còn tên thô/, "đối chứng: câu SQL trả tên thô thì phải đỏ")
  const kem = await docPha(...THO, ["?.[1] ?? null }", "?.[1] ?? null, goc: xau } as never"])
  await assert.rejects(kiem(kem), /LCO-AC-5 dữ liệu truyền xuống có tên thô/, "đối chứng: truyền kèm tên gốc thì phép quét phải đỏ")
  const tho = await docPha(...THO, ["nguon: m.source_code, ten: la.length", "nguon: m.schedule, ten: la.length"])
  await assert.rejects(kiem(tho), /LCO-AC-5 HTML có tên thô/, "đối chứng: in tên lịch ra màn thì phép quét HTML phải đỏ")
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
/** Neo các vùng khác của trang, viết trước từ collections-view.tsx (máy thu): ba vùng trước vùng lượt chạy, rồi bốn vùng sau. */
const VUNG_KHAC = ["luong", "suc-khoe-nguon", "nguon", "nguon-kho", "lockdown", "nhom-s03", "may-moc"]
/** Vùng khác không thấy trên màn. */
const vungMat = (html: string) => VUNG_KHAC.filter((id) => !html.includes(`id="${id}"`))
/** Trọn một phần tử div mang thuộc tính `data-…`, tính cả div lồng. */
function theDiv(html: string, thuocTinh: string): string {
  const dau = html.lastIndexOf("<div", html.indexOf(`${thuocTinh}=`))
  let sau = 0
  for (const m of html.slice(dau).matchAll(/<div\b|<\/div>/g)) {
    sau += m[0] === "</div>" ? -1 : 1
    if (sau === 0) return html.slice(dau, dau + m.index + 6)
  }
  return ""
}
/** Cảnh báo «sổ ngừng cập nhật» phải tự mang giờ nạp cuối; chú thích cuối bảng cũng in giờ ấy nên không được tính. */
const canhBaoCoGio = (html: string, gio: string) => { const h = theDiv(html, "data-so-cu"); return h.includes("Sổ lượt chạy ngừng cập nhật") && new RegExp(`Lần nạp cuối [^<]*${gio}`).test(h) }
/** Hộp lỗi phải có NÚT «Thử lại»; câu mô tả cũng mở đầu bằng hai chữ ấy. */
const loiCoNut = (html: string) => [...theDiv(html, "data-luot-chay-loi").matchAll(/<button\b[\s\S]*?<\/button>/g)].some((m) => m[0].replace(/<[^>]+>/g, "").trim() === "Thử lại")

test("LCO-AC-7 trống, lỗi, chậm, sổ cũ đều có trạng thái riêng, các vùng khác của trang vẫn hiện; sổ lành lại thì ra số", async () => {
  const nowMs = Date.now()
  const m = muc("s03-nap-15phut")

  const trong = await dungTrang(nowMs)
  assert.match(trong.het, /data-luot-chay-trong/, "sổ trống ra trạng thái trống")
  assert.ok(trong.het.includes("Tải lại"))
  assert.deepEqual(vungMat(trong.het), [], "sổ trống: các vùng khác vẫn hiện")
  for (const id of VUNG_KHAC) assert.deepEqual(vungMat(trong.het.replaceAll(`id="${id}"`, "")), [id], `đối chứng: mất vùng ${id} thì phép kiểm phải nêu nó`)

  await nap(m, [{ batDau: nowMs - 3 * GIO }])
  const datNap = (phut: number) => admin.query("UPDATE job_step_runs SET loaded_at = to_timestamp($1 / 1000.0)", [nowMs - phut * PHUT])
  await datNap(46)
  const cu = await dungTrang(nowMs)
  const gioCu = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" }).format(nowMs - 46 * PHUT)
  assert.match(cu.het, /data-so-cu/, "46 phút không nạp phải có cảnh báo")
  assert.ok(canhBaoCoGio(cu.het, gioCu), "cảnh báo kèm giờ nạp cuối")
  const matGio = cu.het.replace(/Lần nạp cuối [^<]*?\. /, "")
  assert.ok(matGio !== cu.het && matGio.includes(gioCu) && !canhBaoCoGio(matGio, gioCu), "đối chứng: cảnh báo mất giờ thì phải đỏ dù chú thích còn giờ")
  assert.deepEqual(vungMat(cu.het), [], "sổ cũ: các vùng khác vẫn hiện")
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
  assert.ok(loiCoNut(loi.het), "hộp lỗi có nút «Thử lại»")
  const matNut = loi.het.replace(theDiv(loi.het, "data-luot-chay-loi"), (h) => h.replace(/<button\b[\s\S]*?<\/button>/, ""))
  assert.ok(matNut.includes("Thử lại") && !loiCoNut(matNut), "đối chứng: bỏ nút thì phải đỏ dù câu mô tả còn chữ")
  assert.deepEqual(vungMat(loi.het), [], "lỗi: các vùng khác vẫn hiện")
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
    assert.ok(cham.dau.includes("Đang tải lượt chạy"), "phần đầu trang có khung chờ")
    assert.deepEqual(vungMat(cham.dau), [], "chậm: các vùng khác hiện ngay, không chờ sổ")
    assert.doesNotMatch(cham.dau, /data-luot-chay-loi/)
    assert.match(cham.het, /data-luot-chay-loi/, "quá hạn thì vùng ra hộp lỗi")
    assert.ok(cham.giay >= 4.5 && cham.giay < 9, `hạn 5 giây, đo ${cham.giay}`)
  } finally {
    await khoa.query("ROLLBACK")
    await khoa.end()
  }
})

test("LCO-AC-7 kết nối đứt giữa câu đọc: vùng ra lỗi, không sự kiện lỗi nào bị bỏ rơi, không sót bộ nghe trên kết nối trả về pool", async () => {
  const nowMs = Date.now()
  await nap(muc("s03-nap-15phut"), [{ batDau: nowMs - 3 * GIO }])
  const kiem = async (d: Doc) => {
    let loi = 0
    let boRoi = 0
    const db = muonQua((c) => {
      const that = c.emit.bind(c)
      c.emit = ((ev: string, ...a: unknown[]) => {
        if (ev === "error") {
          loi += 1
          // Node ném lỗi ngoài mọi try/catch khi không ai nghe «error»: đếm rồi nuốt, để ca báo bằng câu của mình.
          if (c.listenerCount("error") === 0) { boRoi += 1; return false }
        }
        return that(ev as never, ...(a as never[]))
      }) as typeof c.emit
    })
    const khoa = new pg.Client({ connectionString: urlCua(S) })
    await khoa.connect()
    try {
      await khoa.query("BEGIN; LOCK TABLE job_step_runs IN ACCESS EXCLUSIVE MODE")
      const doi = d.docSoLuotChayAnToan(db, nowMs)
      const pid = async () => (await khoa.query("SELECT pid FROM pg_locks WHERE NOT granted AND relation = 'job_step_runs'::regclass")).rows[0]?.pid as number | undefined
      let p = await pid()
      for (let i = 0; i < 100 && !p; i += 1) { await new Promise((x) => setTimeout(x, 20)); p = await pid() }
      assert.ok(p, "câu đọc phải đang chờ khoá")
      await khoa.query("SELECT pg_terminate_backend($1)", [p])
      assert.deepEqual(await doi, { ok: false })
      await new Promise((x) => setTimeout(x, 50))
    } finally {
      await khoa.query("ROLLBACK")
      await khoa.end()
    }
    assert.ok(loi > 0, "đứt kết nối phải phát sự kiện lỗi, không thì ca này không đo gì")
    assert.equal(boRoi, 0, "LCO-AC-7 sự kiện lỗi của kết nối không ai nghe")
  }
  await kiem(doc)
  // DB tắt hẳn: Node ném AggregateError có câu rỗng; nhật ký máy chủ vẫn phải nêu mã lỗi.
  const dong = new pg.Pool({ connectionString: "postgres://x:x@localhost:1/x" })
  const ghi: string[] = []
  const goc = process.stderr.write
  process.stderr.write = ((c: string) => { ghi.push(String(c)); return true }) as never
  try { assert.deepEqual(await doc.docSoLuotChayAnToan(dong, nowMs), { ok: false }) } finally { process.stderr.write = goc; await dong.end() }
  assert.match(ghi.join("\n"), /ECONNREFUSED/, "nhật ký nêu mã lỗi khi DB tắt")
  const soNghe = async () => { const c = await pool.connect(); const n = c.listenerCount("error"); c.release(); return n }
  const truoc = await soNghe()
  for (let i = 0; i < 3; i += 1) await docSo(nowMs)
  assert.equal(await soNghe(), truoc, "đọc xong phải gỡ bộ nghe")
})

test("LCO-AC-7 lỗi của lượt đọc không mang câu lỗi hay mã của cơ sở dữ liệu: `next dev` đẩy cả lỗi trung gian xuống trình duyệt", async () => {
  const goc = process.stderr.write
  const ghi: string[] = []
  const batLoi = async (db: Pick<pg.Pool, "connect">) => {
    process.stderr.write = ((c: string) => { ghi.push(String(c)); return true }) as never
    try { await doc.docSoLuotChay(db, Date.now()) } catch (e) { return JSON.stringify([String(e), e, Object.getOwnPropertyNames(e as object).map((k) => String((e as Record<string, unknown>)[k]))]) } finally { process.stderr.write = goc }
    throw new Error("câu đọc phải hỏng")
  }
  const DAU_VET = /job_runs|job_step_runs|does not exist|42703|ECONNREFUSED|started_at/
  await admin.query("DROP VIEW job_runs; CREATE VIEW job_runs AS SELECT 1 AS hong")
  try { assert.doesNotMatch(await batLoi(pool), DAU_VET) } finally { await admin.query(`DROP VIEW job_runs; ${VIEW}`) }
  const tat = new pg.Pool({ connectionString: "postgres://x:x@localhost:1/x" })
  try { assert.doesNotMatch(await batLoi(tat), DAU_VET) } finally { await tat.end() }
  assert.match(ghi.join(""), /started_at[\s\S]*ECONNREFUSED/, "câu lỗi thật vẫn vào nhật ký máy chủ")

  // Lỗi cuối sạch chưa đủ: promise của chính `pg` mà bị từ chối thì cũng xuống trình duyệt. Mọi câu phải gọi bằng callback.
  const cauPromise = async (d: Doc) => {
    let cau = 0
    let promise = 0
    const db = muonQua((c) => {
      const q = c.query.bind(c) as (...a: unknown[]) => unknown
      c.query = ((...a: unknown[]) => { cau += 1; if (typeof a.at(-1) !== "function") promise += 1; return q(...a) }) as never
      const tra = c.release.bind(c)
      c.release = (e) => { delete (c as unknown as Record<string, unknown>).query; tra(e) }
    })
    await d.docSoLuotChay(db, Date.now())
    assert.ok(cau >= 6, `phép đếm phải thấy đủ câu, có ${cau}`)
    return promise
  }
  assert.equal(await cauPromise(doc), 0)
  const pha = await docPha(["(e, r) => (e ? hong(giauLoi(e)) : duoc(r.rows))))", ").then((r) => duoc(r.rows), (e) => hong(giauLoi(e))))"], ["client.query<T>(cau, thamSo, ", "client.query<T>(cau, thamSo"])
  assert.ok((await cauPromise(pha)) > 0, "đối chứng: gọi bằng promise thì phép đếm phải thấy")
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
