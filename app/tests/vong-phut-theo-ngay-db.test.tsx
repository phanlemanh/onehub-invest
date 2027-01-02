// vong-phut-theo-ngay-db.test.tsx — BT37 biểu đồ vòng phút trên trang THẬT, dòng do chính lệnh đo ghi (hồ sơ _acceptance/bieu-do-vong-phut, E2, E3, E5, E6, E8, E11).
// Mỗi lượt một DB riêng dựng từ migration, xoá khi xong; không có nơi dựng thì bỏ qua, DB không phải DB thử thì từ chối. Không bao giờ chạm DB dùng chung.
import { after, before, beforeEach, test } from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import type { ReactElement } from "react"
import pg from "pg"

import { chu, dongLai, dung } from "./fixtures/jsdom-hinh"
import { banPha, type Ban } from "./fixtures/vong-phut-ban-pha"
import { doiChieu } from "./fixtures/vong-phut-doi-chieu"
import { congNgay, dongVp, nhieuNgay } from "./fixtures/vong-phut-dong.mjs"
import { flowSql } from "./ops-dong-chay-fixture"
import { hangToaKhiCoBang } from "../../pipeline/lib/than-600.mjs"
import { dungDbRieng, noiDung } from "../../scripts/lib/thuoc-dang-den-db-rieng.mjs"
import { LENH, REPO, caiNen, caiTin, doiCongTacThat, goi, nhatKy, vn } from "../../scripts/vong-phut/tin-gia.mjs"

type User = import("../src/lib/auth").User
type Dong = ReturnType<typeof dongVp>
type Luu = { entity: string; detail: string }
const NGUOI_OPS = { id: "bt37-ops", email: "bt37-ops@local.test", plan: "free", role: "ops" } as unknown as User
const HOM_NAY = "2026-12-30", CUOI = "2026-12-29"
const GIO_MO = vn(`${HOM_NAY}T06:00`).getTime()
const MOC = "Số mốc S03 theo ngày"

// Job app của GitHub trỏ thẳng DB của service: dùng được, vì ca thử chỉ tạo rồi xoá một DB riêng trên server ấy.
const NOI: { url?: string; boQua?: string; tuChoi?: string } = process.env.GITHUB_ACTIONS === "true" && process.env.CI === "true" && process.env.DATABASE_URL ? { url: process.env.DATABASE_URL } : noiDung()
if (NOI.tuChoi) throw new Error(`vong-phut-theo-ngay-db: ${NOI.tuChoi}`)
const ca = (ten: string, fn: () => Promise<void>) => test(ten, { skip: NOI.boQua ?? false }, fn)
const TAM = mkdtempSync(path.join(tmpdir(), "bt37-app-"))
let rieng: { url: string; xoa: () => Promise<void> } | null = null
let c: pg.Client
let that: Ban
let loiDung: string | null = null
before(async () => {
  if (NOI.boQua) return
  try {
    rieng = (await dungDbRieng(NOI)) as { url: string; xoa: () => Promise<void> }
    process.env.DATABASE_URL = rieng.url // pool của app đọc lúc nạp: đặt TRƯỚC mọi import động của app
    c = new pg.Client({ connectionString: rieng.url })
    await c.connect()
    await c.query("INSERT INTO source_registry (code, real_name, label_vi) VALUES ('S99', 'Zorvanegia', 'Thử') ON CONFLICT (code) DO NOTHING")
    await c.query("SELECT set_config('oneinvest.flow_now', $1, false)", [new Date(GIO_MO).toISOString()])
    await c.query(await hangToaKhiCoBang(c, flowSql()))
    await c.query("UPDATE data_flow_snapshot SET computed_at = $1", [new Date(GIO_MO - 60e3)])
    that = { lib: await import("../src/lib/vong-phut-theo-ngay"), Khoi: (await import("../src/components/ops/data-flow/vong-phut")).VongPhutKhoi }
  } catch (e) { loiDung = (e as Error).stack ?? String(e) }
})
after(async () => {
  await dongLai()
  rmSync(TAM, { recursive: true, force: true })
  if (!rieng) return
  await c?.end().catch(() => {})
  if (that) await (await import("../src/lib/db")).pool.end().catch(() => {})
  await rieng.xoa()
})
beforeEach(async () => {
  if (NOI.boQua) return
  assert.equal(loiDung, null, `dựng DB không được: ${loiDung}`)
  await c.query("TRUNCATE sale_offer_records, field_assertions, stg_zalo_posts, dq_check_results, ops_audit, airbnb_snapshots CASCADE")
  await caiNen(c)
})

