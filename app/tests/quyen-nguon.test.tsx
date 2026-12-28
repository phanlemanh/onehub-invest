// quyen-nguon.test.tsx — BT11 (hồ sơ _acceptance/quyen-dung-cua-nguon-mot-cho, AC-7): bảng «Quyền dùng của nguồn» ở /ops/sources, hai
// cảnh máy thu và máy chủ, trên một lược đồ tạm có danh mục nguồn mang TÊN GIẢ. Tên ca mở đầu BT11-AC-7.
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import pg from "pg"

import { localDbUrl } from "../../pipeline/scripts/capture-ops-facts.mjs"
import { schemaUrl } from "../../pipeline/scripts/ops-facts-fixture.mjs"
import { dungBangPhien, taoNguoi } from "./helpers/phien-thu"
import { moTrang } from "./helpers/trang-that"

const S = `bt11_app_${process.pid}`
process.env.DATABASE_URL = schemaUrl(S) // pool của app đọc lúc import — đặt TRƯỚC mọi import động

// Bảng kỳ vọng chép tay từ thiết kế §2, cột: tin rao · ảnh tin · thông tin dự án · giá, quỹ căn · chỉ số tổng hợp.
const BANG: Record<string, string> = JSON.parse(
  readFileSync(new URL("../../pipeline/scripts/fixtures/quyen-nguon-bang.json", import.meta.url), "utf8"),
).bang
// Căn cứ kỳ vọng đọc thẳng từ sổ gốc (không qua tệp máy sinh, không qua mã trang), nhãn dựng riêng ở đây.
type MucSo = { code: string; basis?: Record<string, Record<string, string>> }
const SO: MucSo[] = createRequire(new URL("../../pipeline/package.json", import.meta.url))("yaml")
  .parse(readFileSync(new URL("../../pipeline/mappings.yaml", import.meta.url), "utf8")).source_rights
const NHAN_CAN_CU: Record<string, string> = { luat: "Luật", roadmap: "ROADMAP mục", "ho-so": "Hồ sơ" }
const canCu = (ma: string): string[] => {
  const ref = Object.values(SO.find((m) => m.code === ma)?.basis ?? {}).flatMap((x) => Object.values(x))
  return [...new Set(ref)].map((r) => r.replace(/^([a-z-]+):/, (_, k: string) => `${NHAN_CAN_CU[k]} `)).sort()
}
const NHAN: Record<string, string> = { CA: "Cổng và API", C: "Chỉ cổng", A: "Chỉ API", H: "Chỉ hiệu chuẩn", N: "Chỉ nội bộ", "-": "—" }
const COT = ["Mã", "Vai trò", "Tin rao", "Ảnh tin", "Thông tin dự án", "Giá, quỹ căn CĐT", "Chỉ số tổng hợp", "Căn cứ"]
const KHONG_MAT = "Không lên cổng, không ra API"
const TEN_GIA = "nguon-gia-bt11"

