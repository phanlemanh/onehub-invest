// mot-can-nha-quality.test.tsx — hồ sơ _acceptance/do-mot-can-nha (DO2), ca «DO2-AC-2», «DO2-AC-4-THE», «DO2-AC-8».
// Màn gắn nhãn lát do2-tin-can (biểu mẫu thật, renderToStaticMarkup), thẻ cặp gom:do2- (ReviewCard thật trong jsdom), khối «Một Căn
// Nhà» (loader thật trên bảng tạm của DB thử + khối vẽ trong jsdom). Bản phá chép ra thư mục tạm của hệ điều hành, không ghi cạnh mã
// thật. Thông điệp chiều đỏ ghim theo evals.yaml E2, E6, E10.
import { after, test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { createRequire } from "node:module"
import { renderToStaticMarkup } from "react-dom/server"
import { JSDOM } from "jsdom"
import pg from "pg"
import type { ReactNode } from "react"

import { dqLatestSql, DQ_SHARED_TABLE_FILTER_SQL } from "../src/lib/dq-checks"
import { hienNhap, nhanO, oCuaLat } from "../src/lib/labels-normalize"
import { nhapChoLat } from "../src/lib/labels-queries"
import { nhapTuDraft } from "../src/lib/labels-cuon-chieu"
import { loadMotCanNha, type MotCanNha } from "../src/lib/ops/quality-mot-can-nha"
import { nhanPhia } from "../src/components/ops/review-card-gom"

const APP = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const TAM = mkdtempSync(join(tmpdir(), "do2-dot-"))
after(() => rmSync(TAM, { recursive: true, force: true }))
const DB = process.env.DATABASE_URL
const coDb = { skip: DB ? false : "thiếu DATABASE_URL — chạy qua rang/chay.sh app (DB thử của lượt)" }
const LAT = "do2-tin-can"
const ROUTER = { refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} }

const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://localhost:3463/ops/quality", pretendToBeVisual: true })
Object.assign(globalThis, {
  window: dom.window, self: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element,
  Node: dom.window.Node, getComputedStyle: dom.window.getComputedStyle.bind(dom.window), IS_REACT_ACT_ENVIRONMENT: true,
})
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true })
Object.assign(dom.window.Element.prototype, { getAnimations: () => [] })
for (const k of ["ResizeObserver", "matchMedia"] as const) {
  if (!(k in globalThis)) {
    const v = k === "matchMedia" ? () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) : class { observe() {} unobserve() {} disconnect() {} }
    Object.assign(globalThis, { [k]: v })
    Object.assign(dom.window, { [k]: v })
  }
}

async function veCay(node: ReactNode): Promise<{ html: string; q: (s: string) => Element[] }> {
  const React = await import("react")
  Object.assign(globalThis, { React })
  const { createRoot } = await import("react-dom/client")
  const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime")
  document.body.innerHTML = "<div id=root></div>"
  const el = document.getElementById("root")!
  const root = createRoot(el, { onCaughtError() {}, onUncaughtError() {} })
  await React.act(async () => root.render(<AppRouterContext.Provider value={ROUTER as never}>{node}</AppRouterContext.Provider>))
  const html = el.innerHTML
  await React.act(async () => root.unmount())
  const frag = JSDOM.fragment(html)
  return { html, q: (s) => [...frag.querySelectorAll(s)] }
}