const ghi = async (ds: Dong[]) => { for (const d of ds) await c.query("INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1,$2,$3,$4,$5)", [d.checked_at, d.check_name, d.entity, d.status, d.detail]) }
const docDong = async () => (await c.query("SELECT entity, detail FROM dq_check_results WHERE check_name = 's03-vong-phut' ORDER BY checked_at, id")).rows as Luu[]
let lan = 0
/** Chạy lệnh đo thật với đồng hồ giả. */
function lenh(now: string, ...args: string[]) {
  const logs = path.join(TAM, `logs-${++lan}`), log = `${logs}.log`
  writeFileSync(log, nhatKy("2026-11-20", "2027-01-05"))
  const r = goi(REPO, rieng!.url, LENH, args, { now, log, env: { VP_LOGS: logs } })
  assert.equal(r.ma, 0, r.err)
  return r
}
async function ve(el: ReactElement): Promise<string> {
  Object.assign(globalThis, { React: await import("react") })
  const { renderToStaticMarkup } = await import("react-dom/server")
  const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime")
  const router = { refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} }
  return renderToStaticMarkup(<AppRouterContext.Provider value={router as never}>{el}</AppRouterContext.Provider>)
}
/** Trang «Dòng chảy dữ liệu» thật, đọc qua pool của app. Trả thân trang đã dựng. */
async function trang(nowMs = GIO_MO): Promise<HTMLElement> {
  const { DataFlowContent } = await import("../src/components/ops/data-flow/data-flow-content")
  const than = document.createElement("div")
  than.innerHTML = await ve((await DataFlowContent({ window: "7d", nowMs, getUser: async () => NGUOI_OPS })) as ReactElement)
  return than
}
const khoi = (el: Element) => el.querySelector("[data-vong-phut]")!
/** Khối dựng trong jsdom có kích thước thật, từ số đọc trong DB. */
const hinh = async (b: Ban = that, nowMs = GIO_MO) => dung(<b.Khoi ketQua={await b.lib.docVongPhutAnToan(c as never, nowMs)} />)
const hang = (el: Element, day: string) => [...el.querySelectorAll(`tbody tr[data-ngay="${day}"] td`)].map(chu)
const KIP_6 = (d: string) => ({ dang: `${d}T09:10`, du: `${d}T09:12` })

