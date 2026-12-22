// khu-hoi.mts — E15 (AC-12) của hồ sơ do-mot-can-nha: một vòng khứ hồi trên cụm PostGIS dùng một lần (chay.sh khu-hoi).
// Tin mức trục → do-hang-ngay --write sinh thẻ do2-tin-can → hàm lưu nhãn THẬT của /ops/labels (ghiNhan, import từ app/src/lib)
// → do-hang-ngay --write lần hai → do2-gan-dung truc n=1 đúng=1 → loader của khối /ops/quality đọc ra n=1, tỉ lệ 1.
// ghiNhan tự BEGIN/COMMIT nên vòng này ghi thật vào DB dùng một lần (không ROLLBACK); từ chối DB không phải oneinvest_suite_*.
// Chiều đỏ: bên lưu đổi tên ô → 'NHAN KHONG TOI DO2'; loader đọc khoá detail khác → 'LOADER LECH KHOA'.
import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { createRequire } from "node:module"

import { ghiNhan } from "../../../app/src/lib/labels-queries"
import { gomMotCanNha, motCanNhaSql, type MotCanNha } from "../../../app/src/lib/ops/quality-mot-can-nha"
import { doHangNgay } from "../../../pipeline/do-hang-ngay.mjs"
import { dungLuocDo, datLai, tin } from "./fixture.mjs"

const GOC = resolve(dirname(fileURLToPath(import.meta.url)), "../../..")
// pg mượn của app/ (tệp này nằm ngoài cây app nên không tự thấy node_modules của app).
const pg = createRequire(join(GOC, "app/package.json"))("pg") as typeof import("pg")
const LAT = "do2-tin-can"
const NGAY = "2026-12-24"
const NGUOI = "nguoi-thu-khu-hoi"

const c = new pg.Client({ connectionString: process.env.DATABASE_URL })
await c.connect()
const { rows: [{ db }] } = await c.query("SELECT current_database() AS db")
if (!/^oneinvest_suite_/.test(db)) { console.error(`khu-hoi: DB ${db} không phải cụm dùng một lần — dừng`); process.exit(2) }

type DongGan = { n: number; k: number }
async function ganTruc(): Promise<DongGan | null> {
  const { rows } = await c.query(`SELECT detail::jsonb -> 'nay' AS nay FROM dq_check_results
    WHERE check_name = 'do2-gan-dung' AND entity = 'truc' AND detail::jsonb ->> 'ngay' = $1 ORDER BY checked_at DESC LIMIT 1`, [NGAY])
  return rows[0]?.nay ?? null
}
const kiemNhan = (g: DongGan | null) => { if (g?.n !== 1 || g.k !== 1) throw new Error("NHAN KHONG TOI DO2") }
const kiemLoader = (m: MotCanNha | null) => {
  const t = m?.ganDung.truc?.nay
  if (t?.n !== 1 || t.ti_le !== 1) throw new Error("LOADER LECH KHOA")
}
const luu = (itemId: number, doiTen = false) => ghiNhan(c, NGUOI, LAT, itemId, [
  { field: (doiTen ? "toa" : "building") as never, value: "TR", not_stated: false, basis: null },
  { field: "stack", value: "05A", not_stated: false, basis: null },
  { field: "floor", value: null, not_stated: true, basis: null },
])
const docLoader = async (gom = gomMotCanNha) => gom((await c.query(motCanNhaSql())).rows as never)

try {
  datLai()
  await dungLuocDo(c, { coPublic: true, phien: true })
  await tin(c, { muc: "truc", toa: "TR", truc: "05A" })
  await doHangNgay(c, { ngay: NGAY, write: true, log: () => {} })
  const { rows: the } = await c.query("SELECT item_id FROM eval_label_items WHERE lat = $1", [LAT])
  assert.equal(the.length, 1, "do-hang-ngay --write sinh đúng một thẻ do2-tin-can")
  const itemId = Number(the[0].item_id)

  // Chiều đỏ trước (bên lưu đổi tên ô): nhãn không tới DO2.
  const pha = await luu(itemId, true)
  await doHangNgay(c, { ngay: NGAY, write: true, log: () => {} })
  let doDo = false
  try { kiemNhan(await ganTruc()) } catch (e) { doDo = /NHAN KHONG TOI DO2/.test(String(e)) }
  assert.ok(doDo, `bản phá phải đỏ NHAN KHONG TOI DO2 (lưu trả ${JSON.stringify(pha)})`)

  // Đường thật.
  const kq = await luu(itemId)
  assert.ok(kq.ok, `hàm lưu nhãn từ chối: ${JSON.stringify(kq)}`)
  const { rows: f } = await c.query("SELECT field FROM eval_labels WHERE item_id = $1 ORDER BY field", [itemId])
  assert.deepEqual(f.map((r) => r.field), ["building", "floor", "stack"])
  await doHangNgay(c, { ngay: NGAY, write: true, log: () => {} })
  kiemNhan(await ganTruc())
  const m = await docLoader()
  kiemLoader(m)

  // Chiều đỏ: loader đọc khoá detail khác.
  const tam = mkdtempSync(join(tmpdir(), "do2-kh-"))
  try {
    const goc = readFileSync(join(GOC, "app/src/lib/ops/quality-mot-can-nha.ts"), "utf8")
    const tu = "const d = (r: Raw) => ({ status: r.status, ...docJson(r.detail) })"
    assert.ok(goc.includes(tu), "đột biến loader không áp được")
    const f2 = join(tam, "loader-pha.ts")
    writeFileSync(f2, goc.replace(tu, "const d = (r: Raw) => { const j = docJson(r.detail); return { status: r.status, ...j, nay: j.nay_tuan } }"))
    const pha2 = (await import(pathToFileURL(f2).href)) as { gomMotCanNha: typeof gomMotCanNha }
    const mPha = await docLoader(pha2.gomMotCanNha)
    assert.throws(() => kiemLoader(mPha), /LOADER LECH KHOA/)
  } finally { rmSync(tam, { recursive: true, force: true }) }
  console.log(`khu-hoi: xanh — thẻ ${itemId} → nhãn building/stack/floor → do2-gan-dung truc n=1 đúng=1 → loader tỉ lệ 1`)
} finally {
  await c.end()
}
