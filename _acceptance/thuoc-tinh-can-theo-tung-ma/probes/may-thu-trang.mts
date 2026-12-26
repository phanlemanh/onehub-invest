// may-thu-trang.mts — phần trang của E1, E2 (AC-1, AC-2), may-thu.mjs gọi từ thư mục app bằng `node --import tsx`: gọi lớp đọc thật của trang Danh bạ, bản
// của nhánh và bản ở commit gốc, trên bản chép DB máy thu. Chỉ đọc. In một dòng JSON: tên ngắn dự án, số đếm, băm, giây; không mã căn, tên nguồn.
import { createHash } from "node:crypto"
import { readFileSync, rmSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

const APP = process.cwd()
const pg = createRequire(join(APP, "package.json"))("pg")
const url = process.env.DATABASE_URL ?? ""
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(url)) { console.error("may-thu-trang: chỉ chạy trên bản chép oneinvest_suite_*"); process.exit(2) }
const LON = ["ocean-park", "grand-park"]
const c = new pg.Client({ connectionString: url, options: "-c default_transaction_read_only=on" })
await c.connect()
const tam = join(APP, `src/lib/ops/da80-goc-${process.pid}.ts`)
try {
  writeFileSync(tam, readFileSync(process.argv[2], "utf8"))
  const moi = await import(pathToFileURL(join(APP, "src/lib/ops/thuoc-tinh-can.ts")).href)
  const goc = await import(pathToFileURL(tam).href)
  const { rows: duAn } = await c.query(`SELECT split_part(a.value, '/', 1) AS d, array_agg(DISTINCT a.object_key) AS k FROM registry_aliases a
     WHERE a.source = 'S16' AND a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.object_key LIKE 'bld\\_%' GROUP BY 1 ORDER BY 1`)
  const doc = async (lop: typeof moi, k: string[]) => {
    const t = performance.now()
    const kq = await lop.docThuocTinhDuAn(k, c)
    const giay = (performance.now() - t) / 1000
    if (!kq.thuocTinh.ok || !kq.phu.ok) throw new Error(`lớp đọc lỗi: ${kq.phu.loi}`)
    const { chuaVaoDanhBa: so, ...phu } = kq.phu.data
    const luoi = [...kq.thuocTinh.data.entries()].sort(([a]: [string, unknown], [b]: [string, unknown]) => (a < b ? -1 : 1))
    return { giay, so, dong: luoi.length, bam: createHash("sha256").update(JSON.stringify([phu, luoi])).digest("hex") }
  }
  const ra = []
  for (const { d, k } of duAn) {
    const ten = d.replace(/^[a-z0-9]+-/i, "")
    const [a, b] = [await doc(goc, k), await doc(moi, k)] // lượt làm nóng, cũng là lượt so nội dung
    const giay: { goc: number[]; moi: number[] } = { goc: [], moi: [] }
    if (LON.includes(ten)) for (let i = 0; i < 5; i++) { giay.goc.push((await doc(goc, k)).giay); giay.moi.push((await doc(moi, k)).giay) }
    ra.push({ ten, toa: k.length, goc: a.so, moi: b.so, dong: b.dong, cung_noi_dung: a.bam === b.bam, giay })
  }
  console.log(JSON.stringify(ra))
} finally {
  rmSync(tam, { force: true })
  await c.end()
}
process.exit(0)