ca("BT37-AC-2/trang trang thật: khối đứng ngay trên «Số mốc S03 theo ngày», bảng số bằng dòng trong DB", async () => {
  await ghi(nhieuNgay(CUOI, 30, (_d: string, k: number) => ({ chu: { p50: 11 + k / 10, p90: 60 + k } })))
  const el = await trang()
  const r = doiChieu(el, await docDong())
  assert.deepEqual([r.lech, r.ngayCoDiem, r.diem], [[], 30, 180])
  assert.ok(chu(khoi(el).nextElementSibling).includes(MOC), "khối kế tiếp phải là số mốc")
})
/** Mọi đường khoá của một dòng, không kể giá trị. */
const khoa = (v: unknown, dau = ""): string[] => (v && typeof v === "object" ? (Array.isArray(v) ? v.slice(0, 1).flatMap((x) => khoa(x, `${dau}[]`)) : Object.entries(v).flatMap(([k, x]) => khoa(x, `${dau}.${k}`))) : [dau])
ca("BT37-AC-3/khuon dòng của dữ liệu thử cùng khoá với dòng lệnh đo in ra", async () => {
  await caiTin(c, { id: "k1", ...KIP_6("2026-12-20") })
  await doiCongTacThat(c, rieng!.url, "nap", "2026-12-20T09:00")
  const dong = lenh(`${HOM_NAY}T06:00`, "--dung-lai", "12", "--thu").out.trim().split("\n").map((l: string) => JSON.parse(l)).find((d: { ngay: string }) => d.ngay === "2026-12-20")
  const thu = JSON.parse(dongVp("2026-12-20", { doi: [{ ten: "s03:lan-nhanh", tu: "tat", toi: "nap", luc: "2026-12-20T02:00:00.000Z" }] }).detail)
  assert.deepEqual(khoa(thu).sort(), khoa(dong).sort())
})
ca("BT37-AC-5/app app đọc dòng lệnh dựng lại vừa ghi: đúng số từng ngày và có nhãn dựng lại", async () => {
  for (let d = "2026-11-25"; d <= CUOI; d = congNgay(d, 1)) await caiTin(c, { id: `t_${d}`, ...KIP_6(d) })
  lenh(`${HOM_NAY}T06:00`, "--dung-lai", "28")
  const el = await trang(), r = doiChieu(el, await docDong())
  assert.deepEqual([r.lech, r.ngayCoDiem], [[], 28])
  assert.match(hang(el, "2026-12-10").join(" "), /Số dựng lại từ dữ liệu cũ/)
  assert.equal(hang(el, "2026-12-10")[1], "6")
  assert.match(hang(el, "2026-12-01").join(" "), /Chưa đo ngày này/)
})
ca("BT37-AC-6/app đổi công tắc bằng hàm thật, lệnh đo đọc, trang vẽ vạch đúng ngày kèm tên và chiều đổi", async () => {
  for (let d = "2026-12-10"; d <= CUOI; d = congNgay(d, 1)) await caiTin(c, { id: `t_${d}`, ...KIP_6(d) })
  for (const [toi, luc] of [["nap", "2026-12-15T09:00"], ["nap", "2026-12-17T09:00"], ["tat", "2026-12-20T09:00"], ["nap", "2026-12-22T09:00"], ["tat", "2026-12-22T15:00"], ["nap", "2026-12-25T23:30"]]) await doiCongTacThat(c, rieng!.url, toi, luc)
  lenh(`${HOM_NAY}T06:00`, "--dung-lai", "20")
  const vach = (el: Element) => [...el.querySelectorAll("[data-hinh=p50] [data-cong-tac]")].map((g) => `${g.getAttribute("data-ngay")} ${g.getAttribute("data-cong-tac")}`)
  assert.deepEqual(vach(await hinh()), ["2026-12-15 đường nhanh: tắt → nạp nhanh", "2026-12-20 đường nhanh: nạp nhanh → tắt", "2026-12-22 đổi công tắc 2 lần", "2026-12-25 đường nhanh: tắt → nạp nhanh"])
  assert.deepEqual(vach(await hinh(await banPha("lib", '"s03:lan-nhanh": "đường nhanh"', '"s03:duong-nhanh": "đường nhanh"'))), [], "bản sao đổi tên khoá phải mất vạch")
})

// ---------- AC-8 ----------

