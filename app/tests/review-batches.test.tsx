// NB5 chap-thuan-lo-bo-sung-tin, máy chủ của lô (E2, E3, E4, E5, E7, E10): route thật, phiên thật, DB trắng dựng từ db/migrations trên cụm dùng một lần.
// Chạy qua `bash _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh AC-n`. Chữ bài là bịa, kỳ vọng viết tay. Mỗi ca dùng một phiên bản đọc riêng nên không
// đụng nhau. Chiều đỏ: bản sao mã đổi đúng một chỗ, chạy lại chính phép so của ca trong giao dịch lùi ngay.
import assert from "node:assert/strict"
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import path from "node:path"
import { after, test } from "node:test"
import { pathToFileURL } from "node:url"
import pg from "pg"

import type { ChiTietLo } from "../src/lib/ops/review-batches"
import { dungDom } from "./helpers/lo-dom"
import { CAT_CHUYEN_SQL, gieo, SNAP_SQL } from "./helpers/lo-gieo"
import { taoNguoi } from "./helpers/phien-thu"

const APP = path.join(import.meta.dirname, "..")
const LB = "src/lib/ops/review-batches.ts", LUAT = "src/lib/ops/review-batch-rules.ts", R = "src/app/api/v1/ops/review/batches"
type C = pg.PoolClient
type M = typeof import("../src/lib/ops/review-batches")
type Nguoi = { id: string; email: string; cookie: string }
type Khung = { dungMau: () => Promise<void>; dbCa: () => Promise<pg.Client>; donHet: () => Promise<void> }

// ---- bản chép có đột biến (khuôn xuat-xu-nhan.test.tsx) ----
const CHEP = path.join(APP, ".next", "cache", `nb5-${process.pid}`)
let soBan = 0
function chep(rel: string, doi: [string, string][], thay: Record<string, string> = {}): string {
  let src = readFileSync(path.join(APP, rel), "utf8")
  for (const [tu, thanh] of doi) {
    assert.equal(src.split(tu).length, 2, `đột biến phải áp đúng một chỗ ở ${rel}: ${tu}`)
    src = src.replace(tu, () => thanh)
  }
  src = src.replace(/(from |import\()"([^"]+)"/g, (goc, dau: string, t: string) => {
    if (!t.startsWith(".") && !t.startsWith("@/")) return goc
    const g = t.startsWith("@/") ? path.join(APP, "src", t.slice(2)) : path.join(path.dirname(path.join(APP, rel)), t)
    const f = ["", ".ts", ".tsx"].map((x) => g + x).find((x) => existsSync(x) && statSync(x).isFile())
    assert.ok(f, `không giải được import ${t} ở ${rel}`)
    return `${dau}"${thay[path.relative(APP, f)] ?? pathToFileURL(f).href}"`
  })
  mkdirSync(CHEP, { recursive: true })
  const f = path.join(CHEP, `ban-${++soBan}${path.extname(rel)}`)
  writeFileSync(f, src)
  return pathToFileURL(f).href
}
const banSao = async (doi: [string, string][], thay: Record<string, string> = {}) => (await import(chep(LB, doi, thay))) as M

// ---- DB và người ----
type Db = { c: C; pool: pg.Pool; M: M; a: Nguoi; b: Nguoi; xem: Nguoi }
let khung: Khung | null = null, dang: Promise<Db> | null = null
const db = () => (dang ??= (async () => {
  khung = (await import(pathToFileURL(path.join(APP, "../pipeline/scripts/gia-tot-du-an-fixture.itest.mjs")).href)) as Khung
  const thu = (await import(pathToFileURL(path.join(APP, "../pipeline/scripts/db-thu-dbv.mjs")).href)) as { MAY_CHU: string }
  await khung.dungMau()
  const c = (await khung.dbCa()) as unknown as C // một kết nối, chỉ dùng query
  process.env.DATABASE_URL = `${thu.MAY_CHU}/${(await c.query("SELECT current_database() AS db")).rows[0].db}` // trước mọi import mã app đọc DB
  process.env.OPS_API_TOKEN = "nb5-the-may"
  delete process.env.VERCEL
  const pool = (await import("../src/lib/db")).pool as unknown as pg.Pool
  const nc = c as unknown as pg.Client
  await c.query(CAT_CHUYEN_SQL); await c.query(SNAP_SQL)
  return { c, pool, M: await import("../src/lib/ops/review-batches"), a: await taoNguoi(nc, "ops"), b: await taoNguoi(nc, "ops"), xem: await taoNguoi(nc, "viewer") }
})())
after(async () => {
  rmSync(CHEP, { recursive: true, force: true })
  if (!dang) return
  await (await dang.catch(() => null))?.pool.end().catch(() => {})
  await khung?.donHet()
})
async function thu<T>(c: C, viec: () => Promise<T>): Promise<T> {
  await c.query("BEGIN")
  try { return await viec() } finally { await c.query("ROLLBACK") }
}

// ---- gọi route ----
type Goi = { ma: number; than: Record<string, unknown> & { error?: string; reason?: string } ; chu: string }
type Ham = (r: Request, x: { params: Promise<Record<string, string>> }) => Promise<Response>
/** Đường trên URL → tệp route và tham số. */
function tepCua(d: string[]): { tep: string; params: Record<string, string> } {
  if (!d.length) return { tep: `${R}/route.ts`, params: {} }
  const [id, viec, so, cuoi] = d
  if (viec === "pages") return { tep: `${R}/[id]/pages/[page]/route.ts`, params: { id, page: so } }
  if (viec === "rows") return { tep: `${R}/[id]/rows/[n]/${cuoi}/route.ts`, params: { id, n: so } }
  return { tep: `${R}/[id]/${viec ? `${viec}/` : ""}route.ts`, params: { id } }
}
async function goi(u: Nguoi | null, method: string, d: (string | number)[] = [], than?: unknown, dau: Record<string, string> = {}, url?: string): Promise<Goi> {
  await db()
  const duong = d.map(String), { tep, params } = tepCua(duong)
  const ham = ((await import(url ?? pathToFileURL(path.join(APP, tep)).href)) as Record<string, Ham>)[method]
  assert.ok(ham, `${tep} không có ${method}`)
  const res = await ham(new Request(`http://localhost/api/v1/ops/review/batches/${duong.join("/")}`, {
    method, headers: { "content-type": "application/json", ...(u && { cookie: u.cookie }), ...dau }, ...(than !== undefined && { body: JSON.stringify(than) }),
  }), { params: Promise.resolve(params) })
  const chu = await res.text()
  return { ma: res.status, chu, than: chu ? JSON.parse(chu) : {} }
}
const moQua = async (u: Nguoi, ban: string, field = "bedrooms") => {
  const r = await goi(u, "POST", [], { field, promptVersion: ban })
  assert.ok([200, 201].includes(r.ma), r.chu)
  return String(r.than.batchId)
}
const docQua = async (u: Nguoi, id: string) => {
  const r = await goi(u, "GET", [id])
  assert.equal(r.ma, 200, r.chu)
  return r.than as unknown as ChiTietLo
}
/** Sự thật ở DB: dòng của vòng hiện tại, thẻ cài hay dòng thật. Màn không được biết. */
const dongThat = async (c: C, id: string, vong: number) => (await c.query(
  "SELECT n, proposal_id::int AS pid, offer_id, is_seeded AS cai, value, shown_value AS hien FROM enrichment_batch_rows WHERE batch_id = $1 AND round = $2 ORDER BY n", [id, vong])).rows as { n: number; pid: number; offer_id: string; cai: boolean; value: string; hien: string }[]
