// NB2 xuat-xu-nhan-lop-cho, ca «NB2-AC-1» tới «NB2-AC-4» (E1–E4): ai lưu nhãn, nháp nào, model nào, nấc nào; lô nhãn máy chờ người chấp thuận.
// Chạy qua `bash _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh AC-n`. DB trắng dựng từ db/migrations (khuôn gia-tot-du-an-fixture), route thật, phiên
// thật. Chữ bài và tên nguồn là bịa; kỳ vọng viết tay; mỗi ca có bản sao mã sửa đúng một chỗ phải làm chính phép so của ca đỏ.
import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import path from "node:path"
import { after, test } from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"
import { inspect } from "node:util"
import { JSDOM } from "jsdom"
import pg from "pg"
import type { ReactNode } from "react"

import { manHienNhap, tachKhoaNhap } from "../src/lib/labels-cuon-chieu"
import { LABEL_FIELDS, LABEL_FIELDS_NHOM, luotRutGon, NHAP_DA_DOI, type RawLabels } from "../src/lib/labels-normalize"
import type { TinGan } from "../src/lib/labels-queries"
import { taoNguoi } from "./helpers/phien-thu"

const APP = path.join(import.meta.dirname, "..")
const GOC = path.join(APP, "..")
const LQ = "src/lib/labels-queries.ts", ROUTE = "src/app/api/v1/ops/labels/route.ts"
const LB = "src/lib/labels-batches.ts", KY = "src/lib/autonomy-levels.ts", LENH = "scripts/nop-lo-nhan.ts", ROUTE_LO = "src/app/api/v1/ops/labels/batches/[batchId]/route.ts", ROUTE_NOP = "src/app/api/v1/ops/labels/batches/route.ts"
const TEN_BIA = "Zorvabai"

// ---- bản chép có đột biến ----
const CHEP = path.join(APP, ".next", "cache", `nb2-${process.pid}`)
let soBan = 0
/** Chép một tệp của app, đổi các đoạn nêu trong `doi`; import trỏ về tệp thật, trừ tệp có trong `thay` (đường tương đối app → URL bản chép). */
function chep(rel: string, doi: [string, string][] = [], thay: Record<string, string> = {}): string {
  let src = readFileSync(path.join(APP, rel), "utf8")
  for (const [tu, thanh] of doi) {
    assert.equal(src.split(tu).length, 2, `đột biến phải áp đúng một chỗ ở ${rel}: ${tu}`)
    src = src.replace(tu, () => thanh)
  }
  src = src.replace(/(from |import\()"([^"]+)"/g, (goc, dau: string, t: string) => {
    if (!t.startsWith(".") && !t.startsWith("@/")) return goc
    const g = t.startsWith("@/") ? path.join(APP, "src", t.slice(2)) : path.join(path.dirname(path.join(APP, rel)), t)
    const f = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].map((x) => g + x).find((x) => existsSync(x) && statSync(x).isFile())
    assert.ok(f, `không giải được import ${t} ở ${rel}`)
    return `${dau}"${thay[path.relative(APP, f)] ?? pathToFileURL(f).href}"`
  })
  mkdirSync(CHEP, { recursive: true })
  const f = path.join(CHEP, `ban-${++soBan}${path.extname(rel)}`)
  writeFileSync(f, src)
  return pathToFileURL(f).href
}

// ---- DB, dựng ở ca đầu cần tới ----
type Nguoi = { id: string; email: string; cookie: string }
type Khung = { dungMau: () => Promise<void>; dbCa: () => Promise<pg.Client>; donHet: () => Promise<void> }
type DbThu = { MAY_CHU: string }
type Db = { c: pg.Client; pool: pg.Pool; ten: string; u1: Nguoi; u2: Nguoi; xem: Nguoi; thu: DbThu }
let khung: Khung | null = null
let dang: Promise<Db> | null = null
const db = () => (dang ??= (async () => {
  khung = (await import(pathToFileURL(path.join(APP, "../pipeline/scripts/gia-tot-du-an-fixture.itest.mjs")).href)) as Khung
  const thu = (await import(pathToFileURL(path.join(APP, "../pipeline/scripts/db-thu-dbv.mjs")).href)) as DbThu
  await khung.dungMau()
  const c = await khung.dbCa()
  const ten = String((await c.query("SELECT current_database() AS db")).rows[0].db)
  process.env.DATABASE_URL = `${thu.MAY_CHU}/${ten}` // pool của app đọc lúc import: mọi import mã app đọc DB đều ở sau dòng này
  delete process.env.VERCEL
  const pool = (await import("../src/lib/db")).pool as unknown as pg.Pool
  await c.query("UPDATE source_registry SET real_name = NULL, source_ids = '{}', match_whole = false")
  await c.query("INSERT INTO source_registry (code, label_vi, real_name) VALUES ('S71', 'Nguồn thử', $1)", [TEN_BIA])
  await c.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('nb2-snap', 'vn', 'nb2-thu', '{}')")
  return { c, pool, ten, thu, u1: await taoNguoi(c, "ops"), u2: await taoNguoi(c, "ops"), xem: await taoNguoi(c, "viewer") }
})())
after(async () => {
  rmSync(CHEP, { recursive: true, force: true })
  if (!dang) return
  await (await dang.catch(() => null))?.pool.end().catch(() => {})
  await khung?.donHet()
})

const CHU_BAI = "Bán căn 05 toà QA1, diện tích 64 m2, giá 3,1 tỷ, 2PN"
let soThe = 0
/** Một thẻ mới kèm bài gốc của nó. */
async function the(lat: string, them: { stratum?: string | null; draft?: unknown; double_label?: boolean; ref?: string; text?: string } = {}): Promise<number> {
  const { c } = await db()
  const ref = them.ref ?? `nb2-${++soThe}`
  await c.query("INSERT INTO stg_zalo_posts (post_id, snapshot_id, group_name, text, posted_at, captured_at) VALUES ($1, 'nb2-snap', 'Nhóm thử', $2, now(), now())", [ref, them.text ?? CHU_BAI])
  const { rows } = await c.query(
    `INSERT INTO eval_label_items (lat, source_code, ref_id, text_hash, split, double_label, seed, stratum, draft) VALUES ($1, 'S03', $2, $2, 'test', $3, 'nb2', $4, $5) RETURNING item_id`,
    [lat, ref, them.double_label ?? false, them.stratum === undefined ? "g1" : them.stratum, them.draft ? JSON.stringify(them.draft) : null])
  return Number(rows[0].item_id)
}
/** Đánh dấu thẻ trùng tin với thẻ khác, như bước ghép của pipeline: màn không hiện thẻ ấy nữa. */
const anVi = async (id: number) => (await db()).c.query(`UPDATE eval_label_items SET ghep = '{"trung_voi": "nb2-the-khac"}' WHERE item_id = $1`, [id])
/** Nháp của một cách đọc, khuôn `eval_label_items.draft`. */
const nhap = (khoa: string, o: Record<string, string | null>) => ({ hien: khoa, o_nguoi: [], cach_doc: { [khoa]: { trang_thai: "co", o } } })

/** Lượt ghi hợp lệ của một thẻ: đủ ô theo khuôn mà route đòi ở thẻ ấy. */
function giaTri(lat: string, coNhom: boolean, them: RawLabels = {}): RawLabels {
  const rutGon = luotRutGon(lat, { building: { value: "qa1", unknown: false }, stack: { value: "05", unknown: false }, subzone: { value: "", unknown: true }, floor: { value: "", unknown: true } })
  if (["hai-khu-ghep-b", "hai-khu-truc", "do2-tin-can"].includes(lat)) return rutGon
  const o = coNhom ? LABEL_FIELDS_NHOM : LABEL_FIELDS
  return { ...Object.fromEntries(o.map((f) => [f, f === "multi_unit" ? { value: "no" } : { not_stated: true }])), ...them } as RawLabels
}

type Route = { GET: (r: Request) => Promise<Response>; POST: (r: Request) => Promise<Response> }
const routeThat = async () => (await db(), (await import("../src/app/api/v1/ops/labels/route")) as Route)
const post = (duong: string, than: unknown, dau: Record<string, string>) =>
  new Request(`http://localhost/api/v1/ops/${duong}`, { method: "POST", headers: { "content-type": "application/json", ...dau }, body: JSON.stringify(than) })
const luu = async (r: Route, u: Nguoi, than: Record<string, unknown>) => {
  const res = await r.POST(post("labels", than, { cookie: u.cookie }))
  return { ma: res.status, ...((await res.json()) as { error?: string; loi?: unknown }) }
}
const tinCua = async (r: Route, u: Nguoi, lat: string) =>
  ((await (await r.GET(new Request(`http://localhost/api/v1/ops/labels?lat=${lat}`, { headers: { cookie: u.cookie } }))).json()) as { tin: TinGan | null }).tin
