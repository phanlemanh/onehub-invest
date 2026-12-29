// so-thu-theo-ngay-db.test.tsx — BT34 biểu đồ số thu theo ngày trên trang THẬT với DB thử (hồ sơ _acceptance/bieu-do-chuan-dau-ra-theo-ngay, E1, E6, E7, E8).
// Lược đồ tạm S là «máy chủ»: chỉ có bảng đã đồng bộ, không có sổ nguồn. Thêm view của mọi bảng còn lại thì cùng lược đồ ấy thành «máy thu».
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import type { ReactElement, ReactNode } from "react"
import pg from "pg"

import { localDbUrl } from "../../pipeline/scripts/capture-ops-facts.mjs"
import { schemaUrl } from "../../pipeline/scripts/ops-facts-fixture.mjs"
import { findSourceNames } from "../../pipeline/lib/mask-source-names.mjs"
import { docSourceNameEntries } from "../../pipeline/lib/source-name-entries.mjs"
import { congNgay, dongCu, dongNgay, nhieuNgay } from "./fixtures/so-thu-dong.mjs"
import { doiChieu, type Dong } from "./fixtures/so-thu-doi-chieu"
import { banPha } from "./fixtures/so-thu-ban-pha"
import { fmtCompact } from "../src/lib/format"

const HOME_GIA = mkdtempSync(path.join(tmpdir(), "bt34-home-"))
process.env.HOME = HOME_GIA
const S = `bt34_${process.pid}`
process.env.DATABASE_URL = schemaUrl(S) // pool của app đọc lúc nạp, đặt TRƯỚC mọi import động

type User = import("../src/lib/auth").User
type Lib = typeof import("../src/lib/so-thu-theo-ngay")
const NGUOI_OPS = { id: "bt34-ops", email: "bt34-ops@local.test", plan: "free", role: "ops" } as unknown as User
const HOM_NAY = "2026-12-26"
const NOW = Date.parse(`${HOM_NAY}T05:00:00Z`)
const CANH = [987654, 876543] // số thu và số đủ của S02
const TEN_GIA = "bt34-ten-nguon-that-gia"

const admin = new pg.Client({ connectionString: localDbUrl() })
let loiDung: string | null = null
let daTao = false // chỉ dọn cái ca này đã tạo
let dong: (Dong & { checked_at: string; status: string })[] = []
let bangCon: string[] = []
const ghi = async (ds: typeof dong) => { for (const d of ds) await admin.query(`INSERT INTO "${S}".dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1,$2,$3,$4,$5)`, [d.checked_at, d.check_name, d.entity, d.status, d.detail]) }
const xoa = () => admin.query(`DELETE FROM "${S}".dq_check_results`)