/** Đánh Sai `sai` dòng thật và `bat` thẻ cài, soát hết trang. */
async function soat(u: Nguoi, id: string, sai: number, bat: number) {
  const { c } = await db(), ct = await docQua(u, id), dong = await dongThat(c, id, ct.round)
  const dau = new Set([...dong.filter((d) => !d.cai).slice(0, sai), ...dong.filter((d) => d.cai).slice(0, bat)].map((d) => d.n))
  for (let p = 1; p <= ct.pages; p++) {
    const r = await goi(u, "PUT", [id, "pages", p], { round: ct.round, flagged: ct.rows.filter((x) => x.page === p && dau.has(x.n)).map((x) => x.n), seen: [] })
    assert.equal(r.ma, 204, r.chu)
  }
  return { ct, dong, dau }
}
const chotQua = (u: Nguoi, id: string, round: number) => goi(u, "POST", [id, "close"], { round })
/** Băm bốn bảng mà một lô không đạt không được chạm. */
const bam = async (c: C) => (await c.query(
  `SELECT (SELECT md5(string_agg(to_jsonb(x)::text, '|' ORDER BY x.offer_id)) FROM sale_offer_records x) AS tin, (SELECT md5(string_agg(to_jsonb(x)::text, '|' ORDER BY x.id)) FROM field_assertions x) AS pb,
          (SELECT md5(string_agg(to_jsonb(x)::text, '|' ORDER BY x.id)) FROM enrichment_proposals x) AS dx, (SELECT md5(string_agg(to_jsonb(x)::text, '|' ORDER BY x.id)) FROM review_queue x) AS the`)).rows[0]
const hoi = async (c: C, sql: string, v: unknown[] = []) => (await c.query(sql, v)).rows[0] as Record<string, unknown>
const kq = async (c: C, id: string) => (await c.query("SELECT result, count(*)::int AS n FROM enrichment_batch_rows WHERE batch_id = $1 AND NOT is_seeded GROUP BY 1 ORDER BY 1", [id])).rows.reduce((o, r) => ({ ...o, [r.result]: r.n }), {})
type DanhSach = Awaited<ReturnType<M["danhSachLo"]>>
const danhSach = async (u: Nguoi) => {
  const r = await goi(u, "GET")
  assert.equal(r.ma, 200, r.chu)
  return r.than as unknown as DanhSach
}

// ---- E2 ----
test("NB5-AC-2 route: ô đóng thì không mở, trong lô cộng ngoài lô bằng mọi đề xuất chờ, hai phiên bản không đếm trùng", async () => {
  const { c, a } = await db()
  await gieo(c, "wc2", 9, { field: "bathrooms" })
  await gieo(c, "pa2", 10, { haiO: 4 }); await gieo(c, "pb2", 5)
  const dong = await goi(a, "POST", [], { field: "bathrooms", promptVersion: "wc2" })
  assert.deepEqual([dong.ma, dong.than.reason], [409, "chua-do"])
  const la = await goi(a, "POST", [], { field: "property_type", promptVersion: "pa2" })
  assert.deepEqual([la.ma, la.than.reason], [409, "chua-ky"])
  for (const than of [{}, { field: "bedrooms" }, { field: "khac", promptVersion: "x" }, { field: "bedrooms", promptVersion: 1 }]) assert.equal((await goi(a, "POST", [], than)).ma, 400)
  const ds = await danhSach(a)
  const mo = Object.fromEntries(ds.open.map((o) => [`${o.field}:${o.promptVersion}`, o.count]))
  assert.deepEqual([mo["bedrooms:pa2"], mo["bedrooms:pb2"], "bathrooms:wc2" in mo], [10, 5, false])
  assert.equal(ds.outside.find((x) => x.field === "bathrooms" && x.reason === "chua-do")?.count, 9)
  const { n } = await hoi(c, "SELECT count(*)::int AS n FROM enrichment_proposals ep JOIN sale_offers o ON o.offer_id = ep.offer_id WHERE ep.status = 'queued' AND ep.field IN ('bathrooms','bedrooms','property_type','block_raw','street_raw')")
  const tong = (d: DanhSach) => d.open.reduce((x, o) => x + o.count, 0) + d.outside.reduce((x, o) => x + o.count, 0)
  assert.deepEqual([tong(ds), ds.total], [n, n], "trong lô cộng ngoài lô phải bằng số đề xuất đang chờ")
  assert.ok(ds.outside.every((x) => x.label !== x.reason), "mọi lý do có lời")
  const sai = await banSao([["if (!o.open && count) raNgoai(field, o.reason, count)", ""]])
  assert.notEqual(tong(await thu(c, () => sai.danhSachLo(c))), n, "bỏ phần của ô đóng thì tổng phải lệch")
})

// ---- E3 ----
/** Số lần đề xuất đầu và cuối danh sách vào mẫu qua 200 lần mở cùng một tập 200 đề xuất. */
async function tanSuat(c: C, m: M, ban: string) {
  const { dau, cuoi } = (await hoi(c, "SELECT min(id)::int AS dau, max(id)::int AS cuoi FROM enrichment_proposals WHERE offer_id LIKE $1 || '-%' AND status = 'queued'", [ban])) as { dau: number; cuoi: number }
  const dem = { dau: 0, cuoi: 0 }
  for (let i = 0; i < 200; i++) {
    await thu(c, async () => {
      const { batchId } = await m.moLo(c, { id: "u", actor: "user:u" }, "bedrooms", ban)
      const mau = new Set((await dongThat(c, batchId, 1)).filter((d) => !d.cai).map((d) => d.pid))
      if (mau.has(dau)) dem.dau++
      if (mau.has(cuoi)) dem.cuoi++
    })
  }
  return dem
}
const DEU = (d: { dau: number; cuoi: number }) => [d.dau, d.cuoi].every((x) => x >= 52 && x <= 98) // 200 lần, xác suất 75/200, khoảng 99,9%

