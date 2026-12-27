// thuoc-tinh-can-giu-cho.test.tsx — hồ sơ bo-phong-ngu-giu-cho (DA84), AC-10: cột «PN · WC» của lưới căn trang Danh bạ sau khi lệnh S16 thật rút số giữ
// chỗ; cổng Invest không đọc phòng ngủ của căn danh bạ. DB thử dựng từ migration. Chạy: bash _acceptance/bo-phong-ngu-giu-cho/probes/app.sh DA84-AC-10
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { dirname, join, posix } from "node:path"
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

const DUOI = /\.(tsx?|mts|jsx?)$/
/** Tệp chạm bảng căn danh bạ và mọi tệp nhập nó lúc chạy, trực tiếp hay qua tệp khác; `import type` bị xoá khi dựng nên không tính. */
function chuoiDoc(tep: Map<string, string>): string[] {
  const nhap = new Map([...tep].map(([p, chu]) => {
    const ma = chu.replace(/\b(?:import|export)\s+type\s+(?:\{[^}]*\}|\*(?:\s+as\s+\w+)?|\w+)\s*from\s*["'][^"']+["']/g, "")
    return [p, [...ma.matchAll(/(?:\bfrom|\bimport|\bimport\(|\brequire\()\s*["']([^"']+)["']/g)].map(([, m]) =>
      (m.startsWith("@/") ? m.slice(2) : m.startsWith(".") ? posix.join(posix.dirname(p), m) : "").replace(DUOI, ""))]
  }))
  const thay = [...tep].filter(([, chu]) => /v_unit_thuoc_tinh|registry_units|v_chieu_units/.test(chu)).map(([p]) => p)
  for (const p of thay) {
    const ten = p.replace(DUOI, "")
    for (const [q, ds] of nhap) if (!thay.includes(q) && ds.some((m) => m === ten || `${m}/index` === ten)) thay.push(q)
  }
  return thay
}
const ngoaiOps = (ds: string[]) => ds.filter((p) => !p.split("/").slice(0, -1).includes("ops"))

test("DA84-AC-10 phòng ngủ của căn danh bạ chỉ được đọc ở phần Ops của app, kể cả qua hàm đọc của Ops", () => {
  const tep = new Map((readdirSync(SRC, { recursive: true, encoding: "utf8" }) as string[]).filter((p) => DUOI.test(p) || p.endsWith(".sql")).map((p) => [p, readFileSync(join(SRC, p), "utf8")]))
  const doc = chuoiDoc(tep)
  for (const p of ["lib/ops/thuoc-tinh-can.ts", "components/ops/registry/du-an-content.tsx"]) assert.ok(doc.includes(p), `phép tìm không thấy ${p}`)
  assert.deepEqual(ngoaiOps(doc), [], "chỗ đọc ngoài phần Ops")
  // Chiều đỏ: trang Invest gọi hàm đọc của Ops, thẳng, qua một tệp lib ở giữa, hay sau một khai báo kiểu.
  const cay = new Map([...tep, ["lib/giua.ts", 'export { docThuocTinhCan } from "./ops/thuoc-tinh-can"'], ["app/vn/thu/page.tsx", 'import { docThuocTinhCan } from "@/lib/giua"'], ["app/vn/sau-kieu/page.tsx", 'export type P = { id: string }\nimport { docThuocTinhCan } from "@/lib/ops/thuoc-tinh-can"'], ["app/vn/kieu/page.tsx", 'import type { ThuocTinhCan } from "@/lib/ops/thuoc-tinh-can"']])
  assert.deepEqual(ngoaiOps(chuoiDoc(cay)).sort(), ["app/vn/sau-kieu/page.tsx", "app/vn/thu/page.tsx", "lib/giua.ts"])
})