before(async () => {
  try {
    await admin.connect()
    const { rows: [d] } = await admin.query("SELECT current_database() AS db")
    if (d.db === "oneinvest" && !(process.env.GITHUB_ACTIONS === "true" && process.env.CI === "true")) throw new Error("DB oneinvest dùng chung — chạy qua rang/chay.sh")
    await admin.query(`CREATE SCHEMA "${S}"`)
    daTao = true
    for (const t of ["dq_check_results", "listings", "areas"]) await admin.query(`CREATE TABLE "${S}".${t} (LIKE public.${t} INCLUDING ALL)`)
    const SO_0 = { messages: 0, passed: 0, skipped: 0, accepted: 0, media: 0 }
    await admin.query(`CREATE TABLE "${S}".ops_heartbeat (id text PRIMARY KEY, payload jsonb NOT NULL, pushed_at timestamptz)`)
    await admin.query(`INSERT INTO "${S}".ops_heartbeat (id, payload, pushed_at) VALUES ('primary', $1, now())`, [JSON.stringify({ pushedAt: new Date().toISOString(), zaloAccounts: [], zaloGroups: [], jobs: [], zaloFlow: {}, rotation: { cursor: 0, total: 0, next: [] }, funnel: { lastEventAt: null, today: SO_0, last7: SO_0 } })])
    bangCon = (await admin.query("SELECT c.relname AS t FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r','p','v','m') AND to_regclass($1 || '.' || quote_ident(c.relname)) IS NULL AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = c.oid AND d.deptype = 'e')", [`"${S}"`])).rows.map((r) => r.t)
    dong = nhieuNgay(HOM_NAY, 30, { sua: (code, _d, k) => (code === "S02" && k === 0 ? { du: CANH[1], thu: { items: CANH[0] } } : {}) })
    await ghi(dong)
  } catch (e) { loiDung = (e as Error).message }
})
after(async () => {
  rmSync(HOME_GIA, { recursive: true, force: true })
  if (daTao) await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`).catch(() => {})
  await admin.end().catch(() => {})
  await (await import("../src/lib/db")).pool.end().catch(() => {})
})
const sanSang = () => assert.equal(loiDung, null, `dựng dữ liệu không được: ${loiDung}`)

/** Chạy `fn` khi lược đồ là máy thu: đủ bảng qua view. */
async function mayThu<T>(fn: () => Promise<T>): Promise<T> {
  for (const t of bangCon) await admin.query(`CREATE VIEW "${S}"."${t}" AS SELECT * FROM public."${t}"`)
  try { return await fn() } finally { for (const t of bangCon) await admin.query(`DROP VIEW IF EXISTS "${S}"."${t}"`) }
}
async function mayChu<T>(fn: () => Promise<T>): Promise<T> {
  const cu = process.env.VERCEL
  process.env.VERCEL = "1"
  try { return await fn() } finally { if (cu === undefined) delete process.env.VERCEL; else process.env.VERCEL = cu }
}
async function ve(el: ReactElement): Promise<string> {
  Object.assign(globalThis, { React: await import("react") })
  const { renderToStaticMarkup } = await import("react-dom/server")
  const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime")
  const router = { refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} }
  return renderToStaticMarkup(<AppRouterContext.Provider value={router as never}>{el}</AppRouterContext.Provider>)
}
/** Trang Thu thập thật: đọc qua pool, dựng thân trang. Trả HTML và dữ liệu trao cho thành phần. */
async function trang(noi: "may-thu" | "may-chu", l?: Lib) {
  const { CollectionsContent, docTrangThuThap } = await import("../src/components/ops/collections/collections-content")
  const { resetFactsCache } = await import("../src/lib/collections-queries")
  const { pool } = await import("../src/lib/db")
  return (noi === "may-thu" ? mayThu : mayChu)(async () => {
    resetFactsCache()
    const { luotChay, ...data } = await docTrangThuThap(NOW)
    void luotChay // vùng tự tải riêng, không dựng được bằng renderToStaticMarkup
    if (l) data.soThu = await l.docSoThuAnToan(pool, NOW, "khac-s02")
    assert.equal(Boolean(data.cloud), noi === "may-chu", "đúng nhánh của trang")
    return { data, html: await ve(await CollectionsContent({ nowMs: NOW, getUser: async () => NGUOI_OPS, doc: async () => data })) }
  })
}
const khacS02 = (c: string) => c !== "S02"
const SAU = ["S01", "S03", "S06", "S08", "S09", "S10"]

test("BT34-AC-1/trang-that sáu nguồn có hình ở trang Thu thập, mọi điểm bằng dòng đã lưu", async () => {
  sanSang()
  const { html } = await trang("may-thu")
  const r = doiChieu(html, dong, { chi: khacS02 })
  assert.deepEqual(r.lech, [])
  assert.deepEqual(r.nguon, SAU)
  assert.equal(r.diem, 6 * 60, "mỗi nguồn 30 điểm số thu và 30 điểm số đủ")
  console.log(`# ${r.diem} điểm, lệch ${r.lech.length}`)
})
test("BT34-AC-1/chieu-do vẽ cột theo ngày đo, hay gỡ một nguồn: đều đỏ và nêu ngày hay mã", async () => {
  sanSang()
  const theoNgayDo = doiChieu((await trang("may-thu", await banPha("? [[d.volume.day, d.volume] as const] : []))])", "? [[d.day, d.volume] as const] : []))])"))).html, dong, { chi: khacS02 })
  assert.match(theoNgayDo.lech[0] ?? "", /^S01 ngày 2026-\d\d-\d\d: số thu/)
  const goMot = doiChieu((await trang("may-thu", await banPha("ds.some((d) => d.day === ngayDo))", "ds.some((d) => d.day === ngayDo) && ds[0].code !== \"S08\")"))).html, dong, { chi: khacS02 })
  assert.deepEqual(goMot.lech, ["S08: không có hình trên trang"])
})