const dongCua = async (itemId: number) => (await (await db()).c.query("SELECT * FROM eval_labels WHERE item_id = $1 ORDER BY field", [itemId])).rows
/** Khoá và nội dung nháp mà màn gửi kèm lượt lưu. */
const kem = (t: TinGan | null) => (t?.nhap ? { key: t.nhap.cachDoc, cells: t.nhap.o } : null)

// ---- AC-1 ----
test("NB2-AC-1 câu báo khi lượt lưu bị từ chối nói đúng việc màn làm", async () => {
  const { cauTinKe } = await import("../src/components/ops/labels/luu-nhan")
  assert.deepEqual([cauTinKe(NHAP_DA_DOI), cauTinKe("Tin này vừa có người gắn")], ["Nháp của tin này vừa đổi — đã mở lại tin, xem nháp mới rồi lưu", "Tin này vừa có người gắn — chuyển tin kế"])
})

const KHOA_GOP = "doc-gop:gateway:nha-thu/mau-9.5:dg3-v7"

test("NB2-AC-1 tách khoá nháp, và màn nào có hiện nháp", () => {
  assert.deepEqual(tachKhoaNhap(KHOA_GOP), { model: "nha-thu/mau-9.5", promptVersion: "dg3-v7" })
  for (const k of ["bo-doc-luat", "gn", "gan-can", "doc-gop", "doc-gop:khac:mau:v1", "doc-gop:gateway:mau", "doc-gop:gateway::v1", "doc-gop:gateway:mau:"]) {
    assert.deepEqual(tachKhoaNhap(k), { model: null, promptVersion: null }, k)
  }
  assert.deepEqual([manHienNhap("s03-cuon-chieu", false), manHienNhap("lat-nhom", true), manHienNhap("lat-nhom", false), manHienNhap("hai-khu-truc", false)], [true, true, false, false])
})

test("NB2-AC-1 lưu qua route: năm thẻ ra đúng người lưu, nấc, nguồn nháp, model, phiên bản", async () => {
  const { u1 } = await db()
  const O = { building: "qa1", stack: "05" }
  /** Thẻ → [lát, có nhóm, nháp trong DB, nấc, nguồn nháp, model, phiên bản]. Bảng viết tay. */
  const BANG: Record<string, [string, boolean, unknown, number, string | null, string | null, string | null]> = {
    "nháp đọc gộp": ["nb2-gop", true, nhap(KHOA_GOP, O), 1, KHOA_GOP, "nha-thu/mau-9.5", "dg3-v7"],
    "nháp bộ đọc luật": ["hai-khu-truc", true, nhap("bo-doc-luat", O), 1, "bo-doc-luat", null, null],
    "lát gắn mù mà DB có nháp": ["hai-khu-ghep-b", true, nhap(KHOA_GOP, O), 0, null, null, null],
    "không nháp": ["nb2-khong", true, null, 0, null, null, null],
    "nháp bị che hết": ["nb2-che", true, nhap(KHOA_GOP, { building: `Toà ${TEN_BIA}` }), 0, null, null, null],
    "lát cũ, biểu mẫu không hiện nháp": ["nb2-cu", false, nhap(KHOA_GOP, O), 0, null, null, null],
    "lát cuốn chiếu không nhóm": ["s03-cuon-chieu", false, nhap("bo-doc-luat", O), 1, "bo-doc-luat", null, null],
  }
  const kiem = async (r: Route, nhan: string) => {
    for (const [ten, [lat, coNhom, draft, nac, nguon, model, phienBan]] of Object.entries(BANG)) {
      const id = await the(lat, { stratum: coNhom ? "g1" : null, draft })
      const t = await tinCua(r, u1, lat)
      assert.equal(t?.itemId, id, `${nhan} · ${ten}: màn mở thẻ khác`)
      const kq = await luu(r, u1, { lat, item_id: id, values: giaTri(lat, coNhom), draft: nac === 1 ? kem(t) : null })
      assert.equal(kq.ma, 200, `${nhan} · ${ten}: ${kq.error ?? JSON.stringify(kq.loi)}`)
      const dong = await dongCua(id)
      assert.ok(dong.length >= 2, `${ten}: thiếu dòng nhãn`)
      for (const d of dong) {
        assert.deepEqual([d.autonomy_level, d.draft_source, d.model, d.prompt_version], [nac, nguon, model, phienBan], `${nhan} · ${ten}: nấc, nguồn nháp, model, phiên bản`)
        assert.deepEqual([d.saved_by, d.provenance_basis, d.reviewed_by, d.labeler_id, d.batch_id], ["human", "at_save", u1.id, u1.id, null], `${nhan} · ${ten}: người lưu`)
        assert.equal(d.reviewed_at.getTime(), d.labeled_at.getTime(), `${ten}: giờ duyệt phải là giờ lưu`)
      }
    }
  }
  await kiem(await routeThat(), "mã thật")
  const thang = chep(LQ, [["boONhapCoTen(nhapChoLat(lat, the.draft), await docSoTenBatBuoc(c))", "nhapTuDraft(the.draft)"], ["the.draft && manHienNhap(lat, the.co_nhom)", "the.draft"]])
  await assert.rejects(kiem(await import(chep(ROUTE, [], { [LQ]: thang })) as Route, "đọc thẳng cột nháp"), (e: Error) => /lát gắn mù mà DB có nháp/.test(e.message), "chiều đỏ không đỏ: đọc thẳng cột draft")
  const khong = chep(LQ, [["[itemId, userId, nhap ? 1 : 0, nhap?.cachDoc ?? null, model, promptVersion]", "[itemId, userId, 0, null, null, null]"]])
  await assert.rejects(kiem(await import(chep(ROUTE, [], { [LQ]: khong })) as Route, "luôn nấc 0"), /luôn nấc 0 · nháp đọc gộp: nấc/, "chiều đỏ không đỏ: luôn ghi nấc 0")
})

test("NB2-AC-1 nháp đổi khi thẻ đang mở thì 409, không ghi dòng nào; lưu không kèm nháp thì theo nháp trong DB", async () => {
  const { c, u1 } = await db()
  const r = await routeThat()
  const lat = "nb2-doi", O = { building: "qa1", stack: "05" }
  const id = await the(lat, { draft: nhap(KHOA_GOP, O) })
  const cu = kem(await tinCua(r, u1, lat))
  assert.deepEqual(cu, { key: KHOA_GOP, cells: O })
  const doi = (d: unknown) => c.query("UPDATE eval_label_items SET draft = $2 WHERE item_id = $1", [id, d ? JSON.stringify(d) : null])
  for (const [ten, moi] of [["khoá khác", nhap("bo-doc-luat", O)], ["giữ khoá, đổi giá trị", nhap(KHOA_GOP, { ...O, stack: "06" })], ["giữ khoá, thêm ô", nhap(KHOA_GOP, { ...O, floor: "12" })], ["mất nháp", null]] as const) {
    await doi(moi)
    const kq = await luu(r, u1, { lat, item_id: id, values: giaTri(lat, true), draft: cu })
    assert.deepEqual([kq.ma, kq.error, (await dongCua(id)).length], [409, NHAP_DA_DOI, 0], ten)
  }
  await doi(nhap(KHOA_GOP, O))
  assert.equal((await luu(r, u1, { lat, item_id: id, values: giaTri(lat, true), draft: null })).ma, 409, "màn không hiện nháp mà DB vừa có nháp")
  for (const hong of ["chuỗi", 5, { key: 1, cells: {} }, { key: "a" }, { key: "a", cells: { building: 3 } }]) {
    assert.equal((await luu(r, u1, { lat, item_id: id, values: giaTri(lat, true), draft: hong })).ma, 400, `draft sai khuôn: ${JSON.stringify(hong)}`)
  }
  assert.equal((await dongCua(id)).length, 0)
  assert.equal((await luu(r, u1, { lat, item_id: id, values: giaTri(lat, true) })).ma, 200)
  assert.deepEqual([...new Set((await dongCua(id)).map((d) => `${d.autonomy_level} ${d.draft_source}`))], [`1 ${KHOA_GOP}`])
})