let soBan = 0
/** Bản chép một tệp nguồn ra thư mục tạm, đổi đúng một chỗ; import tương đối và «@/» trỏ về tệp thật. */
function banChep(tep: string, tu: string, thanh: string): string {
  const goc = readFileSync(join(APP, tep), "utf8")
  assert.ok(goc.includes(tu), `đột biến không áp được: ${tu}`)
  const thu = dirname(join(APP, tep))
  const giai = (ten: string) => {
    if (!ten.startsWith(".") && !ten.startsWith("@/")) {
      // Gói ngoài: giải từ app/ (bản chép nằm ngoài cây app nên không tự thấy node_modules).
      try { return pathToFileURL(createRequire(join(APP, "package.json")).resolve(ten)).href } catch { return ten }
    }
    const g = ten.startsWith("@/") ? join(APP, "src", ten.slice(2)) : join(thu, ten)
    const f = [".ts", ".tsx", "/index.ts", "/index.tsx", ""].map((d) => g + d).find((x) => existsSync(x) && !statSync(x).isDirectory())
    return pathToFileURL(f ?? g).href
  }
  const ban = goc.replace(tu, thanh).replace(/from "([^"]+)"/g, (_m, ten: string) => `from "${giai(ten)}"`)
  const f = join(TAM, `${++soBan}-${tep.split("/").pop()}`)
  writeFileSync(f, ban)
  return f
}

// ---------------- DO2-AC-2 ----------------
// Khuôn nháp AC-1 (pipeline/do-mot-can-nha.mjs dungNhapDo2): giá trị là chỗ máy đã gắn, ô không gắn là null.
const DRAFT = { hien: "gan-can", cach_doc: { "gan-can": { trang_thai: "co", o: { building: "OP1", stack: "05A", floor: "12" } } }, offer_id: "offer_x", muc: "can" }
function kiemLat(m: { oCuaLat: typeof oCuaLat; hienNhap: typeof hienNhap }) {
  const o = m.oCuaLat(LAT)
  if (!o || o.length !== 3 || o.join() !== "building,stack,floor") throw new Error("O THUA")
  if (!m.hienNhap(LAT)) throw new Error("NHAP AN")
}
const tin = (lat: string, nhap: ReturnType<typeof nhapChoLat>) =>
  ({ itemId: 1, lat, doubleLabel: false, soNguoi: 0, text: "Bán căn OP1 tầng 12", anh: [], soLinkKhac: 0, ghep: null, groupName: "Nhóm", postedAt: null, nhap })
async function bieuMau(lat: string, nhap: ReturnType<typeof nhapChoLat>) {
  const { LabelFormNhom } = await import("../src/components/ops/labels/label-form-nhom")
  return new JSDOM(renderToStaticMarkup(<LabelFormNhom lat={lat} tin={tin(lat, nhap) as never} hrefXem="/xem" hrefTinKe="/ke" />)).window.document
}

test("DO2-AC-2 lát do2-tin-can: đúng ba ô Toà, Trục, Tầng điền sẵn nháp máy; lát cũ giữ nguyên", async () => {
  kiemLat({ oCuaLat, hienNhap })
  assert.deepEqual(["building", "stack", "floor"].map((f) => nhanO(LAT, f as never)), ["Toà", "Trục", "Tầng"])
  const n = nhapTuDraft(DRAFT)
  assert.deepEqual(n, { cachDoc: "gan-can", o: { building: "OP1", stack: "05A", floor: "12" } })
  const d = await bieuMau(LAT, nhapChoLat(LAT, DRAFT))
  assert.ok(d.querySelector('[data-labels-nhap="gan-can"]'), "thiếu huy hiệu nháp")
  assert.equal(d.querySelector("#nhan-building")?.getAttribute("value"), "OP1")
  assert.equal(d.querySelector("#nhan-stack")?.getAttribute("value"), "05A")
  assert.equal(d.querySelector("#nhan-floor")?.getAttribute("value"), "12")
  const ids = [...d.querySelectorAll("input[id^='nhan-']")].map((x) => x.id).filter((x) => /^nhan-[a-z_]+$/.test(x))
  assert.deepEqual([...new Set(ids)].sort(), ["nhan-building", "nhan-floor", "nhan-stack"], "không ô nào khác")
  // Lát cũ: hai-khu-truc giữ hai ô và nháp; s03-cuon-chieu không khai ô, nháp như trước.
  assert.deepEqual(oCuaLat("hai-khu-truc"), ["building", "stack"])
  assert.equal(hienNhap("hai-khu-truc"), true)
  assert.equal(oCuaLat("s03-cuon-chieu"), null)
  assert.equal(hienNhap("s03-cuon-chieu"), true)
  // Chiều đỏ.
  const an = (await import(pathToFileURL(banChep("src/lib/labels-normalize.ts", `new Set(["hai-khu-truc", "do2-tin-can"])`, `new Set(["hai-khu-truc"])`)).href)) as Parameters<typeof kiemLat>[0]
  assert.throws(() => kiemLat(an), /NHAP AN/)
  const thua = (await import(pathToFileURL(banChep("src/lib/labels-normalize.ts", `"do2-tin-can": ["building", "stack", "floor"]`, `"do2-tin-can": ["building", "stack", "floor", "project"]`)).href)) as Parameters<typeof kiemLat>[0]
  assert.throws(() => kiemLat(thua), /O THUA/)
})