/** Ba cách in một số: liền, chấm ngăn nghìn, rút gọn bằng chính hàm của app. */
const cachIn = (n: number) => [String(n), new Intl.NumberFormat("vi-VN").format(n), fmtCompact(n)]
const dem = (chu: string, n: number) => cachIn(n).reduce((a, f) => a + chu.split(f).length - 1, 0)
test("BT34-AC-6/s02 không số S02 nào ở trang Thu thập và API; trang Chất lượng có đúng hai số", async () => {
  sanSang()
  const { pool } = await import("../src/lib/db")
  assert.deepEqual(cachIn(CANH[0]), ["987654", "987.654", "987,7k"], "ba cách in phải khác nhau")
  for (const n of CANH) for (const f of cachIn(n)) assert.equal(dem(`<text>${f}</text>`, n), 1, `bộ đếm phải thấy «${f}»`)
  for (const noi of ["may-thu", "may-chu"] as const) {
    const { html, data } = await trang(noi)
    for (const n of CANH) assert.equal(dem(html, n) + dem(JSON.stringify(data), n), 0, `${noi}: còn số ${n}`)
    assert.ok(html.includes("Số thu của S02 xem ở trang Chất lượng."), noi)
  }
  const { traThuThap } = await import("../src/lib/collections-api")
  const than = await (await mayChu(async () => traThuThap(new Request("http://localhost/api/v1/ops/collections"), NGUOI_OPS))).text()
  assert.ok(than.includes("nguonKho"), "thân API đúng là của trang Thu thập")
  for (const n of CANH) assert.equal(dem(than, n), 0, `API: còn số ${n}`)
  assert.ok(!than.includes("soThu"), "khối không vào API")

  const lib = await import("../src/lib/so-thu-theo-ngay")
  const { SoThuTheoNgay } = await import("../src/components/ops/collections/so-thu-theo-ngay")
  const s02 = await ve(<SoThuTheoNgay ketQua={await lib.docSoThuAnToan(pool, NOW, "s02")} />)
  const r = doiChieu(s02, dong, { chi: (c) => c === "S02" })
  assert.deepEqual([r.lech, r.nguon], [[], ["S02"]])
  for (const n of CANH) assert.ok(s02.includes(`<data value="${n}">`), `trang Chất lượng phải có ${n}`)

  const pha = await banPha(`cauSql("entity <> ALL($1::text[])")`, `cauSql("$1::text[] IS NOT NULL")`)
  assert.ok(dem((await trang("may-thu", pha)).html, CANH[0]) > 0, "bản sao bỏ điều kiện loại S02 phải lộ số để ca trên đỏ")
})
type NutKhoi = ReactElement<{ children?: ReactNode; nowMs?: number }>
/** Tìm trong cây trang phần tử của một thành phần theo tên. */
function timKhoi(n: unknown, ten: string): NutKhoi | null {
  if (Array.isArray(n)) return n.map((x) => timKhoi(x, ten)).find(Boolean) ?? null
  if (!n || typeof n !== "object" || !("props" in n)) return null
  const e = n as NutKhoi
  return typeof e.type === "function" && e.type.name === ten ? e : timKhoi(e.props.children, ten)
}
/** Trang Chất lượng thật: dựng trang, lấy đúng khối S02 mà trang đặt, chạy khối ấy ở giờ thử. */
const khoiChatLuong = () => mayThu(async () => {
  const { default: Trang } = await import("../src/app/ops/quality/page")
  Object.assign(globalThis, { React: await import("react") })
  const khoi = timKhoi(await Trang({ searchParams: Promise.resolve({}) }), "SoThuS02Khoi")
  assert.ok(khoi, "trang Chất lượng không đặt khối số thu của S02")
  assert.ok(Math.abs(khoi.props.nowMs! - Date.now()) < 60e3, "trang trao giờ của lần mở")
  return ve(await (khoi.type as unknown as (p: { nowMs: number }) => Promise<ReactElement>)({ nowMs: NOW }))
})
test("BT34-AC-6/trang-chat-luong trang Chất lượng thật có hình S02, chỉ S02, đúng số", async () => {
  sanSang()
  const r = doiChieu(await khoiChatLuong(), dong, { chi: (c) => c === "S02" })
  assert.deepEqual([r.lech, r.nguon, r.diem], [[], ["S02"], 60])
})
test("BT34-AC-7/s02-tam-dung S02 có dòng tới năm ngày trước, sáu nguồn kia vẫn đo: trang Chất lượng bỏ hình, không báo bước đo đứng", async () => {
  sanSang()
  await xoa()
  await ghi(dong.filter((d) => !(d.entity === "S02" && d.checked_at.slice(0, 10) > congNgay(HOM_NAY, -5))))
  try {
    const html = await khoiChatLuong()
    assert.ok(html.includes("Nguồn đang tạm dừng"), "phải nói nguồn đang tạm dừng")
    assert.ok(!html.includes("data-so-thu-nguon") && !html.includes("data-so-thu-dung-do"), "còn hình hay còn câu «Chưa đo từ ngày»")
  } finally { await xoa(); await ghi(dong) }
})
test("BT34-AC-5/di-tron dòng do chính lệnh dựng số cũ ghi, app đọc lại ra đúng số từng ngày", async () => {
  sanSang()
  const goc = mkdtempSync(path.join(tmpdir(), "bt34-kho-"))
  const nay = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)
  const ban = (k: number, gio: number, moTa: string) => {
    const t = new Date(Date.parse(`${congNgay(nay, -k)}T${gio}:00:00+07:00`)).toISOString()
    const dir = path.join(goc, "collector/snapshots/hanoi", `hanoi__bt34-kho__${t.replace(/[:.]/g, "").slice(0, -1)}`)
    mkdirSync(dir, { recursive: true })
    writeFileSync(path.join(dir, "manifest.json"), moTa.replace("GIO", t))
  }
  const dap = new Map<string, number | null>()
  for (let k = 40; k >= 2; k--) { // ngày k = 7 không đọc được, k = 5 có hai lượt
    ban(k, 10, k === 7 ? "{hỏng" : JSON.stringify({ startedAt: "GIO", counts: { items: 100 + k } }))
    if (k === 5) ban(k, 16, JSON.stringify({ startedAt: "GIO", counts: { items: 9 } }))
    dap.set(congNgay(nay, -k), k === 7 ? null : 100 + k + (k === 5 ? 9 : 0))
  }
  const { pool } = await import("../src/lib/db")
  const lib = await import("../src/lib/so-thu-theo-ngay")
  try {
    await admin.query(`CREATE TABLE "${S}".source_registry (LIKE public.source_registry INCLUDING ALL)`)
    await admin.query(`INSERT INTO "${S}".source_registry (code, label_vi, status, source_ids, family) VALUES ('S03', 'S03', 'active', '{bt34-kho}', 'flow')`)
    await xoa()
    await ghi(dongNgay(nay, { S03: {} }))
    const r = spawnSync(process.execPath, [path.resolve(import.meta.dirname, "../../scripts/so-thu-cu.mjs"), "--goc", goc], { encoding: "utf8", timeout: 60e3, env: { ...process.env, DATABASE_URL: schemaUrl(S) } })
    assert.equal(r.status, 0, r.stderr)
    const doc = async (l: Lib) => { const s = (await l.docSoThu(pool, Date.now(), "khac-s02")).nguon[0]; return new Map(s.ngay.filter((d) => dap.has(d.day)).map((d) => [d.day, d.thu.items])) }
    assert.deepEqual(await doc(lib), dap)
    const pha = await doc(await banPha("docJson(r.detail)?.days", "docJson(r.detail)?.ngay"))
    assert.ok([...pha.values()].every((v) => v === null), "bản sao đọc sai tên trường phải mất số cũ để ca trên đỏ")
  } finally {
    rmSync(goc, { recursive: true, force: true })
    await admin.query(`DROP TABLE IF EXISTS "${S}".source_registry`)
    await xoa()
    await ghi(dong)
  }
})