test("NB2-AC-1 sổ tên không đọc được, hay DB đã lùi 188: thẻ không nháp vẫn lưu", async () => {
  const { c, u1 } = await db()
  const r = await routeThat()
  // qua kết nối pg, không qua psql trong container: job app của CI chỉ có máy chủ DB
  const apTep = (tep: string) => c.query(readFileSync(path.join(GOC, "db/migrations", tep), "utf8"))
  const luuMoi = async (lat: string) => {
    const id = await the(lat)
    const kq = await luu(r, u1, { lat, item_id: id, values: giaTri(lat, true), draft: null })
    return { ma: kq.ma, dong: await dongCua(id) }
  }
  await c.query("ALTER TABLE source_registry RENAME TO source_registry_an")
  try { assert.equal((await luuMoi("nb2-so-ten")).ma, 200) } finally { await c.query("ALTER TABLE source_registry_an RENAME TO source_registry") }
  await apTep("lui/lui-188.sql")
  const canh = console.warn
  const cau: string[] = []
  console.warn = (...a: unknown[]) => void cau.push(a.join(" "))
  try {
    const kq = await luuMoi("nb2-lui")
    assert.deepEqual([kq.ma, kq.dong.length, "saved_by" in kq.dong[0]], [200, LABEL_FIELDS_NHOM.length, false])
    assert.equal(cau.filter((x) => x.includes("188")).length, 1, "phải nói một dòng rằng DB chưa có cột xuất xứ")
  } finally {
    console.warn = canh
    await apTep("188_xuat_xu_nhan.sql")
  }
  const lai = await luuMoi("nb2-ap-lai")
  assert.deepEqual([lai.ma, lai.dong[0].saved_by], [200, "human"], "áp lại xong thì lượt kế ghi xuất xứ, không cần khởi động lại")
})

/** Dựng một biểu mẫu thật trong jsdom, bấm nút, trả thân đã gửi. */
async function thanDaGui(dung: () => Promise<ReactNode>, nut: string): Promise<Record<string, unknown>> {
  const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://localhost:3460/ops/labels", pretendToBeVisual: true })
  const w = dom.window
  w.Element.prototype.scrollIntoView = () => {}
  const gui: Record<string, unknown>[] = []
  const them: Record<string, unknown> = {
    window: w, self: w, document: w.document, HTMLElement: w.HTMLElement, HTMLInputElement: w.HTMLInputElement, HTMLTextAreaElement: w.HTMLTextAreaElement,
    Element: w.Element, Node: w.Node, navigator: w.navigator, IS_REACT_ACT_ENVIRONMENT: true, getComputedStyle: w.getComputedStyle.bind(w), MutationObserver: w.MutationObserver,
    requestAnimationFrame: (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 0), cancelAnimationFrame: (id: number) => clearTimeout(id),
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
    fetch: async (_u: string, init: RequestInit) => (gui.push(JSON.parse(String(init.body))), new Response('{"error":"thử"}', { status: 500 })),
  }
  const cu = Object.fromEntries(Object.keys(them).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]))
  for (const [k, value] of Object.entries(them)) Object.defineProperty(globalThis, k, { value, configurable: true, writable: true })
  try {
    const React = await import("react")
    Object.assign(globalThis, { React })
    const { createRoot } = await import("react-dom/client")
    const node = await dung()
    const root = createRoot(w.document.getElementById("root")!)
    await React.act(async () => root.render(node))
    const b = [...w.document.querySelectorAll("button")].find((x) => x.textContent?.trim() === nut)
    assert.ok(b, `không thấy nút ${nut}`)
    await React.act(async () => { b.click(); await new Promise((r) => setTimeout(r, 30)) })
    await React.act(async () => root.unmount())
  } finally {
    for (const [k, d] of Object.entries(cu)) {
      if (d) Object.defineProperty(globalThis, k, d)
      else delete (globalThis as Record<string, unknown>)[k]
    }
  }
  assert.equal(gui.length, 1, "bấm Lưu một lần phải gửi đúng một lượt")
  return gui[0]
}

test("NB2-AC-1 biểu mẫu thật gửi đúng nháp nó đang hiện, và gửi rỗng khi không hiện nháp", async () => {
  const tin = (lat: string, n: TinGan["nhap"]): TinGan => ({ itemId: 7, lat, doubleLabel: false, soNguoi: 0, text: CHU_BAI, anh: [], soLinkKhac: 0, ghep: null, groupName: "Nhóm thử", postedAt: null, nhap: n })
  const N = { cachDoc: "bo-doc-luat", o: { building: "qa1", stack: "05" } }
  const nhomRutGon = (lat: string, n: TinGan["nhap"]) => thanDaGui(async () => {
    const { LabelFormNhom } = await import("../src/components/ops/labels/label-form-nhom")
    return <LabelFormNhom lat={lat} tin={tin(lat, n)} hrefXem="/x" hrefTinKe="/k" diToi={() => {}} baoTin={() => {}} />
  }, "Lưu và sang bài kế")
  assert.deepEqual((await nhomRutGon("hai-khu-truc", N)).draft, { key: "bo-doc-luat", cells: { building: "qa1", stack: "05" } })
  assert.equal((await nhomRutGon("hai-khu-truc", null)).draft, null)
  assert.equal((await nhomRutGon("hai-khu-ghep-b", N)).draft, null, "lát gắn mù: màn không hiện nháp thì không nói là có")
  const cu = await thanDaGui(async () => {
    const { LabelForm } = await import("../src/components/ops/labels/label-form")
    return <LabelForm lat="nb2-cu" itemId={7} />
  }, "Lưu và sang tin kế")
  assert.equal(cu.draft, null)
  assert.ok("draft" in cu, "biểu mẫu chín trường phải nói rõ nó không hiện nháp")
})

// ---- lô nhãn máy (AC-2 tới AC-4) ----
type The = { item_id: number; values: RawLabels; reason?: string }
type Lo = { batch_id: string; lat: string; model: string; prompt_version: string; autonomy_level: number; items: The[] }
type Batches = typeof import("../src/lib/labels-batches")
type RouteLo = { POST: (r: Request, x: { params: Promise<{ batchId: string }> }) => Promise<Response> }
const MODEL = "nha-thu/mau-9.5", PB = "nop-v1"
const lo = (batch_id: string, lat: string, items: The[]): Lo => ({ batch_id, lat, model: MODEL, prompt_version: PB, autonomy_level: 2, items })

/** Danh sách ô đã ký dùng cho phép đo: bản giao đi là rỗng, nên ca nộp được phải chạy trên bản chép có danh sách này. */
const KY_THU = [
  ...["nb2-lo", "nb2-duyet", "nb2-rut", "s03-cuon-chieu"].flatMap((lat) => LABEL_FIELDS_NHOM.map((field) => ({ lat, field }))),
  ...LABEL_FIELDS_NHOM.filter((f) => f !== "building").map((field) => ({ lat: "nb2-thieu-ky", field })),
  ...["building", "stack", "floor"].map((field) => ({ lat: "do2-tin-can", field })),
]
let kyThu = ""
const banKy = () => (kyThu ||= chep(KY, [["[] = []", `[] = ${JSON.stringify(KY_THU)}`]]))
const loiLo = (doi: [string, string][] = []) => chep(LB, doi, { [KY]: banKy() })
let loiThu = ""
/** Từ NB6 hàm nộp đòi tên khoá máy và lệnh nộp đi qua cửa nộp bằng khoá. Các ca ở đây đo lớp chờ, nên dùng chung một tên và một khoá thử. */
const TEN_KHOA = "nb2-thu", KHOA_THU = `om_${"2".repeat(64)}`
const kemTen = (m: Batches) => ({ ...m, nopLo: (c: Parameters<Batches["nopLo"]>[0], v: Lo) => m.nopLo(c, v, TEN_KHOA) })
const batches = async () => (await db(), kemTen((await import((loiThu ||= loiLo()))) as Batches))
const chepLenh = () => chep(LENH, [], { [ROUTE_NOP]: chep(ROUTE_NOP, [], { [LB]: loiLo() }) })
const routeLo = async () => (await db(), (await import("../src/app/api/v1/ops/labels/batches/[batchId]/route")) as RouteLo)
const quyet = async (r: RouteLo, batchId: string, action: string, dau: Record<string, string>) => {
  const res = await r.POST(post(`labels/batches/${batchId}`, { action }, dau), { params: Promise.resolve({ batchId }) })
  return { ma: res.status, ...((await res.json()) as { error?: string; labeled?: number[]; skipped?: number[]; removed?: number }) }
}
const nop = async (v: Lo) => {
  const kq = await (await batches()).nopLo((await db()).c, v)
  assert.ok(kq.ok, `nộp ${v.batch_id}: ${JSON.stringify(kq)}`)
}
const dem = async (bang: string, dk = "true") => Number((await (await db()).c.query(`SELECT count(*) AS n FROM ${bang} WHERE ${dk}`)).rows[0].n)