test("NB5-AC-3 mẫu cố định từ lúc mở, giữ dấu và trang đã soát, rút đều", async () => {
  const { c, a, b, M } = await db()
  await gieo(c, "l3", 200); await gieo(c, "n3", 8, { ngoai: 3 })
  const deu = await tanSuat(c, M, "l3")
  assert.ok(DEU(deu), `tần suất lệch: ${JSON.stringify(deu)}`)
  assert.ok(!DEU(await tanSuat(c, await banSao([["const moi = tron((await c.query<DongLo>(DU_DIEU_KIEN, [field, promptVersion])).rows)", "const moi = (await c.query<DongLo>(DU_DIEU_KIEN, [field, promptVersion])).rows"]]), "l3")), "lấy 75 dòng đầu thì phải lệch")

  const [x, y] = await Promise.all([goi(a, "POST", [], { field: "bedrooms", promptVersion: "l3" }), goi(b, "POST", [], { field: "bedrooms", promptVersion: "l3" })])
  assert.deepEqual([[x.ma, y.ma].sort(), x.than.batchId], [[200, 201], y.than.batchId], "hai người mở cùng lúc ra một lô")
  const id = String(x.than.batchId), dau = await docQua(a, id)
  assert.deepEqual([dau.size, dau.sample, dau.total, dau.pages, dau.rows.length], [82, 75, 200, 3, 82])
  assert.deepEqual(dau.rows.map((r) => r.n), Array.from({ length: 82 }, (_, i) => i + 1))
  assert.equal(new Set((await dongThat(c, id, 1)).map((d) => d.offer_id)).size, 82, "75 đề xuất khác nhau và 7 nguồn khác")
  for (const u of [a, a, a, b]) assert.deepEqual((await docQua(u, id)).rows, dau.rows)
  for (const r of dau.rows) assert.deepEqual([r.before.endsWith("Bán căn góc "), r.quote, r.after.startsWith(", sổ lâu dài")], [true, "3 ngủ", true], "câu trích xuống dòng trong bài vẫn tô đúng chỗ")

  assert.equal((await goi(a, "PUT", [id, "pages", 1], { round: 1, flagged: [2, 4, 9], seen: [] })).ma, 204)
  assert.equal((await goi(a, "PUT", [id, "pages", 2], { round: 1, flagged: [31, 60], seen: [] })).ma, 204)
  const sau = await docQua(b, id)
  assert.deepEqual([sau.rows.filter((r) => r.flagged).map((r) => r.n), sau.reviewedPages], [[2, 4, 9, 31, 60], [1, 2]], "phiên khác thấy đủ dấu và trang")
  // Hai tab: tab cũ chưa thấy dấu mới thì bị từ chối; dòng ngoài trang, trang không có, thân hỏng cũng vậy.
  assert.equal((await goi(b, "PUT", [id, "pages", 1], { round: 1, flagged: [3], seen: [] })).ma, 409)
  assert.equal((await goi(b, "PUT", [id, "pages", 1], { round: 1, flagged: [31], seen: [2, 4, 9] })).ma, 400)
  assert.equal((await goi(b, "PUT", [id, "pages", 4], { round: 1, flagged: [], seen: [] })).ma, 400)
  assert.equal((await goi(b, "PUT", [id, "pages", "0"], { round: 1, flagged: [], seen: [] })).ma, 404)
  assert.equal((await goi(b, "PUT", [id, "pages", 1], { round: 2, flagged: [], seen: [2, 4, 9] })).ma, 409)
  assert.equal((await goi(b, "PUT", [id, "pages", 1], { round: 1, flagged: "2" })).ma, 400)
  assert.equal((await goi(b, "PUT", [id, "pages", 1], { round: 1, flagged: [4], seen: [2, 4, 9] })).ma, 204)
  assert.deepEqual((await docQua(a, id)).rows.filter((r) => r.flagged).map((r) => r.n), [4, 31, 60], "bỏ dấu được lưu")
  assert.equal((await goi(a, "GET", ["khong-co"])).ma, 404)

  const nho = await docQua(a, await moQua(a, "n3"))
  assert.deepEqual([nho.sample, nho.size, nho.pages], [8, 9, 1], "lô 8 thì soát đủ 8")
})

const MAN = "src/components/ops/review/lo"
/** Mở màn soát của một lô trong trình duyệt giả, mọi lời gọi đi vào route thật bằng phiên của `u`. */
async function manSoat(u: Nguoi, id: string, tep?: string) {
  const d = await dungDom(async (g) => { const r = await goi(u, g.method, g.duong, g.than); return { ma: r.ma, than: r.than } })
  const { SoatLo } = (await import(tep ?? pathToFileURL(path.join(APP, MAN, "soat-lo.tsx")).href)) as typeof import("../src/components/ops/review/lo/soat-lo")
  await d.ve(<SoatLo id={id} onVe={() => {}} onDuyet={() => {}} />)
  await d.cho(() => d.q("[data-lo-soat]"), "màn soát")
  return d
}
const dongMan = () => [...document.querySelectorAll<HTMLElement>("[data-lo-dong]")]
const duDong = (mong: number[]) => assert.deepEqual(dongMan().map((x) => Number(x.dataset.loDong)), mong, "màn thiếu dòng")