test("BT34-AC-7/trang-con-dung câu đọc hỏng: khối báo lỗi, hàng thẻ và «Luồng 7 ngày» vẫn dựng", async () => {
  sanSang()
  await admin.query(`ALTER TABLE "${S}".dq_check_results RENAME COLUMN detail TO detail_cat`)
  const goc = console.error
  console.error = () => {}
  let html: string
  try { ({ html } = await trang("may-thu")) } finally { console.error = goc; await admin.query(`ALTER TABLE "${S}".dq_check_results RENAME COLUMN detail_cat TO detail`) }
  assert.match(html, /data-so-thu-loi/)
  for (const x of ["Thử lại", "Luồng 7 ngày", "Bản ghi 24h"]) assert.ok(html.includes(x), `trang mất «${x}»`)
  assert.ok(!html.includes("does not exist"), "câu lỗi của DB không xuống trình duyệt")
})

test("BT34-AC-8/may-chu cùng tập điểm với máy thu; nguồn tạm dừng cũng biến mất; không tên nguồn thật", async () => {
  sanSang()
  const thu = (await trang("may-thu")).data.soThu, chu = await trang("may-chu")
  assert.ok(chu.data.soThu?.ok)
  assert.deepEqual(chu.data.soThu, thu, "hai nơi cùng dữ liệu")
  assert.deepEqual(doiChieu(chu.html, dong, { chi: khacS02 }).lech, [])

  // Tên giả nằm trong danh sách soát, không ghi vào sổ nguồn chung: tệp test khác chạy song song trên cùng DB.
  const ten = [...(await docSourceNameEntries(admin)), { code: "K95", realName: TEN_GIA, wholeOnly: false }]
  const khoi = chu.html.slice(chu.html.indexOf("data-so-thu="), chu.html.indexOf('data-nguon-kho=""'))
  assert.ok(khoi.length > 10_000, "cắt đúng khối")
  assert.equal(findSourceNames(khoi, ten).length, 0, "khối còn tên nguồn thật")
  for (const d of dong) assert.equal(findSourceNames(d.detail!, ten).length, 0, `${d.entity}: dòng còn tên nguồn thật`)
  assert.ok(findSourceNames(khoi.replace("số căn thu mỗi ngày", TEN_GIA), ten).length > 0, "cấy một tên giả thì bộ soát phải thấy")

  await xoa()
  await ghi(dong.filter((d) => !(d.entity === "S08" && d.checked_at.startsWith(HOM_NAY))))
  try { assert.deepEqual(doiChieu((await trang("may-chu")).html, dong.filter((d) => d.entity !== "S08"), { chi: khacS02 }).nguon, SAU.filter((c) => c !== "S08")) } finally { await xoa(); await ghi(dong) }
})
test("BT34-AC-8/bang-chung bảng «Kiểm chất lượng» không có thêm dòng của số thu cũ", async () => {
  sanSang()
  const { dqLatestSql, DQ_SHARED_TABLE_FILTER_SQL } = await import("../src/lib/dq-checks")
  const { pool } = await import("../src/lib/db")
  const cau = dqLatestSql(), khongLoc = cau.replace(" AND check_name <> 'scorecard:so-thu-cu'", "")
  assert.ok(DQ_SHARED_TABLE_FILTER_SQL.includes("scorecard:so-thu-cu") && khongLoc !== cau)
  const dem = async (q: string) => (await pool.query(q.replace("now() - interval '7 days'", "'2026-01-01'"))).rows.length
  const truoc = await dem(cau)
  assert.ok(truoc > 0)
  await ghi([dongCu("S03", [{ day: congNgay(HOM_NAY, -40), runs: 1, items: 5, snapshots: 1, unreadable: 0 }], "2026-12-26T04:30:00Z")])
  assert.equal(await dem(cau), truoc)
  assert.equal(await dem(khongLoc), truoc + 1, "bỏ điều kiện lọc thì bảng phải thêm một dòng")
})