// ---------------- DO2-AC-4-THE ----------------
const kiemPhia = (f: (p: string) => string) => { if (f("phia-la-xyz").includes("phia-la-xyz")) throw new Error("PHIA THO") }
test("DO2-AC-4-THE thẻ gom:do2- hiện nhãn phía tiếng Việt và ba nút; phía GT4 giữ nhãn cũ; phía lạ không hiện mã thô", async () => {
  const { ReviewCard } = await import("../src/components/ops/review-card")
  const ban = (id: string) => ({ chu: `Bán căn ${id} LH [SĐT]`, so_lan: 1, dau: "2026-12-20T01:00:00Z", cuoi: "2026-12-22T01:00:00Z", offer_id: id })
  const the = (phia: string, id: number) => ({ id, item_type: "data_quality", item_id: `gom:do2-2026-W52:a${id}|b${id}`, title: "Cùng căn?",
    status: "pending", evidence: { tuan: "2026-W52", phia, a: ban(`a${id}`), b: ban(`b${id}`) }, created_at: "2026-12-24T00:00:00Z" })
  for (const [phia, nhan] of [["do2-nghi-tach", "Nghi tách — có thể cùng căn"], ["do2-nghi-gop", "Nghi gộp — có thể khác căn"], ["luat-gop-model-tach", "Luật gộp, máy tách"]]) {
    const v = await veCay(<ReviewCard item={the(phia, 1) as never} />)
    assert.equal(v.q(`[data-review-gom-phia="${phia}"]`)[0]?.textContent, nhan)
    const nut = v.q("button").map((b) => b.textContent?.trim())
    for (const n of ["Cùng căn", "Khác căn", "Không biết"]) assert.ok(nut.some((x) => x?.endsWith(n)), `thiếu nút ${n}`)
  }
  kiemPhia(nhanPhia)
  assert.equal(nhanPhia("phia-la-xyz"), "Phía khác")
  const tho = (await import(pathToFileURL(banChep("src/components/ops/review-card-gom.tsx", `PHIA[phia] ?? "Phía khác"`, "PHIA[phia] ?? phia")).href)) as { nhanPhia: typeof nhanPhia }
  assert.throws(() => kiemPhia(tho.nhanPhia), /PHIA THO/)
})

// ---------------- DO2-AC-8 ----------------
const lat0 = { thi_truong: { o: { "vn-thu": 2, "chua-gan": 1 }, tong: 3 }, phuong: { o: { "chua-gan": 3 }, tong: 3 },
  du_an: { o: { "chua-gan": 3 }, tong: 3 }, toa: { o: { bld_OP1: 2, "chua-gan": 1 }, tong: 3 }, truc: { o: { stk_a: 2, "chua-gan": 1 }, tong: 3 } }
