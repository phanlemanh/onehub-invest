// thuoc-tinh-can-giu-cho.test.tsx — hồ sơ bo-phong-ngu-giu-cho (DA84), AC-10: cột «PN · WC» của lưới căn trang Danh bạ sau khi lệnh S16 thật rút số giữ
// chỗ; cổng Invest không đọc phòng ngủ của căn danh bạ. DB thử dựng từ migration. Chạy: bash _acceptance/bo-phong-ngu-giu-cho/probes/app.sh DA84-AC-10
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { dirname, join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import type { ReactElement } from "react"
import pg from "pg"
import { taoDbThu, xoaDbThu } from "../../pipeline/scripts/db-thu-dbv.mjs"
import { CAN, cayBaCan, ghiS16 } from "../../pipeline/tests/giu-cho-cay.mjs"
import type { HangToa } from "../src/lib/ops/registry/hang-toa"

const TEN = `oneinvest_dbv_da84_${process.pid}`
const SRC = join(dirname(fileURLToPath(import.meta.url)), "../src")
let url: string
let db: pg.Client
let nut: number

before(async () => {
  url = await taoDbThu(TEN)
  process.env.DATABASE_URL = url
  db = new pg.Client({ connectionString: url })
  await db.connect()
  await db.query(`INSERT INTO source_registry (code, real_name, label_vi, status, since) VALUES ('S99', 'NguonCaySau', 'Nguồn thử', 'active', current_date) ON CONFLICT DO NOTHING`)
  nut = await cayBaCan(db)
})
after(async () => {
  await db?.end().catch(() => {})
  await (await import("../src/lib/db")).pool.end().catch(() => {})
  await xoaDbThu(TEN)
})

/** Ô «PN · WC» của từng căn trên lưới thật, dữ liệu đọc bằng chính trang dự án. */
async function oPnWc(): Promise<Record<string, string>> {
  const { renderToStaticMarkup } = await import("react-dom/server")
  const { DuAnContent } = await import("../src/components/ops/registry/du-an-content")
  const { DuAnToaGrid } = await import("../src/components/ops/registry/du-an-toa-grid")
  const el = (await DuAnContent({ id: nut })) as ReactElement<{ rows: HangToa[] }>
  const can = el.props.rows.flatMap((r) => r.subRows ?? [])
  return Object.fromEntries(can.map((r) => {
    const html = renderToStaticMarkup(<DuAnToaGrid rows={[r]} />)
    return [r.key, html.match(/data-thuoc-tinh="pn-wc">(.*?)<\/span>/)?.[1].replace(/<[^>]*>/g, "") ?? "không có ô"]
  }))
}

test("DA84-AC-10 cột PN · WC: nhà thấp tầng và gian hàng từ «1 · —» thành «— · —», căn hộ giữ «2 · 1»", async () => {
  ghiS16(url, { truocVong: true })
  const mong = { [CAN.thap]: "— · —", [CAN.shop]: "— · —", [CAN.ho]: "2 · 1" }
  const truoc = await oPnWc()
  assert.throws(() => assert.deepEqual(truoc, mong), "chiều đỏ: chưa rút mà phép so đã xanh")
  assert.deepEqual(truoc, { [CAN.thap]: "1 · —", [CAN.shop]: "1 · —", [CAN.ho]: "2 · 1" })
  assert.equal(ghiS16(url).giu_cho.tong.rut, 2)
  assert.deepEqual(await oPnWc(), mong)
})

test("DA84-AC-10 phòng ngủ của căn danh bạ chỉ được đọc ở phần Ops của app", () => {
  const doc = (readdirSync(SRC, { recursive: true, encoding: "utf8" }) as string[])
    .filter((p) => /\.(ts|tsx|mts|js|jsx|sql)$/.test(p) && /v_unit_thuoc_tinh|registry_units|v_chieu_units/.test(readFileSync(join(SRC, p), "utf8")))
  assert.ok(doc.length > 0, "phép tìm không thấy chỗ đọc nào")
  assert.deepEqual(doc.filter((p) => !relative("lib/ops", p) || relative("lib/ops", p).startsWith("..")), [], "chỗ đọc ngoài lib/ops")
})