async function voiConsoleTat<T>(fn: () => Promise<T>): Promise<T> {
  const goc = console.error
  console.error = () => {}
  try { return await fn() } finally { console.error = goc }
}
ca("BT37-AC-8/may-thu chưa có dòng, dòng cũ, đọc lỗi, một dòng hỏng: khối nói đúng, phần còn lại của trang vẫn dựng", async () => {
  const conTrang = (el: Element) => { for (const x of [MOC, "Tin mới nhất"]) assert.ok(chu(el).includes(x), `trang mất «${x}»`) }
  let el = await trang()
  assert.match(chu(khoi(el)), /Chưa có ngày nào được đo/); conTrang(el)
  const cu = nhieuNgay("2026-12-26", 10)
  await ghi(cu)
  el = await trang()
  assert.match(chu(khoi(el)), /Chưa đo từ ngày 27\/12/); conTrang(el)
  await c.query("DELETE FROM dq_check_results")
  const hong = nhieuNgay(CUOI, 10)
  hong[3] = { ...hong[3], detail: "{hỏng" }
  await ghi(hong)
  el = await trang()
  assert.match(hang(el, hong[3].entity).join(" "), /Không đọc được số của ngày này/)
  assert.deepEqual(doiChieu(el, hong.filter((d) => d !== hong[3])).lech, []); conTrang(el)
  await c.query("ALTER TABLE dq_check_results RENAME COLUMN detail TO detail_cat")
  try {
    await voiConsoleTat(async () => {
      el = await trang()
      assert.match(chu(khoi(el)), /Không đọc được số vòng phút.*Thử lại/); conTrang(el)
      assert.ok(!el.innerHTML.includes("does not exist"), "câu lỗi của DB không xuống trình duyệt")
      const pha = await banPha("lib", "return { ok: false }", "throw e")
      await assert.rejects(pha.lib.docVongPhutAnToan(c as never, GIO_MO), /does not exist/, "bản sao để lỗi lọt ra phải làm hỏng cả trang")
    })
  } finally { await c.query("ALTER TABLE dq_check_results RENAME COLUMN detail_cat TO detail") }
})
ca("BT37-AC-8/may-chu DB chỉ có bảng đã đồng bộ, còn sót dòng cũ của cùng ngày: dòng mới nhất thắng, trang vẫn dựng", async () => {
  const moi = nhieuNgay(CUOI, 10), sot = { ...dongVp(moi[4].entity, { chu: { p50: 777, p90: 888 } }), checked_at: "2026-12-01T00:00:00Z" }
  const { rows } = await c.query("SELECT time_window, facts FROM data_flow_snapshot")
  const khoiTin = { measured_at: new Date(GIO_MO - 60e3).toISOString(), windows: Object.fromEntries(rows.map((r) => [r.time_window, r.facts])) }
  await c.query("ALTER SCHEMA public RENAME TO thu; CREATE SCHEMA public")
  const cu = process.env.VERCEL
  process.env.VERCEL = "1"
  try {
    for (const t of ["dq_check_results", "sale_offers", "property_offers", "areas", "listings", "ops_heartbeat", "ops_audit"]) await c.query(`CREATE TABLE public.${t} (LIKE thu.${t} INCLUDING DEFAULTS)`)
    await c.query("INSERT INTO ops_heartbeat (id, payload, pushed_at) VALUES ('primary', $1, now())", [JSON.stringify({ pushedAt: new Date(GIO_MO - 60e3).toISOString(), blocks: { dataFlow: khoiTin } })])
    await ghi([...moi, sot])
    const el = await trang()
    assert.deepEqual(doiChieu(el, moi).lech, [])
    assert.ok(!chu(khoi(el)).includes("777"))
    assert.ok(chu(el).includes(MOC))
    const nguoc = await hinh(await banPha("lib", "ORDER BY entity DESC, checked_at DESC, id DESC", "ORDER BY entity DESC, checked_at, id"))
    assert.match(doiChieu(nguoc, moi).lech.join("\n"), /777/, "bản sao lấy dòng cũ nhất phải đỏ")
  } finally {
    if (cu === undefined) delete process.env.VERCEL; else process.env.VERCEL = cu
    await c.query("DROP SCHEMA public CASCADE; ALTER SCHEMA thu RENAME TO public")
  }
})
ca("BT37-AC-8/khong-lo mã tin, chữ bài, tên nhóm, người đăng, tên nguồn không vào dòng lưu hay khối", async () => {
  const CAM = ["ma_tin_rieng_77", "chữ bài riêng Zorvanegia", "nhóm riêng 88", "người riêng 99", "Zorvanegia"]
  for (const d of ["2026-12-20", "2026-12-21"]) await caiTin(c, { id: `${CAM[0]}_${d}`, ...KIP_6(d), chu: CAM[1], nhom: CAM[2], nguoi: CAM[3] })
  lenh(`${HOM_NAY}T06:00`, "--dung-lai", "12")
  const luu = (await docDong()).map((d) => d.detail).join("\n"), html = khoi(await trang()).outerHTML
  assert.ok(luu.length > 1000 && html.length > 10_000)
  const dem = (s: string) => CAM.reduce((t, x) => t + s.split(x).length - 1, 0)
  assert.deepEqual([dem(luu), dem(html)], [0, 0])
  assert.equal(dem(`${html}${CAM[2]}`), 1, "bộ đếm phải thấy chữ cấy")
})
ca("BT37-AC-8/bang-chung bảng «Kiểm chất lượng» trước và sau bằng nhau", async () => {
  const { dqLatestSql, loadDqChecks } = await import("../src/lib/dq-checks")
  await c.query("INSERT INTO dq_check_results (check_name, entity, status, detail) VALUES ('kiem-khac', 'x', 'pass', 'y')")
  const truoc = (await loadDqChecks(c as never)).rows
  assert.equal(truoc.length, 1)
  await ghi(nhieuNgay(CUOI, 5).map((d: Dong) => ({ ...d, checked_at: new Date().toISOString() })))
  assert.deepEqual((await loadDqChecks(c as never)).rows, truoc)
  const khongLoc = dqLatestSql().replace(" AND check_name <> 's03-vong-phut'", "")
  assert.notEqual(khongLoc, dqLatestSql())
  assert.equal((await c.query(khongLoc)).rows.length, 6, "bản sao bỏ điều kiện loại phải thêm năm dòng")
})

