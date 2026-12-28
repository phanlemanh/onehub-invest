// so-thu-theo-ngay-db.test.tsx — BT34 biểu đồ số thu theo ngày trên trang THẬT với DB thử (hồ sơ _acceptance/bieu-do-chuan-dau-ra-theo-ngay, E1, E6, E7, E8).
// Lược đồ tạm S là «máy chủ»: chỉ có bảng đã đồng bộ, không có sổ nguồn. Thêm view của mọi bảng còn lại thì cùng lược đồ ấy thành «máy thu».
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import type { ReactElement } from "react"
import pg from "pg"

import { localDbUrl } from "../../pipeline/scripts/capture-ops-facts.mjs"
import { schemaUrl } from "../../pipeline/scripts/ops-facts-fixture.mjs"
import { findSourceNames } from "../../pipeline/lib/mask-source-names.mjs"
import { docSourceNameEntries } from "../../pipeline/lib/source-name-entries.mjs"
import { congNgay, dongCu, nhieuNgay } from "./fixtures/so-thu-dong.mjs"
import { doiChieu, type Dong } from "./fixtures/so-thu-doi-chieu"
import { banPha } from "./fixtures/so-thu-ban-pha"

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
    for (const t of ["dq_check_results", "listings", "areas"]) await admin.query(`CREATE TABLE "${S}".${t} (LIKE public.${t} INCLUDING ALL)`)
    const SO_0 = { messages: 0, passed: 0, skipped: 0, accepted: 0, media: 0 }
    await admin.query(`CREATE TABLE "${S}".ops_heartbeat (id text PRIMARY KEY, payload jsonb NOT NULL, pushed_at timestamptz)`)
    await admin.query(`INSERT INTO "${S}".ops_heartbeat (id, payload, pushed_at) VALUES ('primary', $1, now())`, [JSON.stringify({ pushedAt: new Date().toISOString(), zaloAccounts: [], zaloGroups: [], jobs: [], zaloFlow: {}, rotation: { cursor: 0, total: 0, next: [] }, funnel: { lastEventAt: null, today: SO_0, last7: SO_0 } })])
    await admin.query("INSERT INTO source_registry (code, real_name, label_vi, status, family) VALUES ('K95', $1, 'K95', 'draft', 'flow') ON CONFLICT (code) DO UPDATE SET real_name = EXCLUDED.real_name", [TEN_GIA])
    bangCon = (await admin.query("SELECT c.relname AS t FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r','p','v','m') AND to_regclass($1 || '.' || quote_ident(c.relname)) IS NULL AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = c.oid AND d.deptype = 'e')", [`"${S}"`])).rows.map((r) => r.t)
    dong = nhieuNgay(HOM_NAY, 30, { sua: (code, _d, k) => (code === "S02" && k === 0 ? { du: CANH[1], thu: { items: CANH[0] } } : {}) })
    await ghi(dong)
  } catch (e) { loiDung = (e as Error).message }
})
after(async () => {
  rmSync(HOME_GIA, { recursive: true, force: true })
  await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`).catch(() => {})
  await admin.query("DELETE FROM source_registry WHERE code = 'K95'").catch(() => {})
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

/** Số lần một số xuất hiện ở ba cách in: liền, chấm ngăn nghìn, rút gọn. */
const dem = (chu: string, n: number) => [String(n), new Intl.NumberFormat("vi-VN").format(n), `${Math.round(n / 1000)}k`].reduce((a, f) => a + chu.split(f).length - 1, 0)
test("BT34-AC-6/s02 không số S02 nào ở trang Thu thập và API; trang Chất lượng có đúng hai số", async () => {
  sanSang()
  const { pool } = await import("../src/lib/db")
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
test("BT34-AC-6/trang-chat-luong trang Chất lượng gọi khối với đúng phạm vi S02", async () => {
  const { readFileSync } = await import("node:fs")
  const src = readFileSync(path.resolve(import.meta.dirname, "../src/app/ops/quality/page.tsx"), "utf8")
  assert.match(src, /docSoThuAnToan\(pool, nowMs, "s02"\)/)
  assert.match(src, /<SoThuS02Khoi nowMs=/)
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

  const ten = await docSourceNameEntries(admin)
  assert.ok(ten.length > 0, "sổ nguồn phải có tên để soát")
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