const admin = new pg.Client({ connectionString: localDbUrl() })
before(async () => {
  await admin.connect()
  await admin.query(`CREATE SCHEMA "${S}"`)
})
after(async () => {
  await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`).catch(() => {})
  await admin.end().catch(() => {})
  const { pool } = await import("../src/lib/db")
  await pool.end()
})

async function trang(): Promise<string> {
  const React = await import("react")
  Object.assign(globalThis, { React })
  const { renderToStaticMarkup } = await import("react-dom/server")
  const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime")
  const { SourcesContent } = await import("../src/components/ops/sources/sources-content")
  const noop = () => {}
  const router = { push: noop, replace: noop, refresh: noop, back: noop, forward: noop, prefetch: noop }
  return renderToStaticMarkup(React.createElement(AppRouterContext.Provider, { value: router as never }, await SourcesContent()))
}
/** Cắt trang thành khung bảng quyền và phần sau nó; đọc hàng, ô của khung. */
function doc(html: string) {
  const dau = html.indexOf("Quyền dùng của nguồn")
  assert.ok(dau > 0, "trang không có bảng quyền")
  const cuoi = html.indexOf("</table>", dau)
  const khung = html.slice(dau, cuoi)
  const hang = [...khung.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) =>
    [...m[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((o) => o[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()))
  return { truoc: html.slice(0, dau), khung, sau: html.slice(cuoi), dauCot: hang[0], hang: hang.slice(1).filter((h) => /^S\d\d$/.test(h[0])) }
}
const alertTitles = (h: string) => [...h.matchAll(/data-slot="alert-title"[^>]*>([^<]*)</g)].map((m) => m[1])

function kiem17(hang: string[][], vai: (ma: string) => string) {
  assert.deepEqual(hang.map((h) => h[0]), Object.keys(BANG))
  let o = 0
  for (const h of hang) {
    assert.equal(h[1], vai(h[0]), `${h[0]} · vai trò`)
    BANG[h[0]].split(" ").forEach((k, i) => {
      assert.equal(h[2 + i], NHAN[k], `${h[0]} · ${COT[2 + i]}`)
      o++
    })
  }
  assert.equal(o, 85)
  return o
}

async function dungDanhMuc(ma: string[]) {
  await admin.query(`CREATE TABLE "${S}".source_registry (LIKE public.source_registry INCLUDING DEFAULTS INCLUDING INDEXES)`)
  for (const m of ma) await admin.query(`INSERT INTO "${S}".source_registry (code, real_name, label_vi) VALUES ($1, $2, $3)`, [m, `${TEN_GIA}-${m}`, `Vai ${m}`])
}
const boDanhMuc = () => admin.query(`DROP TABLE IF EXISTS "${S}".source_registry`)

test("BT11-AC-7 máy chủ không có danh mục: 17 hàng, 85 ô, dưới bảng là thông báo quản trị ở máy thu", async () => {
  const t = doc(await trang())
  assert.deepEqual(t.dauCot, COT)
  const o = kiem17(t.hang, () => "—")
  assert.deepEqual(alertTitles(t.truoc), [])
  assert.deepEqual(alertTitles(t.sau), ["Nguồn dữ liệu chỉ quản trị ở máy thu"])
  assert.ok(!t.khung.includes("Chưa khai"))
  console.log(`BT11-AC-7 máy chủ: ${t.hang.length} hàng, ${o} ô`)
})

test("BT11-AC-7 máy chủ có bản tin máy thu: cột Vai trò lấy từ bản tin, mã thiếu vai trò vẫn là «—»", async () => {
  await admin.query(`CREATE TABLE "${S}".ops_heartbeat (LIKE public.ops_heartbeat INCLUDING DEFAULTS)`)
  try {
    const runs = Object.keys(BANG).map((code) => ({ code, label_vi: code === "S02" ? null : `Vai ${code}` }))
    await admin.query(`INSERT INTO "${S}".ops_heartbeat (id, payload) VALUES ('primary', $1)`, [JSON.stringify({ sourceRuns: runs })])
    const t = doc(await trang())
    kiem17(t.hang, (ma) => (ma === "S02" ? "—" : `Vai ${ma}`))
    assert.deepEqual(alertTitles(t.sau), ["Nguồn dữ liệu chỉ quản trị ở máy thu"])
  } finally {
    await admin.query(`DROP TABLE "${S}".ops_heartbeat`)
  }
})

test("BT11-AC-7 máy thu: 17 hàng, 85 ô, căn cứ đọc được; tên thật chỉ ở bảng danh mục", async () => {
  await dungDanhMuc(Object.keys(BANG))
  try {
    const t = doc(await trang())
    const o = kiem17(t.hang, (m) => `Vai ${m}`)
    for (const h of t.hang) {
      assert.ok(canCu(h[0]).length > 0, `${h[0]}: sổ không có căn cứ — phép đo rỗng`)
      assert.deepEqual(h[7].split("; ").sort(), canCu(h[0]), `${h[0]} · căn cứ khác sổ`)
    }
    assert.ok(new Set(t.hang.map((h) => h[7])).size > 3, "căn cứ phải khác nhau giữa các nguồn")
    assert.deepEqual(alertTitles(t.sau).filter((x) => x.startsWith("Nguồn dữ liệu")), [])
    assert.equal(t.sau.split(`>${TEN_GIA}-S06<`).length - 1, 1, "đối chứng dương: bảng danh mục phải hiện tên")
    assert.ok(!t.khung.includes(TEN_GIA) && !t.truoc.includes(TEN_GIA), "tên thật lọt vào bảng quyền")
    console.log(`BT11-AC-7 máy thu: ${t.hang.length} hàng, ${o} ô`)
  } finally {
    await boDanhMuc()
  }
})

test("BT11-AC-7 danh mục có S99 chưa khai: năm ô «Chưa khai», dòng phụ nói không mặt nào nhận", async () => {
  await dungDanhMuc([...Object.keys(BANG), "S99"])
  try {
    const { hang } = doc(await trang())
    assert.equal(hang.length, 18)
    assert.deepEqual(hang.at(-1), ["S99", `Vai S99 ${KHONG_MAT}`, ...Array(5).fill("Chưa khai"), "—"])
    kiem17(hang.slice(0, 17), (m) => `Vai ${m}`)
  } finally {
    await boDanhMuc()
  }
})

// Không cần DB: dựng thẳng bảng. Đo thật ở 375 px (E8) từng thấy cột Mã trôi theo vì lưới chưa bật ghim.
test("BT11-AC-7 cột Mã ghim trái ở đầu bảng và mọi hàng, không cột nào khác ghim", async () => {
  const React = await import("react")
  Object.assign(globalThis, { React })
  const { renderToStaticMarkup } = await import("react-dom/server")
  const { RightsTable } = await import("../src/components/ops/sources/rights-table")
  const { rightsRows } = await import("../src/lib/source-rights")
  const html = renderToStaticMarkup(React.createElement(RightsTable, { rows: rightsRows(Object.keys(BANG), {}) }))
  const hang = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<t[hd]([^>]*)>/g)].map((o) => /position:\s*sticky/.test(o[1])))
  assert.ok(hang.length >= 18, `chỉ có ${hang.length} hàng`)
  for (const [i, h] of hang.entries()) assert.deepEqual(h.slice(0, 8), [true, ...Array(7).fill(false)], `hàng ${i}`)
  // Đầu cột bấm được in ra nút mở menu và nút «Unpin …»; bảng chỉ đọc không có nút nào ở đầu cột.
  const nutDauCot = (h: string) => (h.match(/<thead[\s\S]*?<\/thead>/)?.[0].match(/<button/g) ?? []).length
  assert.equal(nutDauCot(html), 0, "bảng chỉ đọc không được mời đổi ghim")
  const { InsightGrid } = await import("../src/components/insight/insight-grid")
  const { DataGridColumnHeader } = await import("../src/components/reui/data-grid/data-grid-column-header")
  const mau = renderToStaticMarkup(React.createElement(InsightGrid<{ code: string }>, {
    title: "mẫu", data: [{ code: "S01" }], getRowId: (r) => r.code, pinnedLeft: ["code"],
    columns: [{ id: "code", accessorKey: "code", header: ({ column }) => React.createElement(DataGridColumnHeader, { title: "Mã", column } as never) }],
  }))
  assert.ok(nutDauCot(mau) > 0, "đối chứng: đầu cột bấm được mà phép đếm nút vẫn ra 0")
})

test("BT11-AC-7 đọc danh mục lỗi: bảng quyền vẫn đủ, chỗ danh mục hiện lỗi có Thử lại", async () => {
  await admin.query(`CREATE TABLE "${S}".source_registry (code text)`) // thiếu cột → câu đọc danh mục lỗi
  try {
    const t = doc(await trang())
    kiem17(t.hang, () => "—")
    assert.ok(alertTitles(t.sau).includes("Không đọc được danh mục mã nguồn"))
    assert.ok(t.sau.includes("Thử lại"))
  } finally {
    await boDanhMuc()
  }
})

test("BT11-AC-7 chỉ quản trị viên mở được trang", async () => {
  await dungBangPhien(admin, S)
  await admin.query(`SET search_path TO "${S}"`)
  const [quanTri, vanHanh] = [await taoNguoi(admin, "admin"), await taoNguoi(admin, "ops")]
  await admin.query("RESET search_path")
  const { default: Trang } = await import("../src/app/ops/sources/page")
  assert.equal(await moTrang("/ops/sources", quanTri.cookie, [Trang]), 200, "đối chứng: quản trị viên phải mở được")
  assert.equal(await moTrang("/ops/sources", vanHanh.cookie, [Trang]), 404)
  assert.equal(await moTrang("/ops/sources", undefined, [Trang]), 404)
})