const tiLe = (k: number, n: number) => ({ k, n, ti_le: k / n, thap: 0.2, cao: 0.95 })
type Dong = readonly [string, string, string, Record<string, unknown>]
const DONG: Dong[] = [
  ["do2-gan-dung", "can", "skip", { tuan: "2026-W52", nay: null, truoc: null, chenh: null, co_y_nghia: false, ly_do: "chua-soat", lat: lat0, lat_dung: lat0 }],
  ["do2-gan-dung", "truc", "pass", { tuan: "2026-W52", nay: tiLe(2, 3), truoc: tiLe(1, 2), chenh: 0.17, co_y_nghia: false, lat: lat0, lat_dung: lat0 }],
  ["do2-gan-dung", "toa", "pass", { tuan: "2026-W52", nay: tiLe(3, 3), truoc: null, chenh: null, co_y_nghia: false, lat: lat0, lat_dung: lat0 }],
  ["do2-tach-nham", "tat-ca", "pass", { tuan: "2026-W52", nay: tiLe(1, 2), truoc: null, chenh: null, co_y_nghia: false, cap_nghi_tach: 5, cung_nguoi: 2, khac_nguoi: 1, chua_ro_nguoi: 2, lat: lat0 }],
  ["do2-gop-nham", "tat-ca", "skip", { tuan: "2026-W52", nay: null, truoc: null, chenh: null, co_y_nghia: false, ly_do: "chua-soat", can_nhieu_tin: 1, cap_cung_can: 3, gt4: null, ly_do_gt4: "chua-co-dong-gt4", lat: lat0 }],
  ...["S03", "S05", "S06"].map((s): Dong => ["do2-tre-ngung-rao", s, "pass", { tuan: "2026-W52", luat_v6: "chua-ap", nguong_ngay: 21,
    roi_chao: s === "S03" ? { n: 4, p50: 7, p90: 23.7, lat: lat0 } : { n: 0, p50: null, p90: null, lat: lat0 },
    roi_chao_truoc: s === "S03" ? { n: 2, p50: 9, p90: 12 } : { n: 0, p50: null, p90: null }, ton_dong: { n: 3, p50: 40, p90: 55, lat: lat0 } }]),
]

async function trongBangTam(fn: (c: pg.Client) => Promise<void>) {
  const c = new pg.Client({ connectionString: DB })
  await c.connect()
  try {
    const { rows: [{ db }] } = await c.query("SELECT current_database() AS db")
    assert.match(db, /^oneinvest_/, "chỉ chạy trên DB thử")
    await c.query("BEGIN")
    await c.query("CREATE TEMP TABLE dq_check_results (LIKE public.dq_check_results INCLUDING DEFAULTS) ON COMMIT DROP")
    await fn(c)
  } finally {
    await c.query("ROLLBACK").catch(() => {})
    await c.end()
  }
}
const ghi = (c: pg.Client, ngay: string, [ten, ent, st, d]: Dong, gio = "now()") =>
  c.query(`INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES (${gio}, $1, $2, $3, $4)`, [ten, ent, st, JSON.stringify({ ngay, ...d })])

async function ve(data: MotCanNha | null, lat: "tong" | "toa" = "tong", dotBien?: "chua-soat-hien-0") {
  const { MotCanNha: Khoi } = await import("../src/components/ops/quality/mot-can-nha")
  return veCay(<Khoi data={data} lat={lat} dotBien={dotBien} />)
}
function kiemChuaSoat(v: { q: (s: string) => Element[] }) {
  const can = v.q('[data-hang="gan"] [data-cot="nay"] [data-phan="can"]')[0]
  if (!can?.querySelector("[data-chua-soat]") || /0[,.]0\s?%/.test(can.textContent ?? "")) throw new Error("CHUA SOAT HIEN 0")
}