/** Các ô máy điền ở một thẻ theo nhóm, và đúng thứ phải nằm trong bảng nhãn sau khi chấp thuận. Hai bảng viết tay, không suy từ mã. */
const LY_DO = "Nhóm chỉ rao căn hộ"
const DIEN: RawLabels = {
  building: { value: "QA1", basis: "chu_bai" }, area_m2: { value: "64", basis: "chu_bai" }, property_type: { value: "apartment", basis: "ngu_canh_nhom" },
  price_min_vnd: { value: "3,1", unit: "ty", basis: "chu_bai" }, price_max_vnd: { value: "3,1", unit: "ty", basis: "chu_bai" }, seller_phone: { value: "0912345678", basis: "anh" },
}
const RA: Record<string, [string, string | null]> = {
  building: ["qa1", "chu_bai"], area_m2: ["64", "chu_bai"], property_type: ["apartment", "ngu_canh_nhom"], price_min_vnd: ["3100000000", "chu_bai"],
  price_max_vnd: ["3100000000", "chu_bai"], seller_phone: ["+84912345678", "anh"], multi_unit: ["no", null],
}
const theDien = (lat: string, item_id: number): The => ({ item_id, values: giaTri(lat, true, DIEN), reason: LY_DO })
const theDo2 = (item_id: number): The => ({ item_id, values: { building: { value: "QA1" }, stack: { value: "05" }, floor: { not_stated: true } } })

const moDun = (rel: string) => import(pathToFileURL(path.join(GOC, rel)).href)

/** Chạy lệnh nộp thật (tiến trình riêng). `banChep` là bản chép có danh sách ô thử; vắng thì chạy đúng tệp giao đi. */
async function chayLenh(v: unknown, banChep?: string): Promise<{ ma: number; ra: string }> {
  const { ten, thu, c } = await db()
  mkdirSync(CHEP, { recursive: true })
  const tep = path.join(CHEP, `lo-${++soBan}.json`), tepKhoa = path.join(CHEP, "khoa-thu.token")
  writeFileSync(tep, JSON.stringify(v))
  writeFileSync(tepKhoa, `${KHOA_THU}\n`)
  await c.query("INSERT INTO machine_tokens (name, token_hash, scopes) VALUES ($1, encode(sha256(convert_to($2, 'UTF8')), 'hex'), '{labels:submit}') ON CONFLICT DO NOTHING", [TEN_KHOA, KHOA_THU])
  return new Promise((xong) => {
    execFile(process.execPath, ["--import", "tsx", banChep ? fileURLToPath(banChep) : LENH, "--tep", tep, "--khoa", tepKhoa], { cwd: APP, env: { ...process.env, DATABASE_URL: `${thu.MAY_CHU}/${ten}` } },
      (loi, out, err) => xong({ ma: loi ? Number(loi.code ?? 99) : 0, ra: out + err }))
  })
}

// ---- AC-2 ----
/** Tệp mã đọc bảng nhãn, viết tay ở S1 (hợp đồng, bảng §3 của thiết kế). */
const TEP_DOC = [
  "agent/scripts/doc-gop-3-model-s03.ts", "agent/src/enrich/doc-gop-s03/cham-lenh.ts", "agent/src/enrich/doc-gop-s03/the.ts", "app/src/lib/labels-luot-hai.ts", "app/src/lib/labels-queries.ts",
  "pipeline/do-hang-ngay.mjs", "pipeline/do-lan-dang.mjs", "pipeline/do-mot-can-nha.mjs", "pipeline/label-agreement.mjs", "pipeline/label-dong-bang.mjs", "pipeline/label-ghep.mjs",
  "pipeline/label-nhap-ghep.mjs", "pipeline/lib/do-lam-giau-db.mjs", "pipeline/lib/eval-classify.mjs", "pipeline/lib/label-cases.mjs", "pipeline/scripts/do-quy-uoc-nhom.mjs",
  "pipeline/scripts/ghep-tin-danh-muc-cham.mjs", "pipeline/scripts/ghep-tin-truc-can-cham.mjs", "pipeline/scripts/ghep-tin-truc-can-soat-nhan.mjs", "pipeline/scripts/tap-nhan-hai-khu-do.mjs",
  "pipeline/scripts/tap-nhan-hai-khu-ghi-thu.mjs", "pipeline/so-sanh-cach-doc.mjs", "scripts/bao-cao-ngay.mjs",
]
/** Tệp NB2 thêm chỗ đọc: xét người đã gắn lúc chấp thuận, ghi xuất xứ nhãn cũ, chấm theo xuất xứ. */
const TEP_NB2 = ["app/src/lib/labels-batches.ts", "pipeline/eval-classify.mjs", "pipeline/label-xuat-xu-ghi.mjs"]
/** NB5: số đo mở lô số WC, chỉ đọc nhãn không phải máy lưu; không đụng bảng chờ. */
const TEP_NB5 = ["agent/src/enrich/cham-bong/khong-neu.ts"]
const boChuThich = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1")
const docBangNhan = (s: string) => /\b(?:FROM|JOIN)\s+(?:public\.)?eval_labels\b/i.test(boChuThich(s).replace(/DELETE\s+FROM\s+eval_labels\b/gi, ""))

test("NB2-AC-2 quét mã: đúng các tệp đã liệt đọc bảng nhãn, không tệp nào trong 23 nhắc bảng chờ", () => {
  assert.equal(TEP_DOC.length, 23)
  const thay: string[] = []
  const di = (d: string) => {
    for (const e of readdirSync(path.join(GOC, d), { withFileTypes: true })) {
      const r = `${d}/${e.name}`
      if (e.isDirectory()) { if (!["node_modules", "tests", "dist", ".next"].includes(e.name)) di(r) }
      else if (e.isFile() && /\.(ts|tsx|mjs|cjs|js|sql|sh)$/.test(e.name) && !/\.i?test\.|fixture/.test(e.name) && docBangNhan(readFileSync(path.join(GOC, r), "utf8"))) thay.push(r)
    }
  }
  for (const d of ["agent/src", "agent/scripts", "app/src", "app/scripts", "pipeline", "scripts", "data-api/src", "collector/src", "tools"]) di(d)
  assert.deepEqual(thay.sort(), [...TEP_DOC, ...TEP_NB2, ...TEP_NB5].sort(), "danh sách tệp đọc bảng nhãn đã đổi: xét tệp ấy có đọc nhãn chờ không rồi mới thêm vào danh sách")
  for (const r of TEP_DOC) assert.ok(!/eval_label_(pending|batches)/.test(readFileSync(path.join(GOC, r), "utf8")), `${r} nhắc bảng chờ`)
  assert.deepEqual(["SELECT 1 FROM eval_labels l", "JOIN public.eval_labels USING (item_id)", "DELETE FROM eval_labels WHERE x", "// FROM eval_labels", "FROM eval_label_items"].map(docBangNhan), [true, true, false, false, false])
})