// ---------- AC-11 ----------

ca("BT37-AC-11/lenh ngày 13/12 và ngày có thêm tin muộn, dòng do lệnh đo thật ghi: cả hai đọc ra chưa đạt", async () => {
  const D = "2026-12-13", E = "2026-12-20"
  const nhieu = async (n: number, dau: string, t: { dang: string; du: string }) => { for (let i = 0; i < n; i++) await caiTin(c, { id: `${dau}_${i}`, ...t }) }
  await nhieu(50, "a", { dang: `${D}T09:11`, du: `${D}T09:40` }) // lượt 09:45 xong 09:46 = 35 phút
  await nhieu(11, "b", { dang: `${D}T09:13`, du: `${D}T09:50` }) // lượt 10:00 xong 10:01 = 48 phút
  await nhieu(46, "c", { dang: `${D}T10:00`, du: "2026-12-16T09:00" })
  await nhieu(100, "d", KIP_6(E))
  lenh("2026-12-22T06:00", "--dung-lai", "12")
  let el = await trang(vn("2026-12-22T06:10").getTime())
  assert.deepEqual(hang(el, D).slice(1, 8), ["35", "chưa đo", "48", "61", "46", "chưa đạt đích 10 phút, tính trên mọi tin", "chưa đạt đích 30 phút, tính trên mọi tin"])
  const oMuon = el.querySelector(`[data-dai-muon] li[data-ngay="${D}"]`)
  assert.deepEqual([chu(oMuon), oMuon?.hasAttribute("data-nhieu")], ["13/124643%", true])
  assert.deepEqual(hang(el, E).slice(1, 8), ["6", "chưa đo", "6", "100", "0", "chữ kịp 10 phút, chưa tính ảnh", "chữ kịp 30 phút, chưa tính ảnh"])
  await nhieu(20, "e", { dang: `${E}T10:00`, du: "2026-12-22T09:00" })
  lenh("2026-12-23T06:00")
  el = await trang(vn("2026-12-23T06:10").getTime())
  assert.deepEqual(hang(el, E).slice(1, 8), ["6", "chưa đo", "6", "100", "20", "chữ kịp 10 phút, chưa tính ảnh", "chưa đạt đích 30 phút, tính trên mọi tin"])
})