/** Đúng bốn hàng theo hợp đồng AC-8, đúng thứ tự. */
function kiemBonHang(v: { q: (s: string) => Element[] }) {
  const ten = v.q('[data-bang="do2-so"] tbody tr').map((r) => r.querySelector("td span span")?.textContent)
  if (ten.join(" · ") !== "Gắn đúng theo mức · Tách nhầm · Gộp nhầm · Độ trễ ngừng rao") throw new Error(`KHONG DU BON HANG: ${ten.join(" · ")}`)
}
/** Tách nhầm (bản dựng: đã duyệt tuần này) không có liên kết; Gộp nhầm chưa soát có đường tới /ops/review. */
function kiemDuyet(v: { q: (s: string) => Element[] }) {
  if (!v.q('[data-hang="gop"] [data-cot="nay"] a[href="/ops/review"]').length) throw new Error("THIEU DUONG DUYET")
  assert.equal(v.q('[data-hang="tach"] a').length, 0)
}

test("DO2-AC-8 khối Một Căn Nhà: loader đọc ngày mới nhất, bốn hàng, chưa soát kèm liên kết, Alert luật V6, Empty, bảng phụ trục, bảng chung không lặp do2", coDb, async () => {
  await trongBangTam(async (c) => {
    assert.equal(await loadMotCanNha(c), null)
    const trong = await ve(null)
    assert.ok(trong.q("[data-do2-empty]").length)
    assert.match(trong.html, /node pipeline\/do-hang-ngay\.mjs --write/)
    for (const d of DONG) await ghi(c, "2026-12-23", [d[0], d[1], d[2], { ...d[3], nay: null, ly_do: "chua-soat" }], "now() - interval '1 day'")
    for (const d of DONG) await ghi(c, "2026-12-24", d)
    const m = await loadMotCanNha(c)
    assert.ok(m)
    assert.equal(m.ngay, "2026-12-24", "đọc ngày mới nhất")
    assert.equal(m.ganDung.truc?.nay?.n, 3)
    const v = await ve(m)
    kiemBonHang(v)
    assert.deepEqual(v.q('[data-hang="gan"] [data-cot="nay"] [data-phan]').map((x) => x.getAttribute("data-phan")), ["can", "truc", "toa"])
    const treO = (cot: string, src: string) => v.q(`[data-hang="tre"] [data-cot="${cot}"] [data-phan="${src}"]`)[0]?.textContent ?? ""
    assert.match(treO("nay", "S03"), /7 ngày \(4 tin\)p90 23,7 ngày/)
    assert.match(treO("truoc", "S03"), /9 ngày \(2 tin\)/)
    assert.match(treO("chenh", "S03"), /-2 ngày/)
    assert.match(treO("nay", "S06"), /không có tin rời chào/)
    kiemChuaSoat(v)
    assert.ok(v.q('[data-hang="gan"] [data-phan="can"] a[href="/ops/labels?lat=do2-tin-can"]').length, "liên kết soát mẫu")
    kiemDuyet(v)
    assert.match(v.q("[data-do2-luat-v6]")[0]?.textContent ?? "", /Luật ngừng rao chưa chạy/)
    const toa = await ve(m, "toa")
    assert.ok(toa.q('[data-bang="do2-lat-truc"]').length, "lát Toà có bảng phụ theo trục")
    assert.ok(toa.q('[data-bang="do2-lat"] [data-o="chua-gan"]').length, "ô Chưa gắn")
    assert.match(toa.html, /Chưa gắn/)
    // Bảng kiểm chung không trả dòng do2-*.
    const chung = (await c.query(dqLatestSql())).rows as { check_name: string }[]
    const kiemChung = (rows: { check_name: string }[]) => { if (rows.some((r) => r.check_name.startsWith("do2-"))) throw new Error("DO2 LAP BANG CHUNG") }
    kiemChung(chung)
    // Chiều đỏ.
    const boLoc = dqLatestSql().replace(DQ_SHARED_TABLE_FILTER_SQL, DQ_SHARED_TABLE_FILTER_SQL.replace("check_name NOT LIKE 'do2-%' AND ", ""))
    assert.notEqual(boLoc, dqLatestSql())
    const lap = (await c.query(boLoc)).rows as { check_name: string }[]
    assert.throws(() => kiemChung(lap), /DO2 LAP BANG CHUNG/)
    const hien0 = await ve(m, "tong", "chua-soat-hien-0")
    assert.throws(() => kiemChuaSoat(hien0), /CHUA SOAT HIEN 0/)
    assert.throws(() => kiemDuyet(hien0), /THIEU DUONG DUYET/)
    assert.throws(() => kiemBonHang({ q: (s) => (s.includes("tbody") ? v.q(s).slice(1) : v.q(s)) }), /KHONG DU BON HANG/)
  })
})