/** Ba lát mà 16 chỗ đọc nhìn vào, mỗi lát một lô 6 thẻ và ít nhất một thẻ người đã gắn. Trả các lô và cách đọc của từng tệp. */
async function dungChoDoc() {
  const { c, u1, u2 } = await db()
  const r = await routeThat()
  const NGAY = "2026-12-20", NHOM = "nb2-lo", CUON = "s03-cuon-chieu", DO2 = "do2-tin-can"
  const ghepTheo = (id: number) => c.query(`UPDATE eval_label_items SET ghep = jsonb_build_object('chu_ref', ref_id, 'anh_refs', jsonb_build_array(ref_id || '-anh'), 'so_chu_gan', 0, 'trung_voi', NULL) WHERE item_id = $1`, [id])
  const refCua = async (id: number) => String((await c.query("SELECT ref_id FROM eval_label_items WHERE item_id = $1", [id])).rows[0].ref_id)
  const tinS03 = async (id: number) => {
    const ref = await refCua(id)
    await c.query(`INSERT INTO sale_offer_records (offer_id, originating_system_key, kind, price_vnd, area_m2, first_seen, last_seen, post_ids, source, seller_phone, field_provenance)
                   VALUES ($1, $2, 'sale', 3100000000, 64, now(), now(), ARRAY[$2], 'S03', '+84912345678', '{"seller_phone": {"rule_id": "s03-qua-nguoi-dang"}}')`, [`offer_${ref}`, ref])
  }
  const luuNguoi = async (lat: string, id: number, them: Record<string, unknown>) => assert.equal((await luu(r, u2, { lat, item_id: id, ...them })).ma, 200, `người gắn thẻ ${id}`)

  // Lát theo nhóm: một thẻ người gắn, năm thẻ của lô, một thẻ ngoài lô trùng chữ với thẻ thứ sáu.
  const nguoi = await the(NHOM, { text: `${CHU_BAI} thẻ người` })
  await ghepTheo(nguoi); await tinS03(nguoi)
  await luuNguoi(NHOM, nguoi, { values: giaTri(NHOM, true, DIEN), reason: LY_DO })
  const nhom: number[] = []
  for (let i = 1; i <= 5; i++) nhom.push(await the(NHOM, { text: `${CHU_BAI} số ${i}` }))
  await the(NHOM, { text: `${CHU_BAI} trùng chữ` })
  nhom.push(await the(NHOM, { text: `${CHU_BAI} trùng chữ` }))
  await ghepTheo(nhom[0]); await tinS03(nhom[1])

  // Lát cuốn chiếu: `stratum` là ngày, mỗi bài có kết quả đọc của hai model.
  const cuon: number[] = []
  for (let i = 0; i <= 6; i++) {
    const id = await the(CUON, { stratum: NGAY, draft: nhap(`doc-gop:gateway:nha-thu/mau-1:${PB_DOC}`, { building: "qa1", area_m2: "64" }) })
    for (const m of ["mau-1", "mau-2"]) {
      await c.query(`INSERT INTO silver_labels (source_code, post_id, text_hash, model, prompt_version, listing_intent, json_ok, probabilities, run_id) VALUES ('S03', $1, 'h', $2, $3, 'offer', true, $4, 'nb2')`,
        [await refCua(id), `gateway:nha-thu/${m}`, PB_DOC, JSON.stringify({ nguon: "doc-gop", o: { building: { v: "qa1" }, area_m2: { v: m === "mau-1" ? "64" : "65" } } })])
    }
    if (i === 0) await luuNguoi(CUON, id, { values: giaTri(CUON, true, DIEN), reason: LY_DO })
    else cuon.push(id)
  }

  // Lát soát căn: ba ô toà, trục, tầng.
  const do2: number[] = []
  for (let i = 0; i <= 6; i++) {
    const id = await the(DO2, { stratum: NGAY, draft: { muc: "toa", offer_id: `offer_nb2_${i}`, cach_doc: { "gan-can": { trang_thai: "co", o: { building: "qa1" } } }, hien: "gan-can", o_nguoi: [] } })
    if (i === 0) await luuNguoi(DO2, id, { values: giaTri(DO2, true) })
    else do2.push(id)
  }

  const [agr, cases, dongBang, classify, lanDang, lamGiau, lamGiauDb, baoCao, nhapGhep, ghep, hangNgay, soSanhMod, motCan, theMod, cham, o] = await Promise.all([
    "pipeline/label-agreement.mjs", "pipeline/lib/label-cases.mjs", "pipeline/label-dong-bang.mjs", "pipeline/lib/eval-classify.mjs", "pipeline/do-lan-dang.mjs", "pipeline/lib/do-lam-giau.mjs",
    "pipeline/lib/do-lam-giau-db.mjs", "scripts/bao-cao-ngay.mjs", "pipeline/label-nhap-ghep.mjs", "pipeline/label-ghep.mjs", "pipeline/do-hang-ngay.mjs", "pipeline/so-sanh-cach-doc.mjs",
    "pipeline/do-mot-can-nha.mjs", "agent/src/enrich/doc-gop-s03/the.ts", "agent/src/enrich/doc-gop-s03/cham-lenh.ts", "agent/src/enrich/doc-gop-s03/o.ts",
  ].map(moDun))
  const lq = await import("../src/lib/labels-queries"), hai = await import("../src/lib/labels-luot-hai")
  const { ngayVn } = await moDun("pipeline/lib/do-hang-ngay.mjs")
  const luc = new Date(), homNay = ngayVn(luc.getTime())
  // Lệnh chấm đi qua Gateway giả: bảng chọn của kho, bỏ đường gọi thẳng nhà cung cấp.
  const cau = JSON.parse(readFileSync(path.join(GOC, "agent/config/doc-gop-s03.json"), "utf8"))
  for (const m of Object.values(cau.model) as { duong?: string }[]) delete m.duong
  mkdirSync(CHEP, { recursive: true })
  const cauHinh = path.join(CHEP, "doc-gop-s03.json")
  writeFileSync(cauHinh, JSON.stringify(cau))
  const { MockLanguageModelV4 } = await import(pathToFileURL(createRequire(path.join(GOC, "agent/package.json")).resolve("ai/test")).href)
  const traLoi = JSON.stringify(Object.fromEntries((o.FIELDS as string[]).map((f) => [f, f === "building" ? { v: "QA1", cc: "chu_bai", trich: "toà QA1" } : { v: null, cc: null, trich: "" }])))
  const taoModel = (modelId: string) => new MockLanguageModelV4({ modelId, doGenerate: async () => ({
    content: [{ type: "text", text: traLoi }], finishReason: { unified: "stop", raw: "stop" }, warnings: [], providerMetadata: { gateway: { cost: "0.002" } },
    usage: { inputTokens: { total: 50, noCache: 50, cacheRead: undefined, cacheWrite: undefined }, outputTokens: { total: 9, text: 9, reasoning: undefined } } }) })
  const raDongBang = mkdtempSync(path.join(tmpdir(), "nb2-db-"))

  /* eslint-disable @typescript-eslint/no-explicit-any -- đầu ra của mã .mjs không có kiểu */
  const DOC: Record<string, { doc: () => Promise<any>; coGi: (x: any) => boolean }> = {
    "app/src/lib/labels-queries.ts": { doc: async () => ({ tin: await lq.tinKe(u1.id, NHOM, c), tienDo: await lq.tienDo(u1.id, NHOM, c), nhom: await lq.nhomCuaLat(u1.id, NHOM, c), khop: await lq.dongThuan(NHOM, c) }), coGi: (x) => x.tin && x.tienDo.tong >= 8 && x.nhom.length === 1 && x.khop.length > 0 },
    "app/src/lib/labels-luot-hai.ts": { doc: async () => ({ cu: await hai.doiChieu(u2.id, nguoi, c), lo: await hai.doiChieu(u1.id, nhom[1], c), bang: await hai.bangTruongHop(NHOM, c) }), coGi: (x) => x.cu && x.bang[0].daGan >= 1 },
    "pipeline/label-dong-bang.mjs": { doc: async () => ({ ...(await dongBang.dongBangLat(c, { lat: NHOM, ra: raDongBang })), da_co: null }), coGi: (x) => x.sha256?.length === 64 },
    "pipeline/lib/eval-classify.mjs": { doc: () => classify.docNhanNguoi(c, { lat: NHOM, split: "test" }), coGi: (x) => inspect(x, { depth: null }).includes("qa1") },
    "pipeline/lib/label-cases.mjs": { doc: () => cases.xuatTruongHop(c, NHOM), coGi: (x) => x.nhom[0].gia_tri_ngu_canh.length >= 1 },
    "pipeline/label-agreement.mjs": { doc: () => agr.docDongThuan(c, NHOM), coGi: (x) => u2.id in x.phut_cong },
    "pipeline/do-lan-dang.mjs": { doc: () => lanDang.doLanDang(c), coGi: (x) => x.nhan.truoc.n >= 1 },
    "pipeline/lib/do-lam-giau-db.mjs": { doc: () => lamGiauDb.docNhanNgay(c, lamGiau.DUONG[0], homNay), coGi: (x) => x.length >= 1 },
    "scripts/bao-cao-ngay.mjs": { doc: () => baoCao.gom(c, { now: luc }), coGi: (x) => x.so.D2 >= 3 },
    "pipeline/label-nhap-ghep.mjs": { doc: () => nhapGhep.nhapLat(c, { lat: NHOM, tacTu: async () => ({}), thu: true }), coGi: (x) => x.bo_co_nguoi >= 1 },
    "pipeline/label-ghep.mjs": { doc: () => ghep.ghepLat(c, { lat: NHOM, thu: true }), coGi: (x) => x.an_them.length >= 1 },
    "agent/src/enrich/doc-gop-s03/the.ts": { doc: () => theMod.docTheTheoLat(c, NHOM, "test", { chiCoNhan: true }), coGi: (x) => x.length >= 1 },
    "agent/src/enrich/doc-gop-s03/cham-lenh.ts": {
      doc: async () => {
        const { tomTat } = await cham.chamLuot({ client: c, lat: NHOM, cauHinh, tranUsd: 1, taoModel, log: () => {} })
        return { ...tomTat, luc: null, giay_trung_vi: null }
      },
      coGi: (x) => x.so_the >= 1 && x.mau_so >= 1,
    },
    "pipeline/do-hang-ngay.mjs": { doc: () => hangNgay.docThe(c, NGAY), coGi: (x) => x.some((t: any) => t.nhan) },
    "pipeline/so-sanh-cach-doc.mjs": { doc: () => soSanhMod.soSanh(c, { cu: `doc-gop:gateway:nha-thu/mau-1:${PB_DOC}`, moi: `doc-gop:gateway:nha-thu/mau-2:${PB_DOC}`, ngay: NGAY, goiDocGop: async () => ({ goi: 0, cham_tran: false }), log: () => {} }), coGi: (x) => x.dong.detail.o.area_m2.n_cap >= 1 },
    "pipeline/do-mot-can-nha.mjs": { doc: () => motCan.docTheSoat(c), coGi: (x) => x.length >= 1 },
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
  const doc = async () => {
    const ra: Record<string, string> = {}
    for (const [tep, d] of Object.entries(DOC)) {
      const x = await d.doc()
      assert.ok(d.coGi(x), `${tep}: đầu ra rỗng, phép so không chứng được gì — ${inspect(x, { depth: 3 }).slice(0, 400)}`)
      ra[tep] = inspect(x, { depth: Infinity, maxArrayLength: null, maxStringLength: null, sorted: true })
    }
    return ra
  }
  const cacLo = (hau: string) => [lo(`nb2-lo-nhom${hau}`, NHOM, nhom.map((id) => theDien(NHOM, id))), lo(`nb2-lo-cuon${hau}`, CUON, cuon.map((id) => theDien(CUON, id))), lo(`nb2-lo-do2${hau}`, DO2, do2.map(theDo2))]
  return { doc, cacLo, soTep: Object.keys(DOC).length }
}
const PB_DOC = "dg3-v7"

test("NB2-AC-2 lô chờ không đổi chỗ đọc nhãn nào trong 16 tệp; nộp thẳng vào bảng nhãn thì cả 16 đổi", async () => {
  const { c, u1 } = await db()
  const { doc, cacLo, soTep } = await dungChoDoc()
  assert.equal(soTep, 16)
  const truoc = await doc(), soNhan = await dem("eval_labels")
  const lenh = chepLenh()
  for (const l of cacLo("")) {
    const kq = await chayLenh(l, lenh)
    assert.deepEqual([kq.ma, l.items.length, await dem("eval_label_pending", `batch_id = '${l.batch_id}'`)], [0, 6, l.lat === "do2-tin-can" ? 18 : 6 * LABEL_FIELDS_NHOM.length], kq.ra)
  }
  const sau = await doc()
  assert.equal(await dem("eval_labels"), soNhan, "nộp lô không được thêm dòng nhãn nào")
  for (const [tep, x] of Object.entries(truoc)) assert.equal(sau[tep], x, `${tep}: đầu ra đổi khi lô còn chờ`)

  // Chiều đỏ: bản sao nộp thẳng vào bảng nhãn. Tệp nào không đổi thì phép so ở trên không nhìn thấy nhãn mới.
  const B = await batches()
  for (const l of cacLo("")) assert.ok((await B.traLo(c, u1.id, l.batch_id)).ok)
  const thang = kemTen((await import(loiLo([["INSERT INTO eval_label_pending (batch_id, item_id, field, value, not_stated, basis) VALUES ($1, $2, $3, $4, $5, $6)",
    `INSERT INTO eval_labels (item_id, labeler_id, field, value, not_stated, basis) SELECT $2::bigint, '${u1.id}', $3::text, $4::text, $5::boolean, $6::text WHERE $1::text IS NOT NULL`]]))) as Batches)
  for (const l of cacLo("-thang")) assert.ok((await thang.nopLo(c, l)).ok)
  const doi = await doc()
  assert.deepEqual(Object.keys(truoc).filter((tep) => doi[tep] === truoc[tep]), [], "tệp không đổi đầu ra dù nhãn đã vào thẳng bảng nhãn: phép đo mù ở tệp ấy")
})

test("NB2-AC-2 mười một ca bị từ chối trọn, danh sách ô đã ký giao kèm là rỗng, nộp lại không nhân dòng", async () => {
  const lat = "nb2-duyet"
  const [a, b, x] = [await the(lat), await the(lat), await the(lat)]
  const tk = await the("nb2-thieu-ky")
  const lenh = chepLenh()
  const ba = () => Promise.all(["eval_label_batches", "eval_label_pending", "eval_label_pending_reasons"].map((t) => dem(t)))
  const dung = lo("nb2-goc", lat, [theDien(lat, a), theDien(lat, b)])
  const dau = await ba()
  const that = await chayLenh(dung)
  assert.deepEqual([that.ma, await ba()], [1, dau], that.ra)
  assert.match(that.ra, new RegExp(`Thẻ ${a}: ô chưa được ký nấc 2`), "danh sách giao kèm mã phải rỗng")

  assert.equal((await chayLenh(dung, lenh)).ma, 0)
  const goc = await ba()
  assert.deepEqual(goc, [dau[0] + 1, dau[1] + 2 * LABEL_FIELDS_NHOM.length, dau[2] + 2])
  const bo = (k: keyof Lo) => Object.fromEntries(Object.entries({ ...lo("nb2-sai", lat, [theDien(lat, x)]) }).filter(([f]) => f !== k))
  const nac = (n: number) => ({ ...lo("nb2-sai", lat, [theDien(lat, x)]), autonomy_level: n })
  const hong = theDien(lat, x)
  hong.values = { ...hong.values, kind: { value: "khong-co-trong-so", basis: "chu_bai" } }
  const CA: [string, unknown, RegExp][] = [
    ["thiếu mã lô", bo("batch_id"), /batch_id/], ["thiếu model", bo("model"), /model/], ["thiếu phiên bản", bo("prompt_version"), /prompt_version/], ["thiếu nấc", bo("autonomy_level"), /autonomy_level/],
    ["nấc 0", nac(0), /autonomy_level 0/], ["nấc 1", nac(1), /autonomy_level 1/], ["nấc 3", nac(3), /autonomy_level 3/], ["nấc 4", nac(4), /autonomy_level 4/],
    ["ô chưa ký", lo("nb2-sai", "nb2-thieu-ky", [theDien("nb2-thieu-ky", tk)]), new RegExp(`Thẻ ${tk}: ô chưa được ký nấc 2 ở lát nb2-thieu-ky: building$`, "m")],
    ["một thẻ sai", lo("nb2-sai", lat, [hong]), new RegExp(`Thẻ ${x}: kind`)],
    ["thẻ ở lô chờ khác", lo("nb2-sai", lat, [theDien(lat, x), theDien(lat, b)]), new RegExp(`Thẻ ${b}: đang ở lô chờ nb2-goc`)],
  ]
  assert.equal(CA.length, 11)
  const kq = await Promise.all(CA.map(([, v]) => chayLenh(v, lenh)))
  for (const [i, [ten, , mau]] of CA.entries()) {
    assert.equal(kq[i].ma, 1, `${ten}: ${kq[i].ra}`)
    assert.match(kq[i].ra, mau, ten)
  }
  assert.deepEqual(await ba(), goc, "ca bị từ chối không được để lại dòng nào")

  const lai = await chayLenh({ ...dung, items: [...dung.items].reverse() }, lenh)
  assert.equal(lai.ma, 0, lai.ra)
  assert.match(lai.ra, /0 dòng thêm, trạng thái pending/)
  const khac = theDien(lat, a)
  khac.values = { ...khac.values, bedrooms: { value: "2", basis: "chu_bai" } }
  const kh = await chayLenh({ ...dung, items: [khac, dung.items[1]] }, lenh)
  assert.equal(kh.ma, 1)
  assert.match(kh.ra, /đã có với nội dung khác/)
  assert.equal((await chayLenh("không phải lô", lenh)).ma, 2)
  assert.deepEqual(await ba(), goc)

  // Các lối sai còn lại của tệp nộp, gọi thẳng hàm.
  const anTrung = await the(lat)
  await anVi(anTrung)
  const { nopLo } = await batches(), { c } = await db()
  for (const [ten, v, mau] of [
    ["lặp thẻ", lo("nb2-sai", lat, [theDien(lat, x), theDien(lat, x)]), /có hai lần/], ["mã thẻ lẻ", lo("nb2-sai", lat, [theDien(lat, 1.5)]), /không hợp lệ/], ["lô rỗng", lo("nb2-sai", lat, []), /không có thẻ/],
    ["thẻ lát khác", lo("nb2-sai", lat, [theDien(lat, tk)]), /không thuộc lát/], ["ô lạ", lo("nb2-sai", lat, [{ ...theDien(lat, x), values: { ...theDien(lat, x).values, la: { value: "1" } } as RawLabels }]), /không nhận ô la/],
    ["thẻ ẩn vì trùng tin", lo("nb2-sai", lat, [theDien(lat, anTrung)]), /trùng tin với thẻ khác/], ["mã lô có dấu cách", lo("Lô 1", lat, [theDien(lat, x)]), /batch_id/],
  ] as [string, Lo, RegExp][]) {
    const k = await nopLo(c, v)
    assert.ok(!k.ok && mau.test(k.errors.join("\n")), `${ten}: ${JSON.stringify(k)}`)
  }
  assert.deepEqual(await ba(), goc)
})

// ---- AC-3 ----
const TOKEN = "nb2-ma-may-thu"
/** Bốn lối không được quyết lô: không đăng nhập, vai viewer, mã máy, bản cloud. Không lối nào được đổi dữ liệu. */
async function kiemQuyenLo(r: RouteLo, batchId: string, action: string, anh: () => Promise<unknown>) {
  const { u1, xem } = await db()
  const truoc = await anh()
  process.env.OPS_API_TOKEN = TOKEN
  try {
    assert.equal((await quyet(r, batchId, action, {})).ma, 401, `${action}: không đăng nhập`)
    assert.equal((await quyet(r, batchId, action, { cookie: xem.cookie })).ma, 403, `${action}: vai viewer`)
    assert.equal((await quyet(r, batchId, action, { authorization: `Bearer ${TOKEN}` })).ma, 403, `${action}: mã máy`)
    process.env.VERCEL = "1"
    assert.equal((await quyet(r, batchId, action, { cookie: u1.cookie })).ma, 503, `${action}: bản cloud`)
  } finally {
    delete process.env.VERCEL
    delete process.env.OPS_API_TOKEN
  }
  assert.deepEqual(await anh(), truoc, `${action}: lời gọi bị từ chối mà dữ liệu đổi`)
}
const anhLat = async (lat: string) => {
  const { c } = await db()
  const q = async (sql: string) => (await c.query(sql, [lat])).rows
  return {
    nhan: await q("SELECT l.* FROM eval_labels l JOIN eval_label_items i USING (item_id) WHERE i.lat = $1 ORDER BY l.item_id, l.labeler_id, l.field"),
    lyDo: await q("SELECT r.item_id::int AS item_id, r.labeler_id, r.reason FROM eval_label_reasons r JOIN eval_label_items i USING (item_id) WHERE i.lat = $1 ORDER BY 1, 2"),
    lo: await q("SELECT * FROM eval_label_batches WHERE lat = $1 ORDER BY batch_id"),
  }
}
const LAT_DUYET = "nb2-duyet"

test("NB2-AC-3 chấp thuận qua route: lô thành nhãn đúng xuất xứ, thẻ đã có người giữ nguyên", async () => {
  const { u1, u2 } = await db()
  const lat = LAT_DUYET, r = await routeThat(), rl = await routeLo()
  const [t1, t2, t3, daNguoi, hai, trung] = [await the(lat), await the(lat), await the(lat), await the(lat), await the(lat, { double_label: true }), await the(lat)]
  await nop(lo("nb2-duyet-1", lat, [t1, t2, t3, daNguoi, hai, trung].map((id) => theDien(lat, id))))
  assert.equal((await luu(r, u2, { lat, item_id: daNguoi, values: giaTri(lat, true) })).ma, 200)
  assert.equal((await luu(r, u1, { lat, item_id: hai, values: giaTri(lat, true) })).ma, 200)
  await anVi(trung)
  const { dongThuan } = await import("../src/lib/labels-queries")
  const giu = [await dongCua(daNguoi), await dongCua(hai)], khop = await dongThuan(lat, (await db()).c)
  await kiemQuyenLo(rl, "nb2-duyet-1", "approve", () => anhLat(lat))
  assert.deepEqual([(await quyet(rl, "nb2-khong-co", "approve", { cookie: u1.cookie })).ma, (await quyet(rl, "nb2-duyet-1", "toString", { cookie: u1.cookie })).ma], [404, 400])

  const kq = await quyet(rl, "nb2-duyet-1", "approve", { cookie: u1.cookie })
  assert.deepEqual([kq.ma, kq.labeled, kq.skipped], [200, [t1, t2, t3], [daNguoi, hai, trung]])
  assert.equal((await dongCua(trung)).length, 0, "thẻ vừa bị ẩn vì trùng tin không nhận nhãn")
  assert.deepEqual([await dongCua(daNguoi), await dongCua(hai)], giu, "nhãn người gắn trong lúc lô chờ phải còn nguyên")
  assert.deepEqual(await dongThuan(lat, (await db()).c), khop, "số khớp hai người không được đổi")
  const anh = await anhLat(lat)
  for (const id of [t1, t2, t3]) {
    const dong = await dongCua(id)
    assert.deepEqual(Object.fromEntries(dong.map((d) => [d.field, [d.value, d.not_stated, d.basis]])),
      Object.fromEntries(LABEL_FIELDS_NHOM.map((f) => [f, RA[f] ? [RA[f][0], false, RA[f][1]] : [null, true, null]])), `thẻ ${id}`)
    for (const d of dong) {
      assert.deepEqual([d.saved_by, d.model, d.prompt_version, d.autonomy_level, d.batch_id, d.reviewed_by, d.labeler_id, d.provenance_basis, d.draft_source],
        ["machine", MODEL, PB, 2, "nb2-duyet-1", u1.id, u1.id, "at_save", null])
      assert.ok(d.reviewed_at instanceof Date && Math.abs(Date.now() - d.reviewed_at.getTime()) < 600_000)
    }
    assert.deepEqual(anh.lyDo.filter((x) => x.item_id === id).map((x) => [x.labeler_id, x.reason]), [[u1.id, LY_DO]])
  }
  const l = anh.lo.find((x) => x.batch_id === "nb2-duyet-1")
  assert.deepEqual([l.status, l.decided_by, l.decided_at instanceof Date], ["approved", u1.id, true])
  assert.equal((await quyet(rl, "nb2-duyet-1", "approve", { cookie: u1.cookie })).ma, 409)

  // Bấm Lưu ở thẻ vừa có nhãn từ lô: màn phải báo ra, không được coi phần vừa sửa là đã lưu.
  const { guiNhan } = await import("../src/components/ops/labels/luu-nhan")
  const { DA_CO_NHAN_TU_LO } = await import("../src/lib/labels-queries")
  const qua = (u: Nguoi) => (async (_u: string, init: RequestInit) => r.POST(post("labels", JSON.parse(String(init.body)), { cookie: u.cookie }))) as unknown as typeof fetch
  const cuaTa = await guiNhan(qua(u1), { lat, item_id: t1, values: giaTri(lat, true), draft: null })
  assert.deepEqual(cuaTa, { kind: "da-co-nguoi", error: DA_CO_NHAN_TU_LO })
  assert.equal((await guiNhan(qua(u2), { lat, item_id: t1, values: giaTri(lat, true), draft: null })).kind, "da-co-nguoi")
})

/** Chờ tới khi đúng `n` kết nối của DB này đang đứng chờ khoá. */
async function choKhoa(n: number) {
  const { c } = await db()
  for (let i = 0; i < 400; i++) {
    const { rows } = await c.query("SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'")
    if (rows[0].n >= n) return
    await new Promise((x) => setTimeout(x, 25))
  }
  throw new Error(`không thấy ${n} kết nối chờ khoá`)
}

test("NB2-AC-3 hai lần chấp thuận cùng lúc chỉ một lần có hiệu lực; lỗi giữa chừng không để lại dòng nào", async () => {
  const { c, u1, ten, thu } = await db()
  const lat = LAT_DUYET, rl = await routeLo()
  const songSong = async (r: RouteLo, ma: string) => {
    const ids = [await the(lat), await the(lat), await the(lat)]
    await nop(lo(ma, lat, ids.map((id) => theDien(lat, id))))
    // Giữ khoá thẻ đầu bằng kết nối thứ ba để hai lời gọi chắc chắn chồng nhau.
    const giu = new pg.Client({ connectionString: `${thu.MAY_CHU}/${ten}` })
    await giu.connect()
    try {
      await giu.query("BEGIN")
      await giu.query("SELECT 1 FROM eval_label_items WHERE item_id = $1 FOR UPDATE", [ids[0]])
      const hai = Promise.all([1, 2].map(() => quyet(r, ma, "approve", { cookie: u1.cookie })))
      await choKhoa(2)
      await giu.query("ROLLBACK")
      assert.deepEqual((await hai).map((x) => x.ma).sort(), [200, 409], "hai lần chấp thuận cùng lúc: một 200, một 409")
    } finally { await giu.end() }
    assert.equal(await dem("eval_labels", `batch_id = '${ma}'`), 3 * LABEL_FIELDS_NHOM.length)
  }
  await songSong(rl, "nb2-song-song")
  const boKhoa = chep(LB, [["FROM eval_label_batches WHERE batch_id = $1 FOR UPDATE", "FROM eval_label_batches WHERE batch_id = $1"]])
  await assert.rejects(songSong((await import(chep(ROUTE_LO, [], { [LB]: boKhoa }))) as RouteLo, "nb2-bo-khoa"), /hai lần chấp thuận cùng lúc/, "chiều đỏ không đỏ: bỏ khoá dòng lô")

  const cayLoi = async (r: RouteLo, ma: string) => {
    const ids = [await the(lat), await the(lat), await the(lat)]
    await nop(lo(ma, lat, ids.map((id) => theDien(lat, id))))
    await c.query("CREATE OR REPLACE FUNCTION nb2_loi() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'nb2 cay loi'; END $$")
    await c.query(`CREATE TRIGGER nb2_loi BEFORE INSERT ON eval_labels FOR EACH ROW WHEN (NEW.item_id = ${ids[2]}) EXECUTE FUNCTION nb2_loi()`)
    try { await assert.rejects(quyet(r, ma, "approve", { cookie: u1.cookie }), /nb2 cay loi/) } finally { await c.query("DROP TRIGGER nb2_loi ON eval_labels") }
    assert.deepEqual([await dem("eval_labels", `batch_id = '${ma}'`), await dem("eval_label_batches", `batch_id = '${ma}' AND status = 'pending'`)], [0, 1], "lỗi ở thẻ thứ ba: 0 dòng nhãn, lô vẫn chờ")
    assert.equal((await quyet(r, ma, "approve", { cookie: u1.cookie })).ma, 200, "hết lỗi thì chấp thuận lại được")
  }
  await cayLoi(rl, "nb2-cay-loi")
  const tungThe = chep(LB, [["      labeled.push(id)\n", '      labeled.push(id)\n      await c.query("COMMIT")\n      await c.query("BEGIN")\n']])
  await assert.rejects(cayLoi((await import(chep(ROUTE_LO, [], { [LB]: tungThe }))) as RouteLo, "nb2-tung-the"), /lỗi ở thẻ thứ ba/, "chiều đỏ không đỏ: ghi từng thẻ một giao dịch")

  // Nộp lại và chấp thuận cùng một lô, song song: không khoá chéo nhau.
  const { nopLo } = await batches()
  for (let i = 0; i < 5; i++) {
    const v = lo(`nb2-cheo-${i}`, lat, [theDien(lat, await the(lat)), theDien(lat, await the(lat))])
    await nop(v)
    const [n, q] = await Promise.all([nopLo(c, v), quyet(rl, v.batch_id, "approve", { cookie: u1.cookie })])
    assert.deepEqual([n.ok, n.ok && n.added, q.ma], [true, 0, 200])
  }
})

// ---- AC-4 ----
test("NB2-AC-4 rút lô: đúng các dòng của lô rời bảng nhãn, còn dấu vết và dựng lại được", async () => {
  const { c, u1, u2 } = await db()
  const { dongBangLat } = await moDun("pipeline/label-dong-bang.mjs")
  const r = await routeThat(), rl = await routeLo(), lat = "nb2-rut"
  const boLo = (x: Record<string, unknown>, A: string) => x.batch_id !== A
  const kiem = async (rt: RouteLo, hau: string, quyen: boolean) => {
    const [a1, a2, aNguoi, b1, b2, h1, h2] = [await the(lat), await the(lat), await the(lat), await the(lat), await the(lat), await the(lat), await the(lat)]
    const A = `nb2-rut-a${hau}`, B = `nb2-rut-b${hau}`
    await nop(lo(A, lat, [a1, a2, aNguoi].map((id) => theDien(lat, id))))
    await nop(lo(B, lat, [b1, b2].map((id) => theDien(lat, id))))
    for (const [u, id] of [[u2, aNguoi], [u1, h1], [u2, h2]] as const) {
      assert.equal((await luu(r, u, { lat, item_id: id, values: giaTri(lat, true, DIEN), reason: "Lý do của người" })).ma, 200)
    }
    assert.deepEqual((await quyet(rt, A, "approve", { cookie: u1.cookie })).skipped, [aNguoi])
    assert.equal((await quyet(rt, B, "approve", { cookie: u1.cookie })).ma, 200)
    const ra = mkdtempSync(path.join(tmpdir(), "nb2-rut-"))
    await dongBangLat(c, { lat, ra })
    const tep = readdirSync(ra).map((f) => path.join(ra, f))
    assert.equal(tep.length, 1)
    const byte = readFileSync(tep[0]), truoc = await anhLat(lat)
    if (quyen) await kiemQuyenLo(rt, A, "withdraw", () => anhLat(lat))

    const kq = await quyet(rt, A, "withdraw", { cookie: u2.cookie })
    const sau = await anhLat(lat)
    assert.deepEqual(sau.nhan, truoc.nhan.filter((x) => boLo(x, A)), "rút lô phải bỏ đúng các dòng của lô, nhãn khác giữ nguyên")
    assert.deepEqual(sau.lyDo, truoc.lyDo.filter((x) => ![a1, a2].includes(x.item_id)), "lý do của người và của lô khác phải còn")
    assert.deepEqual([kq.ma, kq.removed], [200, 2 * LABEL_FIELDS_NHOM.length])
    const l = sau.lo.find((x) => x.batch_id === A), cu = truoc.lo.find((x) => x.batch_id === A)
    assert.deepEqual([l.status, l.withdrawn_by, l.withdrawn_at instanceof Date, l.decided_by, l.decided_at], ["withdrawn", u2.id, true, u1.id, cu.decided_at])
    assert.deepEqual(readFileSync(tep[0]), byte, "tệp đóng băng đã sinh phải giữ nguyên từng byte")

    // Bản chờ còn nguyên, đủ dựng lại từng dòng đã rời.
    assert.equal(await dem("eval_label_pending", `batch_id = '${A}'`), 3 * LABEL_FIELDS_NHOM.length)
    const cho = (await c.query(`SELECT item_id::int AS item_id, field, value, not_stated, basis, model, prompt_version, autonomy_level, decided_by, decided_at
      FROM eval_label_pending JOIN eval_label_batches USING (batch_id) WHERE batch_id = $1 AND item_id = ANY ($2) ORDER BY item_id, field`, [A, [a1, a2]])).rows
    const roi = truoc.nhan.filter((x) => !boLo(x, A))
    assert.deepEqual(cho.map((x) => [x.item_id, x.field, x.value, x.not_stated, x.basis, x.model, x.prompt_version, x.autonomy_level, x.decided_by, x.decided_at.getTime()]),
      roi.map((x) => [Number(x.item_id), x.field, x.value, x.not_stated, x.basis, x.model, x.prompt_version, x.autonomy_level, x.labeler_id, x.reviewed_at.getTime()]))
    assert.deepEqual((await c.query("SELECT item_id::int AS item_id, reason FROM eval_label_pending_reasons WHERE batch_id = $1 AND item_id = ANY ($2) ORDER BY 1", [A, [a1, a2]])).rows,
      truoc.lyDo.filter((x) => [a1, a2].includes(x.item_id)).map((x) => ({ item_id: x.item_id, reason: x.reason })))

    for (const viec of ["withdraw", "approve", "return"]) assert.equal((await quyet(rt, A, viec, { cookie: u1.cookie })).ma, 409, `lô đã rút: ${viec}`)
    assert.equal((await quyet(rt, B, "return", { cookie: u1.cookie })).ma, 409, "trả lô đã chấp thuận")
    assert.deepEqual(await anhLat(lat), sau)
  }
  await kiem(rl, "", true)
  const theoThe = chep(LB, [["DELETE FROM eval_labels WHERE batch_id = $1 RETURNING", "DELETE FROM eval_labels WHERE item_id IN (SELECT item_id FROM eval_label_pending WHERE batch_id = $1) RETURNING"]])
  await assert.rejects(kiem((await import(chep(ROUTE_LO, [], { [LB]: theoThe }))) as RouteLo, "-the", false), /rút lô phải bỏ đúng các dòng của lô/, "chiều đỏ không đỏ: rút theo mã thẻ")
})

test("NB2-AC-4 lô bị trả không bao giờ thành nhãn; lô đang chờ không rút được", async () => {
  const { c, u1 } = await db()
  const rl = await routeLo(), lat = "nb2-rut", { nopLo } = await batches()
  const v = lo("nb2-tra", lat, [theDien(lat, await the(lat)), theDien(lat, await the(lat))])
  await nop(v)
  assert.equal((await quyet(rl, v.batch_id, "withdraw", { cookie: u1.cookie })).ma, 409, "rút lô đang chờ")
  await kiemQuyenLo(rl, v.batch_id, "return", () => anhLat(lat))
  assert.equal((await quyet(rl, v.batch_id, "return", { cookie: u1.cookie })).ma, 200)
  const l = (await anhLat(lat)).lo.find((x) => x.batch_id === v.batch_id)
  assert.deepEqual([l.status, l.decided_by, l.decided_at instanceof Date], ["returned", u1.id, true])
  for (const viec of ["approve", "return", "withdraw"]) assert.equal((await quyet(rl, v.batch_id, viec, { cookie: u1.cookie })).ma, 409, `lô đã trả: ${viec}`)
  assert.deepEqual(await nopLo(c, v), { ok: true, added: 0, status: "returned" }, "nộp lại y hệt không đưa lô đã trả về hàng chờ")
  assert.equal(await dem("eval_labels", `item_id IN (${v.items.map((x) => x.item_id)})`), 0)
})
