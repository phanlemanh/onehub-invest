// NB2 xuat-xu-nhan-lop-cho, ca «NB2-AC-1» tới «NB2-AC-4» (E1–E4): ai lưu nhãn, nháp nào, model nào, nấc nào; lô nhãn máy chờ người chấp thuận.
// Chạy qua `bash _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh AC-n`. DB trắng dựng từ db/migrations (khuôn gia-tot-du-an-fixture), route thật, phiên
// thật. Chữ bài và tên nguồn là bịa; kỳ vọng viết tay; mỗi ca có bản sao mã sửa đúng một chỗ phải làm chính phép so của ca đỏ.
import assert from "node:assert/strict"
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import path from "node:path"
import { after, test } from "node:test"
import { pathToFileURL } from "node:url"
import { JSDOM } from "jsdom"
import type pg from "pg"
import type { ReactNode } from "react"

import { manHienNhap, tachKhoaNhap } from "../src/lib/labels-cuon-chieu"
import { LABEL_FIELDS, LABEL_FIELDS_NHOM, luotRutGon, type RawLabels } from "../src/lib/labels-normalize"
import type { TinGan } from "../src/lib/labels-queries"
import { taoNguoi } from "./helpers/phien-thu"

const APP = path.join(import.meta.dirname, "..")
const LQ = "src/lib/labels-queries.ts", ROUTE = "src/app/api/v1/ops/labels/route.ts"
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
type DbThu = { MAY_CHU: string; GOC: string; apTep: (ten: string, tep: string) => string }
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
  const { NHAP_DA_DOI } = await import("../src/lib/labels-queries")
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
  const { c, u1, ten, thu } = await db()
  const r = await routeThat()
  const luuMoi = async (lat: string) => {
    const id = await the(lat)
    const kq = await luu(r, u1, { lat, item_id: id, values: giaTri(lat, true), draft: null })
    return { ma: kq.ma, dong: await dongCua(id) }
  }
  await c.query("ALTER TABLE source_registry RENAME TO source_registry_an")
  try { assert.equal((await luuMoi("nb2-so-ten")).ma, 200) } finally { await c.query("ALTER TABLE source_registry_an RENAME TO source_registry") }
  thu.apTep(ten, path.join(thu.GOC, "db/migrations/lui/lui-188.sql"))
  const canh = console.warn
  const cau: string[] = []
  console.warn = (...a: unknown[]) => void cau.push(a.join(" "))
  try {
    const kq = await luuMoi("nb2-lui")
    assert.deepEqual([kq.ma, kq.dong.length, "saved_by" in kq.dong[0]], [200, LABEL_FIELDS_NHOM.length, false])
    assert.equal(cau.filter((x) => x.includes("188")).length, 1, "phải nói một dòng rằng DB chưa có cột xuất xứ")
  } finally {
    console.warn = canh
    thu.apTep(ten, path.join(thu.GOC, "db/migrations/188_xuat_xu_nhan.sql"))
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