test("DO2-AC-8 loader ném lỗi: vùng của khối nằm trong RegionError (Alert + Thử lại) của trang", () => {
  const trang = readFileSync(join(APP, "src/app/ops/quality/page.tsx"), "utf8")
  assert.match(trang, /<RegionError what="số đo Một Căn Nhà">\s*<Suspense fallback=\{<MotCanNhaSkeleton \/>\}>\s*<MotCanNhaKhoi/)
  const re = readFileSync(join(APP, "src/components/states/region-error.tsx"), "utf8")
  assert.match(re, /Thử lại/)
})

test("DO2-AC-2 lưu xong: lát do2-tin-can sang bài kế rồi trang kế báo «Đã lưu nhãn» đúng một lần; lát khác không báo", async () => {
  const { LabelFormNhom } = await import("../src/components/ops/labels/label-form-nhom")
  const { BaoDaLuu } = await import("../src/components/ops/labels/bao-da-luu")
  const React = await import("react")
  const { createRoot } = await import("react-dom/client")
  const goc = globalThis.fetch
  /** Trang kế mở ra: cây mới, cùng sessionStorage của tab (StrictMode chạy effect hai lần như bản dev). */
  const trangKe = async () => {
    const cau: string[] = []
    document.body.innerHTML = "<div id=root></div>"
    const root = createRoot(document.getElementById("root")!)
    await React.act(async () => { root.render(<React.StrictMode><BaoDaLuu bao={(s) => cau.push(s)} /></React.StrictMode>) })
    await React.act(async () => { await new Promise((r) => setTimeout(r, 20)) })
    await React.act(async () => root.unmount())
    return cau
  }
  const gui: unknown[] = []
  globalThis.fetch = (async (_u: string, init: RequestInit) => { gui.push(JSON.parse(String(init.body))); return new Response("{}", { status: 200 }) }) as unknown as typeof fetch
  try {
    for (const [lat, bao] of [[LAT, ["Đã lưu nhãn"]], ["hai-khu-truc", []]] as const) {
      const viec: string[] = []
      document.body.innerHTML = "<div id=root></div>"
      const root = createRoot(document.getElementById("root")!)
      const nhap = nhapChoLat(lat, DRAFT)
      await React.act(async () => root.render(<LabelFormNhom lat={lat} tin={tin(lat, nhap) as never} hrefXem="/xem" hrefTinKe="/ke"
        diToi={(h) => viec.push(h)} />))
      const nut = [...document.querySelectorAll("button")].find((b) => b.textContent?.includes("Lưu và sang bài kế"))
      assert.ok(nut, "thiếu nút Lưu và sang bài kế")
      await React.act(async () => { nut.click(); await new Promise((r) => setTimeout(r, 30)) })
      assert.deepEqual(viec, ["/ke"], `lát ${lat}`)
      await React.act(async () => root.unmount())
      assert.deepEqual(await trangKe(), [...bao], `lát ${lat}: trang kế báo`)
      assert.deepEqual(await trangKe(), [], `lát ${lat}: mở lại không báo nữa`)
    }
    assert.equal(gui.length, 2)
  } finally { globalThis.fetch = goc }
})