test("NB5-AC-3 màn trên route và DB thật: đủ mọi dòng của mẫu, dòng thẻ cài không khác khung, soát tới chấp thuận", async () => {
  const { c, a } = await db()
  await gieo(c, "u3", 200)
  const id = await moQua(a, "u3"), ct = await docQua(a, id), that = await dongThat(c, id, 1), cai = new Set(that.filter((x) => x.cai).map((x) => x.n)), sai = that.find((x) => !x.cai)!.n
  const trang = (p: number) => ct.rows.filter((r) => r.page === p).map((r) => r.n)
  const luoi = chep(`${MAN}/luoi.tsx`, [["pageSize: Math.max(dong.length, 1)", "pageSize: 10"]])
  const hong = await manSoat(a, id, chep(`${MAN}/soat-lo.tsx`, [], { [`${MAN}/luoi.tsx`]: luoi }))
  try { assert.throws(() => duDong(trang(1)), /màn thiếu dòng/, "bảng mặc định 10 dòng một trang phải đỏ") } finally { await hong.go() }

  const d = await manSoat(a, id)
  try {
    for (let p = 1; p <= ct.pages; p++) {
      duDong(trang(p))
      // Bỏ chữ và số đi thì mọi dòng cùng một khung: không thuộc tính hay lớp nào tách được thẻ cài.
      const khung = new Set(dongMan().map((x) => x.closest("tr")!.innerHTML.replace(/>[^<]*</g, "><").replace(/\d+/g, "#").replace(/id="[^"]*"/g, "")))
      assert.equal(khung.size, 1, "lộ thẻ cài: khung dòng khác nhau")
      for (const n of trang(p)) if (cai.has(n) || n === sai) await d.bam(d.q(`[data-lo-sai="${n}"]`))
      await d.bam("Soát xong trang này")
      await d.cho(() => (p < ct.pages ? !dongMan().some((x) => x.dataset.loDong === String(trang(p)[0])) : d.q("[data-lo-chot]")), "sang trang kế")
    }
    await d.bam(d.q("[data-lo-chot]"))
    await d.cho(() => d.q("[data-lo-kq=dat]"), "kết quả đạt")
    assert.match(d.chu(), /Đạt: 1 dòng sai trong 75\. Bắt được 7\/7 thẻ cài lỗi/)
    await d.bam("Chấp thuận 199 đề xuất")
    assert.match(d.q("[role=alertdialog]")!.textContent!, /74 dòng đã soát ghi là người xác nhận\. 125 dòng ngoài mẫu/)
    await d.bam(d.q("[data-lo-ghi]"))
    await d.cho(() => !d.q("[role=alertdialog]"), "ghi xong")
  } finally { await d.go() }
  assert.deepEqual(await kq(c, id), { fact: 74, model: 125, wrong: 1 })
  // 25 lô bị trả mới hơn không được đẩy lô đã chấp thuận khỏi danh sách: nút rút nằm ở đó.
  await c.query(`INSERT INTO enrichment_batches (batch_id, field, prompt_version, status, round, verdict, sample_size, seeded_count, opened_by, closed_by, closed_at, decided_by, decided_at)
                 SELECT 'tra-' || i, 'bedrooms', 'khac-' || i, 'returned', 1, 'returned', 75, 7, 'u1', 'u1', now() + interval '1 hour', 'u1', now() + interval '1 hour' FROM generate_series(1, 25) i`)
  const lot = ((await goi(a, "GET")).than.decided as { batchId: string; written: number; left: number }[]).find((x) => x.batchId === id)!
  await c.query("DELETE FROM enrichment_batches WHERE batch_id LIKE 'tra-%'")
  assert.deepEqual([lot.written, lot.left], [199, 1], "số trên màn khớp số đã ghi")
})

test("NB5-AC-10 lô mà dòng nào cũng bị đánh sai vẫn đóng được trên màn, và lô kế của ô ấy mở được", async () => {
  const { c, a } = await db()
  await gieo(c, "v10", 3, { ngoai: 2 })
  const id = await moQua(a, "v10")
  await soat(a, id, 3, 1)
  assert.deepEqual([(await chotQua(a, id, 1)).than.verdict, (await docQua(a, id)).result?.toWrite], ["pass", { reviewed: 0, unseen: 0 }])
  // Đề xuất mới của cùng ô, cùng bản đọc: lô cũ còn chờ thì mở ra vẫn là lô cũ.
  await gieo(c, "w10", 4, { ngoai: 2 })
  await c.query("UPDATE enrichment_shadow_reads SET prompt_version = 'v10' WHERE prompt_version = 'w10'")
  const dongLo = async (tep?: string) => {
    const d = await manSoat(a, id, tep)
    try {
      await d.bam(d.q("[data-lo-chap-thuan]"))
      assert.ok(d.q("[role=alertdialog]"), "kẹt: không đóng được lô")
      await d.bam(d.q("[data-lo-ghi]"))
      await d.cho(() => !d.q("[role=alertdialog]"), "đóng xong")
    } finally { await d.go() }
  }
  await assert.rejects(dongLo(chep(`${MAN}/soat-lo.tsx`, [["disabled={dang !== null} onClick={() => setHoi(true)}", "disabled={dang !== null || tong === 0} onClick={() => setHoi(true)}"]])), /kẹt: không đóng được lô/)
  assert.equal(await moQua(a, "v10"), id)
  const goc = await bam(c)
  await dongLo()
  const sau = await bam(c)
  assert.deepEqual([(await hoi(c, "SELECT status FROM enrichment_batches WHERE batch_id = $1", [id])).status, await kq(c, id)], ["approved", { wrong: 3 }])
  assert.deepEqual([sau.tin, sau.pb, sau.dx], [goc.tin, goc.pb, goc.dx], "đóng lô rỗng không được chạm tin, phát biểu hay đề xuất")
  const ke = await moQua(a, "v10")
  assert.notEqual(ke, id, "lô kế phải mở được")
  assert.equal((await docQua(a, ke)).total, 4)
})

// ---- E4 ----
const KHOA_DONG = ["after", "basis", "before", "flagged", "n", "page", "quote", "value"]
/** Trọn phép so «không lộ thẻ cài» qua hai vòng, trên bản mã `m`. */
async function xetLo(c: C, m: M, ban: string) {
  const ng = { id: "u", actor: "user:u" }
  const { batchId } = await m.moLo(c, ng, "bedrooms", ban)
  const mot = async () => {
    const ct = await m.chiTietLo(c, batchId)
    for (const r of ct.rows) {
      assert.deepEqual(Object.keys(r).sort(), KHOA_DONG, "lộ thẻ cài: dòng có khoá lạ")
      assert.equal(r.basis, `Bài ghi ${r.value} ngủ.`, "lộ thẻ cài: căn cứ không mang số của thẻ")
      assert.equal(r.quote, "3 ngủ", "câu trích giữ nguyên")
      const { text } = await m.baiCuaDong(c, batchId, r.n)
      assert.match(text, /^Bài thử \S+\. Bán căn góc 3\s+ngủ, sổ lâu dài/, "lộ thẻ cài: bài gốc khác bài thật")
    }
    assert.doesNotMatch(JSON.stringify(ct), /seed|cài|shown|proposal/i, "lộ thẻ cài: chữ trong phản hồi")
    return ct
  }
  const v1 = await mot(), that1 = await dongThat(c, batchId, 1)
  assert.equal(new Set(that1.map((d) => d.offer_id)).size, that1.length, "lộ thẻ cài: hai dòng cùng tin")
  for (const d of that1) assert.equal(d.value !== d.hien, d.cai, "đúng thẻ cài là dòng đổi số")
  for (let p = 1; p <= v1.pages; p++) await m.luuTrang(c, ng, batchId, p, { round: 1, flagged: [], seen: [] })
  const kq1 = await m.chotLo(c, ng, batchId, { round: 1 })
  assert.deepEqual([kq1.verdict, kq1.caught, "rows" in kq1], ["again", 0, false], "bắt thiếu thì không nêu dòng sót")
  await m.soatLai(c, ng, batchId)
  const v2 = await mot(), bai1 = new Set(v1.rows.map((r) => r.before))
  assert.deepEqual(v2.rows.filter((r) => bai1.has(r.before)), [], "lộ thẻ cài: so hai vòng thấy dòng lặp lại")
  return { v1, v2 }
}

test("NB5-AC-4 thẻ cài: đủ số, không lộ qua phản hồi, không vòng nào lặp, không bao giờ ghi", async () => {
  const { c, a, M } = await db()
  await gieo(c, "l4", 200); await gieo(c, "v4", 40, { ngoai: 9 }); await gieo(c, "m4", 1, { ngoai: 2 }); await gieo(c, "k4", 8)
  const { v1, v2 } = await thu(c, () => xetLo(c, M, "l4"))
  assert.deepEqual([v1.size, v2.size], [82, 82])
  const DB_: [string, [string, string][]][] = [
    ["vòng hai giữ mẫu cũ", [["rows.filter((r) => !r.hien && r.con && !bai(r).some((x) => tranh.has(x)))", "rows.filter((r) => r.con)"]]],
    ["thêm khoá lộ", [["basis: r.basis, flagged: r.flagged }", "basis: r.basis, flagged: r.flagged, loai: r.is_seeded }"]]],
    ["căn cứ giữ số thật", [["basis: x.cai!.basis", "basis: x.d.basis"]]],
    ["bài gốc hiện giá trị thẻ", [["`SELECT r.offer_id, p.text FROM enrichment_batch_rows r", "`SELECT r.offer_id, r.shown_value || p.text AS text FROM enrichment_batch_rows r"]]],
  ]
  for (const [ten, doi] of DB_) {
    const m = await banSao(doi)
    await assert.rejects(thu(c, () => xetLo(c, m, "l4")), /lộ thẻ cài/, ten)
  }
  // Cỡ mẫu 40 và 1: số thẻ cài theo tỉ lệ, nguồn lấy từ ngoài lô.
  for (const [ban, mau, cai] of [["v4", 40, 4], ["m4", 1, 1]] as const) {
    const d = await dongThat(c, await moQua(a, ban), 1)
    assert.deepEqual([d.filter((x) => !x.cai).length, d.filter((x) => x.cai).length], [mau, cai])
  }
  // Không còn nguồn thẻ cài: không tạo lô, nói lý do.
  const thieu = await goi(a, "POST", [], { field: "bedrooms", promptVersion: "k4" })
  assert.deepEqual([thieu.ma, thieu.than.reason, (await hoi(c, "SELECT count(*)::int AS n FROM enrichment_batches WHERE prompt_version = 'k4'")).n], [409, "khong-nguon", 0])
  // Nguồn ngoài lô không lấy bài đã đổi chữ, bài có giá trị khác đang chờ, hay giá trị người đã bác.
  await c.query("UPDATE enrichment_proposals SET status = 'rejected' WHERE offer_id = 'm4-2'")
  await gieo(c, "x4", 1, { ngoai: 2 })
  await c.query("UPDATE stg_zalo_posts SET text = text || ' (sửa)' WHERE post_id = 'b-x4-2'")
  await c.query("UPDATE enrichment_proposals SET status = 'rejected' WHERE offer_id = 'x4-3'")
  assert.equal((await goi(a, "POST", [], { field: "bedrooms", promptVersion: "x4" })).than.reason, "khong-nguon")

  // Màn danh sách không đổi khi đánh dấu, dù là dòng thật hay thẻ cài; lối mở bài gốc không mang giá trị hay mã.
  const id = await moQua(a, "l4"), that = await dongThat(c, id, 1), ct = await docQua(a, id)
  const caiN = that.find((d) => d.cai)!.n, thatN = that.find((d) => !d.cai && Math.ceil(d.n / 30) === Math.ceil(caiN / 30))!.n, trang = Math.ceil(caiN / 30)
  const mot = async (flagged: number[], seen: number[]) => { assert.equal((await goi(a, "PUT", [id, "pages", trang], { round: 1, flagged, seen })).ma, 204); return (await goi(a, "GET")).chu }
  const khong = await mot([], [])
  assert.deepEqual([await mot([caiN], []), await mot([thatN], [caiN])], [khong, khong], "danh sách lô lộ dấu")
  for (const n of [caiN, thatN]) {
    const p = await goi(a, "GET", [id, "rows", n, "post"])
    assert.deepEqual([p.ma, Object.keys(p.than).sort()], [200, ["images", "text"]])
  }
  assert.equal((await goi(a, "GET", [id, "rows", 83, "post"])).ma, 404)
  assert.equal(ct.result, undefined, "chưa chốt thì chưa có kết quả")

  // Chấp thuận: không giá trị cài nào vào tin hay phát biểu.
  for (let p = 1; p <= 3; p++) {
    const seen = (await docQua(a, id)).rows.filter((r) => r.page === p && r.flagged).map((r) => r.n)
    assert.equal((await goi(a, "PUT", [id, "pages", p], { round: 1, flagged: that.filter((d) => d.cai && Math.ceil(d.n / 30) === p).map((d) => d.n), seen })).ma, 204)
  }
  assert.equal((await chotQua(a, id, 1)).than.verdict, "pass")
  assert.equal((await goi(a, "POST", [id, "approve"])).ma, 200)
  const r = await hoi(c, `SELECT (SELECT count(*)::int FROM field_assertions WHERE subject_key LIKE 'S03:b-l4-%' AND field = 'bedrooms' AND value <> '3') AS pb,
    (SELECT count(*)::int FROM sale_offer_records WHERE offer_id LIKE 'l4-%' AND bedrooms <> 3) AS lech, (SELECT count(*)::int FROM sale_offer_records WHERE offer_id LIKE 'l4-%' AND bedrooms = 3) AS dung`)
  assert.deepEqual(r, { pb: 0, lech: 0, dung: 200 })
})

// ---- E5 ----
/** Kết quả chốt của một cặp (dòng sai, thẻ cài bắt được) ở vòng một của lô 200, trên bản mã `m`. */
async function ketQua(c: C, m: M, ban: string, sai: number, bat: number): Promise<string> {
  return thu(c, async () => {
    const ng = { id: "u", actor: "user:u" }, { batchId } = await m.moLo(c, ng, "bedrooms", ban), d = await dongThat(c, batchId, 1)
    const dau = [...d.filter((x) => !x.cai).slice(0, sai), ...d.filter((x) => x.cai).slice(0, bat)].map((x) => x.n)
    for (let p = 1; p <= 3; p++) await m.luuTrang(c, ng, batchId, p, { round: 1, flagged: dau.filter((n) => Math.ceil(n / 30) === p), seen: [] })
    return (await m.chotLo(c, ng, batchId, { round: 1 })).verdict
  })
}

test("NB5-AC-5 ngưỡng qua máy chủ, và các cách chốt sai bị từ chối", async () => {
  const { c, a, b, M } = await db()
  await gieo(c, "g5", 200)
  const KV = [["again", "pass", "pass", "pass"], ["again", "pass", "pass", "pass"], ["again", "again", "pass", "pass"], ["returned", "returned", "returned", "returned"]]
  for (const [sai, hang] of KV.entries()) for (const [i, k] of hang.entries()) assert.equal(await ketQua(c, M, "g5", sai, 4 + i), k, `sai ${sai}, bắt ${4 + i}`)
  assert.equal(await ketQua(c, M, "g5", 0, 0), "again")
  const boCai = await banSao([["caught: d.caught, round", "caught: d.seeded, round"]])
  assert.equal(await ketQua(c, boCai, "g5", 0, 0), "pass", "bỏ vế thẻ cài: chấp thuận khi người soát không bắt được lỗi, khác kỳ vọng «again»")
  const nguong4 = await banSao([], { [LUAT]: chep(LUAT, [["v.wrong >= 3", "v.wrong >= 4"]]) })
  assert.notEqual(await ketQua(c, nguong4, "g5", 3, 7), "returned", "ngưỡng 4 thì ca 3 dòng sai không còn bị trả")

  const goc = await bam(c), id = await moQua(a, "g5")
  assert.equal((await goi(a, "POST", [id, "approve"])).ma, 409, "chưa chốt")
  assert.equal((await goi(a, "POST", [id, "recheck"])).ma, 409, "chưa chốt thì chưa soát lại được")
  const thieu = await chotQua(a, id, 1)
  assert.deepEqual([thieu.ma, thieu.than.reason], [409, "thieu-trang"])
  await soat(a, id, 3, 7)
  assert.equal((await goi(a, "POST", [id, "close"], { round: 1, wrong: 0 })).ma, 409, "máy khách tự khai số")
  const hai = await Promise.all([chotQua(a, id, 1), chotQua(b, id, 1)])
  assert.deepEqual(hai.map((x) => x.ma).sort(), [200, 409], "hai người cùng chốt thì một được")
  const ct = await docQua(a, id)
  assert.deepEqual([ct.status, ct.result?.verdict, ct.result?.wrong, ct.result?.rows?.length], ["returned", "returned", 3, 10])
  assert.equal((await goi(a, "POST", [id, "approve"])).ma, 409, "đã trả")
  assert.equal((await goi(a, "PUT", [id, "pages", 1], { round: 1, flagged: [], seen: [] })).ma, 409, "đã chốt thì không sửa dấu")
  assert.deepEqual(await bam(c), goc, "lô bị trả không đổi tin, phát biểu, đề xuất, thẻ")
  assert.equal((await danhSach(a)).outside.find((x) => x.field === "bedrooms" && x.reason === "tung-o-lo-tra")?.count, 197, "197 dòng của lô trả, 3 dòng bị đánh sai kê riêng")
})

test("NB5-AC-5 lô 200: bắt thiếu thì soát lại 75 dòng khác, vòng hai đạt thì vòng một ghi bậc model", async () => {
  const { c, a } = await db()
  await gieo(c, "h5", 200)
  const id = await moQua(a, "h5"), goc = await bam(c), m1 = await soat(a, id, 2, 4)
  const r1 = await chotQua(a, id, 1)
  assert.deepEqual([r1.ma, r1.than], [200, { verdict: "again", wrong: 2, seeded: 7, caught: 4 }], "không nêu dòng sót")
  assert.equal((await docQua(a, id)).result?.rows, undefined)
  assert.equal((await goi(a, "POST", [id, "approve"])).ma, 409)
  assert.equal((await goi(a, "POST", [id, "recheck"])).ma, 200)
  assert.equal((await chotQua(a, id, 2)).ma, 409, "vòng hai chốt ngay thì thiếu trang")
  assert.equal((await goi(a, "PUT", [id, "pages", 1], { round: 1, flagged: [], seen: [] })).ma, 409, "tab cũ của vòng một")
  const m2 = await soat(a, id, 0, 7), tin1 = new Set(m1.dong.map((d) => d.offer_id))
  assert.deepEqual([m2.dong.filter((d) => !d.cai).length, m2.dong.some((d) => tin1.has(d.offer_id))], [75, false])
  assert.equal((await chotQua(a, id, 2)).than.verdict, "pass")
  assert.deepEqual(await bam(c), goc, "chưa chấp thuận thì chưa đổi gì")
  const d = await goi(a, "POST", [id, "approve"])
  assert.deepEqual([d.ma, d.than.written_fact, d.than.written_observed, d.than.left_wrong, d.than.skipped], [200, 75, 123, 2, []])
  const sai = m1.dong.filter((x) => !x.cai).slice(0, 2).map((x) => x.pid), vong1 = m1.dong.filter((x) => !x.cai).slice(2).map((x) => x.pid)
  const bac = async (ids: number[]) => (await c.query(`SELECT ep.status, fa.evidence_tier AS bac, count(*)::int AS n FROM enrichment_proposals ep LEFT JOIN field_assertions fa ON fa.evidence ->> 'proposal_id' = ep.id::text AND fa.retracted_at IS NULL WHERE ep.id = ANY ($1) GROUP BY 1, 2`, [ids])).rows
  assert.deepEqual(await bac(vong1), [{ status: "applied", bac: "observed", n: 73 }])
  assert.deepEqual(await bac(m2.dong.filter((x) => !x.cai).map((x) => x.pid)), [{ status: "applied", bac: "fact", n: 75 }])
  assert.deepEqual(await bac(sai), [{ status: "queued", bac: null, n: 2 }], "hai dòng bị đánh Sai ở vòng một còn chờ")
  assert.deepEqual((await c.query("SELECT DISTINCT reason FROM enrichment_batch_eligibility('bedrooms') WHERE proposal_id = ANY ($1)", [sai])).rows, [{ reason: "tung-bi-danh-sai" }])
})

/** Lô 100, vòng một bắt thiếu, vòng hai đạt, chấp thuận: số dòng vòng một được ghi. Phép so dùng cho cả bản sửa sai. */
async function lo100(c: C, m: M, ban: string) {
  const ng = { id: "u", actor: "user:u" }, { batchId } = await m.moLo(c, ng, "bedrooms", ban)
  const mot = async (round: number, bat: boolean) => {
    const ct = await m.chiTietLo(c, batchId), d = await dongThat(c, batchId, round)
    for (let p = 1; p <= ct.pages; p++) await m.luuTrang(c, ng, batchId, p, { round, flagged: bat ? d.filter((x) => x.cai && Math.ceil(x.n / 30) === p).map((x) => x.n) : [], seen: [] })
    return { d, k: await m.chotLo(c, ng, batchId, { round }) }
  }
  const v1 = await mot(1, false)
  await m.soatLai(c, ng, batchId)
  const v2 = await mot(2, true)
  assert.equal(v2.k.verdict, "pass")
  await m.chapThuanLo(c, ng, batchId)
  const ghi = new Set((await c.query("SELECT proposal_id::int AS p FROM enrichment_batch_rows WHERE batch_id = $1 AND result IN ('fact', 'model')", [batchId])).rows.map((r) => r.p))
  assert.deepEqual(v1.d.filter((x) => !x.cai && ghi.has(x.pid)), [], "ghi dòng của vòng soát hụt")
  return { v2: v2.d.filter((x) => !x.cai).map((x) => x.pid), ghi, batchId }
}

test("NB5-AC-5 lô 100 và lô 8: chỉ ghi dòng vừa soát, phần còn lại về duyệt từng thẻ", async () => {
  const { c, a, M } = await db()
  await gieo(c, "t5", 100)
  await assert.rejects(thu(c, async () => lo100(c, await banSao([["chon.mau.length < SAMPLE_SIZE, chon.mau.length", "false, chon.mau.length"]]), "t5")), /ghi dòng của vòng soát hụt|again|returned/)
  // 100 đề xuất, mẫu 75, 7 nguồn: còn 18 dòng mới, trong đó 2 làm nguồn cho vòng hai vì không có nguồn ngoài.
  const { v2, ghi } = await thu(c, async () => {
    const x = await lo100(c, M, "t5")
    assert.deepEqual((await c.query("SELECT reason, count(*)::int AS n FROM enrichment_batch_eligibility('bedrooms') WHERE offer_id LIKE 't5-%' GROUP BY 1")).rows, [{ reason: "da-soat-khong-ghi", n: 84 }], "phần còn lại không vào lô mới nào cùng bản đọc")
    return x
  })
  assert.deepEqual([v2.length, [...ghi].sort((x, y) => x - y)], [16, [...v2].sort((x, y) => x - y)])
  // Vòng hai vẫn thiếu thì lô bị trả, không đổi gì.
  const goc = await bam(c), id = await moQua(a, "t5")
  await soat(a, id, 0, 0); assert.equal((await chotQua(a, id, 1)).than.verdict, "again")
  assert.equal((await goi(a, "POST", [id, "recheck"])).ma, 200)
  await soat(a, id, 0, 0)
  const r2 = await chotQua(a, id, 2)
  assert.deepEqual([r2.than.verdict, r2.than.rows], ["returned", undefined])
  assert.deepEqual(await bam(c), goc)
  // Lô 8 soát hết: bắt 0/1 thì về duyệt từng thẻ; bắt 1/1 với 3 dòng sai thì ghi 5 dòng.
  for (const [ban, sai, bat, kv] of [["p5", 0, 0, "returned"], ["q5", 3, 1, "pass"], ["r5", 3, 0, "returned"]] as const) {
    await gieo(c, ban, 8, { ngoai: 2 })
    const g = await bam(c), m = await moQua(a, ban)
    await soat(a, m, sai, bat)
    assert.equal((await chotQua(a, m, 1)).than.verdict, kv)
    if (kv === "returned") {
      assert.deepEqual(await bam(c), g)
      const dong = (await docQua(a, m)).result?.rows ?? []
      assert.deepEqual([dong.length, dong.filter((x) => x.kind === "missed").length], [sai, 0], "trả vì bắt thiếu thì không nói dòng nào là thẻ cài bị sót")
      continue
    }
    assert.deepEqual([(await goi(a, "POST", [m, "approve"])).ma, await kq(c, m)], [200, { fact: 5, wrong: 3 }])
  }
  // Còn đúng số dòng của mẫu, không nguồn nào cho vòng hai: soát lại thì lô bị trả.
  await gieo(c, "u5", 82)
  const het = await moQua(a, "u5")
  await soat(a, het, 0, 0); await chotQua(a, het, 1)
  const rc = await goi(a, "POST", [het, "recheck"])
  assert.deepEqual([rc.ma, rc.than.status, (await docQua(a, het)).status], [200, "returned", "returned"])
})

// ---- E7 ----
const soNhatKy = async (c: C, id: string) => (await c.query("SELECT action, actor, detail FROM ops_audit WHERE action LIKE 'review.batch.%' AND detail ->> 'lo' = $1 ORDER BY at, action", [id])).rows as { action: string; actor: string; detail: Record<string, unknown> }[]
const KHOA_SO = ["autonomy_level", "caught", "closed_at", "field", "lo", "models", "opened_at", "prompt_version", "round", "sample_size", "seeded", "wrong"]

test("NB5-AC-7 mỗi thao tác một dòng nhật ký cùng giao dịch, số «Đã quyết hôm nay» chỉ tính thẻ người đã soát", async () => {
  const { c, a, b, M } = await db()
  await gieo(c, "s7", 100, { haiO: 10 })
  const { loadDauTrang } = await import("../src/lib/ops/review-dau-trang")
  const { CONG_NGUOI_SQL, THE_NGUOI_QUYET_SQL } = (await import(pathToFileURL(path.join(APP, "../scripts/bao-cao-ngay.mjs")).href)) as { CONG_NGUOI_SQL: string; THE_NGUOI_QUYET_SQL: string }
  assert.equal((await import("../src/lib/ops/review-dau-trang")).THE_NGUOI_QUYET_SQL, THE_NGUOI_QUYET_SQL, "hai câu phải giống nhau từng ký tự")
  const so = async () => [(await loadDauTrang(c as unknown as pg.Pool))!.homNay, (await hoi(c, CONG_NGUOI_SQL)).quyet as number]

  const id = await moQua(a, "s7")
  await moQua(b, "s7") // mở lại lô đang chờ: không thêm dòng
  const { dong } = await soat(a, id, 2, 7)
  assert.equal((await chotQua(b, id, 1)).than.verdict, "pass")
  const truoc = await so()
  // Hỏng câu ghi nhật ký thì cả thao tác lùi.
  await c.query(`CREATE FUNCTION nb5_hong() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action LIKE 'review.batch.%' THEN RAISE EXCEPTION 'nhật ký hỏng'; END IF; RETURN NEW; END $$`)
  await c.query("CREATE TRIGGER nb5_hong BEFORE INSERT ON ops_audit FOR EACH ROW EXECUTE FUNCTION nb5_hong()")
  const goc = [await bam(c), await hoi(c, "SELECT md5(string_agg(to_jsonb(x)::text, '|' ORDER BY batch_id)) AS lo FROM enrichment_batches x")]
  assert.equal((await goi(a, "POST", [id, "approve"])).ma, 500)
  await gieo(c, "z7", 1, { ngoai: 1 })
  assert.equal((await goi(a, "POST", [], { field: "bedrooms", promptVersion: "z7" })).ma, 500)
  await c.query("DELETE FROM review_queue WHERE item_id LIKE 'enrich:z7-%'"); await c.query("DELETE FROM enrichment_proposals WHERE offer_id LIKE 'z7-%'")
  await c.query("DELETE FROM sale_offer_records WHERE offer_id LIKE 'z7-%'")
  assert.deepEqual([await bam(c), await hoi(c, "SELECT md5(string_agg(to_jsonb(x)::text, '|' ORDER BY batch_id)) AS lo FROM enrichment_batches x")], goc, "nhật ký hỏng mà thao tác vẫn ghi")
  await c.query("DROP TRIGGER nb5_hong ON ops_audit"); await c.query("DROP FUNCTION nb5_hong()")

  const d = await goi(a, "POST", [id, "approve"])
  assert.deepEqual([d.ma, d.than.written_fact, d.than.written_observed, d.than.left_wrong], [200, 73, 25, 2])
  const haiO = new Set(Array.from({ length: 10 }, (_, i) => `s7-${i + 1}`)), that = dong.filter((x) => !x.cai)
  const tinh = that.slice(2).filter((x) => !haiO.has(x.offer_id)).length // thẻ có dòng người đã soát, đã đóng
  assert.deepEqual((await so()).map((x, i) => x - truoc[i]), [tinh, tinh], "số đã quyết chỉ tăng bằng thẻ người đã soát và đã đóng")
  assert.equal((await hoi(c, "SELECT count(*)::int AS n FROM review_queue WHERE item_id LIKE 'enrich:s7-%' AND status = 'approved'")).n, 98 - [...haiO].filter((o) => !that.slice(0, 2).some((x) => x.offer_id === o)).length)

  assert.equal((await goi(b, "POST", [id, "withdraw"], { kind: "other", note: "thử rút" })).ma, 200)
  const lan2 = await goi(b, "POST", [id, "withdraw"], { kind: "other", note: "rút nữa" })
  assert.deepEqual([lan2.ma, lan2.than.already], [200, true])
  for (const than of [{}, { kind: "khac", note: "x" }, { kind: "other", note: "  " }]) assert.equal((await goi(b, "POST", [id, "withdraw"], than)).ma, 400)
  const nk = await soNhatKy(c, id)
  assert.deepEqual(nk.map((x) => [x.action.slice(13), x.actor]), [["open", `user:${a.id}`], ["close", `user:${b.id}`], ["approve", `user:${a.id}`], ["withdraw", `user:${b.id}`], ["withdraw", `user:${b.id}`]])
  for (const x of nk) for (const k of KHOA_SO) assert.ok(k in x.detail, `${x.action} thiếu ${k}`)
  const { opened_at, closed_at, ...chot } = nk[1].detail
  assert.ok(opened_at && closed_at)
  assert.deepEqual(chot, { lo: id, field: "bedrooms", round: 1, sample_size: 75, seeded: 7, wrong: 2, caught: 7, models: ["m1", "m2"], prompt_version: "s7", autonomy_level: 2, verdict: "pass" })

  // Trả và soát lại cũng đúng một dòng. Bản bỏ câu ghi nhật ký lúc mở phải đỏ.
  await gieo(c, "r7", 200)
  const lai = await moQua(a, "r7")
  await soat(a, lai, 0, 0); await chotQua(a, lai, 1); await goi(a, "POST", [lai, "recheck"]); await soat(a, lai, 3, 0); await chotQua(a, lai, 2)
  assert.deepEqual((await soNhatKy(c, lai)).map((x) => [x.action.slice(13), x.detail.round]), [["open", 1], ["close", 1], ["recheck", 2], ["return", 2]])
  await gieo(c, "e7", 1, { ngoai: 1 })
  const demMo = (m: M) => thu(c, async () => (await soNhatKy(c, (await m.moLo(c, { id: "u", actor: "user:u" }, "bedrooms", "e7")).batchId)).length)
  assert.deepEqual([await demMo(M), await demMo(await banSao([[`await ghiSo(c, nguoi, "open", batchId, { size: moi.length })`, ""]]))], [1, 0])
})

// ---- E10 ----
const cacRoute = () => (readdirSync(path.join(APP, R), { recursive: true }) as string[]).filter((f) => path.basename(f) === "route.ts").map((f) => `${R}/${f}`).sort()
const PHAI_CO = ["route.ts", "[id]/route.ts", "[id]/rows/[n]/post/route.ts", "[id]/pages/[page]/route.ts", "[id]/close/route.ts", "[id]/recheck/route.ts", "[id]/approve/route.ts", "[id]/withdraw/route.ts"]
const duongCua = (tep: string, id: string) => tep.slice(R.length + 1).replace(/\/?route\.ts$/, "").replace("[id]", id).replace("[n]", "1").replace("[page]", "1").split("/").filter(Boolean)

/** Gọi mọi phương thức của một route bằng người không đủ quyền; trả các chỗ lọt. */
async function lot(tep: string, id: string, url?: string): Promise<string[]> {
  const { xem } = await db(), ra: string[] = []
  const mod = (await import(url ?? pathToFileURL(path.join(APP, tep)).href)) as Record<string, unknown>
  for (const m of ["GET", "POST", "PUT", "PATCH", "DELETE"].filter((x) => typeof mod[x] === "function")) {
    for (const [ten, u, dau, kv] of [["chưa đăng nhập", null, {}, 401], ["Xem", xem, {}, 403], ["bearer", null, { authorization: "Bearer nb5-the-may" }, 403]] as const) {
      const r = await goi(u, m, duongCua(tep, id), m === "GET" ? undefined : {}, dau, url)
      if (r.ma !== kv || /Bài thử|ngủ/.test(r.chu)) ra.push(`${tep} ${m} ${ten}: ${r.ma}`)
    }
  }
  return ra
}

test("NB5-AC-10 mọi đường chỉ cho phiên Vận hành, và chỉ ở máy thu", async () => {
  const { c, a } = await db()
  await gieo(c, "x10", 8, { ngoai: 2 })
  const id = await moQua(a, "x10"), tep = cacRoute()
  assert.deepEqual(PHAI_CO.filter((f) => !tep.includes(`${R}/${f}`)), [], "thiếu đường")
  for (const t of tep) assert.deepEqual(await lot(t, id), [])
  assert.match((await goi(a, "GET", [id])).chu, /Bài thử/, "Vận hành thì đọc được bài")
  for (const t of tep) {
    const src = readFileSync(path.join(APP, t), "utf8"), chan = "  if (!q.ok) return q.res\n"
    assert.ok(src.includes(chan), t)
    const dau = src.indexOf(chan), ngan = src.slice(Math.max(0, dau - 120), dau + chan.length) // đoạn đầu tệp nên chỉ khớp một chỗ
    const loi = await lot(t, id, chep(t, [[ngan, ngan.replace(chan, "")]]))
    assert.ok(loi.some((x) => x.startsWith(t)), `bỏ kiemQuyen ở ${t} mà phép đo vẫn xanh`)
  }
  // DB không có review_queue (cloud): trang hiện thông báo có sẵn, không ném.
  const { ReviewContent } = await import("../src/components/ops/review-content")
  const { renderToStaticMarkup } = await import("react-dom/server")
  await c.query("ALTER TABLE review_queue RENAME TO review_queue_cat")
  try {
    const html = renderToStaticMarkup(await ReviewContent({ user: { id: a.id, email: a.email, role: "ops" } as never, category: "fill", view: "batches" }))
    assert.match(html, /Hàng duyệt chỉ có ở máy thu/)
  } finally { await c.query("ALTER TABLE review_queue_cat RENAME TO review_queue") }
  process.env.VERCEL = "1"
  try {
    for (const t of tep) {
      const mod = (await import(pathToFileURL(path.join(APP, t)).href)) as Record<string, unknown>
      for (const m of ["GET", "POST", "PUT"].filter((x) => typeof mod[x] === "function")) assert.equal((await goi(a, m, duongCua(t, id), m === "GET" ? undefined : {})).ma, 503, `${t} ${m} trên cloud`)
    }
  } finally { delete process.env.VERCEL }
})

// ---- C5: rút do sai đóng ô cho cả lô đã đạt của phiên bản khác. Chạy sau cùng: ô số phòng ngủ đóng từ đây. ----
test("NB5-AC-2 rút do sai thì ô đóng: lô đã đạt khác không chấp thuận được, không mở lô mới", async () => {
  const { c, a } = await db()
  await gieo(c, "ya", 8, { ngoai: 2 }); await gieo(c, "yb", 8, { ngoai: 2 }); await gieo(c, "yc", 8, { ngoai: 2 })
  const [mot, hai] = [await moQua(a, "ya"), await moQua(a, "yb")]
  for (const id of [mot, hai]) { await soat(a, id, 0, 1); assert.equal((await chotQua(a, id, 1)).than.verdict, "pass") }
  assert.equal((await goi(a, "POST", [mot, "withdraw"], { kind: "wrong", note: "x" })).ma, 409, "chưa chấp thuận thì không rút")
  assert.equal((await goi(a, "POST", [mot, "approve"])).ma, 200)
  const r = await goi(a, "POST", [mot, "withdraw"], { kind: "wrong", note: "đọc sai hàng loạt" })
  assert.deepEqual([r.ma, r.than.restored, r.than.kept], [200, 8, []])
  for (const x of [await goi(a, "POST", [hai, "approve"]), await goi(a, "POST", [], { field: "bedrooms", promptVersion: "yc" })]) assert.deepEqual([x.ma, x.than.reason], [409, "rut-do-sai"])
  const ds = await danhSach(a)
  assert.ok(ds.outside.some((x) => x.field === "bedrooms" && x.reason === "rut-do-sai" && x.count >= 16))
  assert.deepEqual(ds.open.filter((o) => o.count > 0), [], "không lô nào của ô còn mở được")
  const cu = ds.decided.find((x) => x.batchId === mot)
  assert.deepEqual([cu?.status, cu?.written, cu?.sample, cu?.caught], ["withdrawn", 8, 8, 1])
})
