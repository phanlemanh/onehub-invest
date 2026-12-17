// muc-gan.test.tsx — hồ sơ _acceptance/chi-so-muc-gan (DA14, gánh DF7).
// AC-6: khung «Mức gắn» của /ops/quality dựng từ dòng do1-muc-gan SINH BẰNG mucGan THẬT của pipeline trên lược đồ tạm (không viết tay
// khuôn bên đọc), đọc lại bằng gomMucGan của app. AC-7: phiếu tin của Dòng chảy (getDataFlow thật) chỉ ghi phường khi khu cấp phường,
// levelOf xếp tin chỉ tới tỉnh vào B0. Cần DB của riêng lượt (npm test, hoặc db/db-thu.sh … --chay-trong); thiếu DATABASE_URL thì bỏ qua.
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { JSDOM } from "jsdom"
import pg from "pg"
import { renderToStaticMarkup } from "react-dom/server"
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime"

import { MucGan, MucGanSkeleton, thamSoMucGan } from "../src/components/ops/quality/muc-gan"
import { type CanhBaoMucGan, demOTut, gomMucGan, loadMucGan, loaiMucGan, MUC_GAN, type MucGan as MucGanData, NHAN_MUC_GAN, nguonMucGan } from "../src/lib/do-hang-ngay"
import { fmtInt, fmtPct } from "../src/lib/format"
// Lõi tính số của pipeline: đi đúng bên ghi thật thay vì fixture viết tay.
import { mucGan, luiNgay } from "../../pipeline/lib/muc-gan.mjs"

const GOC = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
const DB = process.env.DATABASE_URL
const coDb = { skip: DB ? false : "thiếu DATABASE_URL — chạy qua npm test (DB thử của lượt)" }
const ROUTER = { refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} }
const S = `mg_${process.pid}`
const D = "2026-11-20"
const TEN = { "vn-hn": "Thành phố Hà Nội", "vn-hcm": "Thành phố Hồ Chí Minh" }

const ve = (data: MucGanData | null, nguon = "S06", loai = "*") =>
  renderToStaticMarkup(<AppRouterContext.Provider value={ROUTER as never}><MucGan data={data} nguon={nguon} loai={loai} areaNames={TEN} /></AppRouterContext.Provider>)
const chu = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")

let admin: pg.Client | null = null
let c: pg.Client | null = null
before(async () => {
  if (!DB) return
  admin = new pg.Client({ connectionString: DB })
  await admin.connect()
  const { rows: [{ db }] } = await admin.query("SELECT current_database() AS db")
  if (db === "oneinvest") throw new Error("DATABASE_URL trỏ DB oneinvest dùng chung — dùng DB thử")
  const { rows: [v] } = await admin.query(`SELECT pg_get_viewdef('public.sale_offers'::regclass, true) AS def`)
  await admin.query(`DROP SCHEMA IF EXISTS ${S} CASCADE`)
  await admin.query(`CREATE SCHEMA ${S}`)
  for (const t of ["sale_offer_records", "areas"]) await admin.query(`CREATE TABLE ${S}.${t} (LIKE public.${t} INCLUDING DEFAULTS)`)
  await admin.query(`CREATE TABLE ${S}.dq_check_results (LIKE public.dq_check_results INCLUDING ALL)`)
  await admin.query(`CREATE TABLE ${S}.offer_project (offer_id text PRIMARY KEY, source text, project_node_id bigint, status text)`)
  await admin.query(`CREATE TABLE ${S}.offer_building (offer_id text PRIMARY KEY, status text, muc text)`)
  await admin.query(`CREATE TABLE ${S}.offer_unit (offer_id text PRIMARY KEY, status text, muc text)`)
  await admin.query(`SET search_path = ${S}, public`)
  await admin.query(`CREATE VIEW ${S}.sale_offers AS ${v.def}`)
  for (const [id, parent, type] of [["vn-hn", null, "market"], ["vn-hn-p", "vn-hn", "submarket"], ["vn-hcm", null, "market"], ["vn-hcm-p", "vn-hcm", "submarket"]])
    await admin.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, $2, $3, $1, 'VN')`, [id, parent, type])
  const u = new URL(DB)
  u.searchParams.set("options", `-c search_path=${S},public`)
  c = new pg.Client({ connectionString: u.toString() })
  await c.connect()
})
after(async () => {
  await c?.end().catch(() => {})
  await admin?.query(`DROP SCHEMA IF EXISTS ${S} CASCADE`).catch(() => {})
  await admin?.end()
})

let dem = 0
async function tin(nguon: string, kv: string | null, loai = "apartment", duAn = false) {
  const id = `mg-${++dem}`
  await admin!.query(`INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, area_id, confidence, first_seen, last_seen,
      n_reposts, post_ids, source, field_provenance, offer_status) VALUES ($1, 'sale', $2, 3e9, 70, $3, 'medium', now(), now(), 1, '{}', $4, '{}', 'active')`,
  [id, loai, kv, nguon])
  if (duAn) await admin!.query(`INSERT INTO offer_project (offer_id, source, project_node_id, status) VALUES ($1, $2, 1, 'mot_du_an')`, [id, nguon])
}
/** Bảy ngày lịch sử qua bên ghi thật: mỗi ngày dựng tin bằng `dung`, chạy mucGan của pipeline, ghi đúng dòng nó trả. */
async function lichSu(dung: () => Promise<void>) {
  for (let k = 7; k >= 1; k--) {
    await admin!.query(`TRUNCATE sale_offer_records, offer_project, offer_building, offer_unit`)
    await dung()
    const r = await mucGan(c, luiNgay(D, k))
    await admin!.query(`INSERT INTO dq_check_results (check_name, entity, status, detail) VALUES ($1, $2, $3, $4)`, [r.check_name, r.entity, r.status, JSON.stringify(r.detail)])
  }
  await admin!.query(`TRUNCATE sale_offer_records, offer_project, offer_building, offer_unit`)
}

/** Ma trận AC-2 qua bên ghi thật: ô S06 · Hà Nội · căn hộ 50 tin, 22 ở mức dự án (44%) trên lịch sử bảy ngày 50% → một cảnh báo;
 * ô S06 · HCM · nhà riêng 40 tin; ô S03 · HCM · căn hộ 5 tin (ô nhỏ). Trả dòng như loadMucGan đọc. */
async function dungDong(): Promise<MucGanData> {
  await admin!.query(`TRUNCATE sale_offer_records, offer_project, offer_building, offer_unit, dq_check_results`)
  await lichSu(async () => { for (let i = 0; i < 50; i++) await tin("S06", "vn-hn-p", "apartment", i < 25) })
  for (let i = 0; i < 50; i++) await tin("S06", "vn-hn-p", "apartment", i < 22)
  for (let i = 0; i < 40; i++) await tin("S06", "vn-hcm-p", "house", i < 7)
  for (let i = 0; i < 5; i++) await tin("S03", "vn-hcm", "apartment")
  const r = await mucGan(c, D)
  await admin!.query(`INSERT INTO dq_check_results (check_name, entity, status, detail) VALUES ($1, $2, $3, $4)`,
    [r.check_name, r.entity, r.status, JSON.stringify(r.detail)])
  const data = await loadMucGan({ query: (t: string) => c!.query(t) })
  assert.ok(data, "loadMucGan phải đọc được dòng vừa ghi")
  return data!
}

/** Bảng trên màn → Map «vùng|mức» → chữ của đúng ô đó; kèm thứ tự nhãn cột. */
function docBang(html: string) {
  const doc = JSDOM.fragment(html)
  const cot = [...doc.querySelectorAll('[data-bang="muc-gan"] thead th')].map((x) => x.textContent?.trim())
  const o = new Map<string, { pt: string; n: string }>()
  const tong = new Map<string, string>()
  for (const tr of doc.querySelectorAll("[data-muc-gan-dong]")) {
    const v = tr.getAttribute("data-muc-gan-dong")!
    assert.ok(!tong.has(v), `dòng ${v} lặp`)
    const tds = [...tr.querySelectorAll("td")]
    tong.set(v, tds[1].textContent!.trim())
    MUC_GAN.forEach((m, i) => {
      const td = tr.querySelector(`[data-muc="${m}"]`)
      assert.ok(td, `thiếu ô ${v}·${m}`)
      assert.equal(tds.indexOf(td as never), i + 2, `ô ${v}·${m} phải đứng dưới cột ${NHAN_MUC_GAN[m]}`)
      const so = [...td!.querySelectorAll("span span")].map((x) => x.textContent!.trim())
      o.set(`${v}|${m}`, so.length ? { pt: so[0], n: so[1] } : { pt: td!.textContent!.trim(), n: "" })
    })
  }
  return { cot, o, tong }
}
/** Mỗi ô (vùng × mức) hiện đúng phần trăm VÀ số tin của chính ô ấy; nhãn cột đúng thứ tự. Kỳ vọng tính ở đây từ tám số của bên ghi
 * (mẫu số là tổng tám ô), không mượn hàm của component. */
function kiemPhanTram(html: string, data: MucGanData, nguon: string) {
  const b = docBang(html)
  assert.deepEqual(b.cot, ["Vùng", "Tin", ...MUC_GAN.map((m) => NHAN_MUC_GAN[m])], "COT: thứ tự nhãn cột")
  const dong = data.gop.filter((x) => x.nguon === nguon && x.loai === "*")
  assert.ok(dong.length >= 3, "phải có dòng Mọi vùng và ít nhất hai vùng")
  assert.deepEqual([...b.tong.keys()].sort(), dong.map((x) => x.vung).sort(), "tập dòng vùng")
  for (const x of dong) {
    const tong = x.n.reduce((s, k) => s + k, 0)
    if (b.tong.get(x.vung) !== fmtInt(tong)) throw new Error(`MAU SO: cột Tin của ${x.vung} là ${b.tong.get(x.vung)}, phải ${fmtInt(tong)}`)
    MUC_GAN.forEach((m, i) => {
      const mong = x.n[i] ? { pt: fmtPct(x.n[i] / tong), n: fmtInt(x.n[i]) } : { pt: "—", n: "" }
      const thay = b.o.get(`${x.vung}|${m}`)!
      if (thay.pt !== mong.pt || thay.n !== mong.n) throw new Error(`MAU SO: ô ${x.vung}·${m} phải «${mong.pt} ${mong.n}», thấy «${thay.pt} ${thay.n}»`)
    })
  }
}

test("DA14-AC-6 tám mức của app đúng thứ tự bên ghi ghi trong detail.muc, mỗi mức một nhãn", coDb, async () => {
  await dungDong()
  const { rows: [x] } = await admin!.query(`SELECT detail::jsonb -> 'muc' AS muc FROM dq_check_results WHERE check_name = 'do1-muc-gan' AND detail::jsonb ->> 'ngay' = $1`, [D])
  assert.deepEqual([...MUC_GAN], x.muc, "MUC_GAN của app phải trùng thứ tự MUC của bên ghi")
  assert.equal(new Set(MUC_GAN.map((m) => NHAN_MUC_GAN[m])).size, MUC_GAN.length)
})

test("DA14-AC-6 khung dựng từ dòng do1-muc-gan của mucGan thật: phần trăm, số tin, cảnh báo đúng ô, một huy hiệu", coDb, async () => {
  const data = await dungDong()
  assert.equal(data.status, "warn")
  const html = ve(data, "S06")
  kiemPhanTram(html, data, "S06")
  const t = chu(html)
  assert.ok(t.includes("1 ô tụt So với trung bình 7 ngày."), t.slice(0, 400))
  assert.ok(t.includes("S06 · Hà Nội · Căn hộ — Dự án trở xuống 44,0% (trung bình 7 ngày 50,0%, −6,0 điểm)"), `chữ cảnh báo: ${t.slice(0, 600)}`)
  assert.equal((html.match(/data-muc-gan-badge/g) ?? []).length, 2, "huy hiệu ở dòng Mọi vùng và đúng một dòng vùng (Hà Nội)")
  assert.match(html, /data-muc-gan-dong="vn-hn"[^]*?data-muc-gan-badge/, "huy hiệu nằm ở dòng Hà Nội")
  assert.doesNotMatch(html.split('data-muc-gan-dong="vn-hcm"')[1]?.split("</tr>")[0] ?? "", /data-muc-gan-badge/, "dòng HCM không có huy hiệu")
})

test("DA14-AC-6 đột biến đổi mẫu số phần trăm làm ca đỏ", coDb, async () => {
  const data = await dungDong()
  // Component chia cho `tong`: đưa `tong` sai vào bên dựng thì màn ra phần trăm sai, phép kiểm phải bắt được.
  const sai = ve({ ...data, gop: data.gop.map((x) => ({ ...x, tong: x.tong + 7 })) }, "S06")
  assert.throws(() => kiemPhanTram(sai, data, "S06"), /MAU SO/)
  // Chỉ phần trăm sai mẫu số, cột Tin vẫn đúng: phép kiểm từng ô phải đỏ chứ không nhờ cột Tin.
  const chiPt = html0(data).replace(new RegExp(`>${fmtPct(0.44)}<`), `>${fmtPct(22 / 57)}<`)
  assert.throws(() => kiemPhanTram(chiPt, data, "S06"), /MAU SO: ô vn-hn·du_an/)
})

const html0 = (data: MucGanData) => ve(data, "S06")
/** Đổi DOM của bảng thật rồi trả HTML: đột biến trên đầu ra của component. */
function doiBang(html: string, fn: (d: DocumentFragment) => void) {
  const dom = new JSDOM(`<body>${html}</body>`)
  fn(dom.window.document.body as never)
  return dom.window.document.body.innerHTML
}
test("DA14-AC-6 đột biến đổi nội dung hai cột, đổi hai dòng vùng, đổi nhãn cột đều đỏ", coDb, async () => {
  const data = await dungDong()
  const html = html0(data)
  kiemPhanTram(doiBang(html, () => {}), data, "S06")                     // đối chứng: đi qua doiBang mà không đổi gì thì xanh
  const doiCot = doiBang(html, (d) => {
    const [a, b] = ["du_an", "phuong"].map((m) => d.querySelector(`[data-muc-gan-dong="vn-hn"] [data-muc="${m}"]`)!)
    const t = a.innerHTML; a.innerHTML = b.innerHTML; b.innerHTML = t
  })
  assert.throws(() => kiemPhanTram(doiCot, data, "S06"), /MAU SO: ô vn-hn·du_an/)
  const doiDong = doiBang(html, (d) => {
    const [a, b] = ["vn-hn", "vn-hcm"].map((v) => [...d.querySelectorAll(`[data-muc-gan-dong="${v}"] [data-muc]`)])
    a.forEach((x, i) => { const t = x.innerHTML; x.innerHTML = b[i].innerHTML; b[i].innerHTML = t })
  })
  assert.throws(() => kiemPhanTram(doiDong, data, "S06"), /MAU SO: ô vn-(hn|hcm)·/)
  const doiNhan = doiBang(html, (d) => {
    const th = [...d.querySelectorAll('[data-bang="muc-gan"] thead th')]
    const t = th[6].textContent; th[6].textContent = th[7].textContent; th[7].textContent = t
  })
  assert.throws(() => kiemPhanTram(doiNhan, data, "S06"), /COT/)
})

test("DA14-AC-6 bảy trạng thái của đặc tả UX", coDb, async () => {
  const data = await dungDong()
  // đang tải
  assert.match(renderToStaticMarkup(<MucGanSkeleton />), /data-muc-gan-loading/)
  // trống có lệnh
  const trong = ve(null)
  assert.ok(trong.includes("data-muc-gan-empty") && trong.includes("node pipeline/do-hang-ngay.mjs --write"), "trống có lệnh chạy")
  // lỗi: trang bọc khung trong RegionError có Thử lại; bộ đọc ném lỗi lên
  await assert.rejects(loadMucGan({ query: async () => { throw new Error("db hỏng") } }), /db hỏng/)
  assert.match(readFileSync(join(GOC, "app/src/app/ops/quality/page.tsx"), "utf8"),
    /<RegionError what="số mức gắn">\s*<Suspense fallback=\{<MucGanSkeleton \/>\}>\s*<MucGanKhoi /, "trang bọc khung trong ranh giới lỗi (hành vi thật ở ca «lỗi đọc» dưới)")
  // chưa đủ ngày
  const it = ve({ ...data, canh_bao: [], so_ngay_ls: 1 })
  assert.ok(it.includes("data-muc-gan-chua-du-ngay") && chu(it).includes("Cảnh báo bật khi có đủ 3 ngày số (đang có 1)"))
  // có cảnh báo (ca trên) / đủ không cảnh báo
  const du = ve({ ...data, canh_bao: [] })
  assert.ok(!du.includes("data-muc-gan-canh-bao") && du.includes('data-bang="muc-gan"'), "đủ: bảng, không cảnh báo")
  // nguồn không có loại đã chọn
  const lt = ve(data, "S03", "house")
  assert.ok(lt.includes("data-muc-gan-loai-trong") && chu(lt).includes("Tất cả loại"), "loại trống có nút Tất cả loại")
  // dòng của loại đã chọn là ô nhỏ nhất
  const ch = ve(data, "S06", "apartment")
  assert.ok(ch.includes('data-muc-gan-dong="vn-hn"') && !ch.includes('data-muc-gan-dong="vn-hcm"'), "lọc loại: chỉ vùng có căn hộ")
})

test("DA14-AC-6 một ô tụt ở nhiều mức vẫn đếm một ô, trên Alert lẫn huy hiệu; đếm theo mục thì ra bốn", coDb, async () => {
  const data = await dungDong()
  // Lịch sử: mọi tin ở mức toà; hôm nay mọi tin chỉ tới tỉnh → bốn mức (toà, phân khu, dự án, phường) cùng tụt ở một ô.
  await admin!.query(`TRUNCATE dq_check_results`)
  await lichSu(async () => {
    for (let i = 0; i < 40; i++) await tin("S06", "vn-hn", "apartment")
    await admin!.query(`INSERT INTO offer_building (offer_id, status, muc) SELECT offer_id, 'gan', 'toa' FROM sale_offer_records`)
  })
  for (let i = 0; i < 40; i++) await tin("S06", "vn-hn", "apartment")
  const r = await mucGan(c, D)
  const cb = r.detail.canh_bao as CanhBaoMucGan[]
  assert.ok(cb.length >= 4, `cần một ô tụt ở nhiều mức, thấy ${cb.length}`)
  assert.equal(demOTut(cb), 1)
  assert.deepEqual(cb.map((x) => x.muc), ["toa", "phan_khu", "du_an", "phuong"], "bốn mức tụt")
  const html = ve({ ...data, gop: r.detail.gop, o: r.detail.o, canh_bao: cb }, "S06")
  const t = chu(html)
  assert.ok(t.includes("1 ô tụt So với trung bình 7 ngày."), t.slice(0, 300))
  const dongCb = [...JSDOM.fragment(html).querySelectorAll("[data-muc-gan-canh-bao] li")].map((x) => x.textContent!)
  assert.deepEqual(dongCb.map((x) => x.match(/— (.+) trở xuống/)?.[1]), ["Toà", "Phân khu", "Dự án", "Phường"], "mỗi mức tụt một dòng")
  assert.equal((t.match(/(\d+) ô tụt(?! so)/g) ?? []).filter((x) => x !== "1 ô tụt").length, 0, "huy hiệu chỉ được ghi 1 ô tụt")
})

test("DA14-AC-6 chi tiết bị ẩn hay hỏng: báo không đọc được kèm Thử lại, không báo «không có tin»", () => {
  for (const detail of [null, "{hỏng", "{}"]) {
    const data = gomMucGan([{ check_name: "do1-muc-gan", entity: "tat-ca", status: "warn", detail, checked_at: "2026-11-20" } as never])
    const html = ve(data, "S03")
    assert.ok(html.includes("data-muc-gan-khong-doc-duoc") && chu(html).includes("Thử lại"), `detail ${detail}: phải báo không đọc được`)
    assert.ok(!html.includes("data-muc-gan-loai-trong") && !/không có tin/.test(chu(html)), `detail ${detail}: không được báo không có tin`)
  }
  const rong = gomMucGan([{ check_name: "do1-muc-gan", entity: "tat-ca", status: "pass", detail: JSON.stringify({ ngay: D, o: [], gop: [] }), checked_at: "2026-11-20" } as never])
  const html = ve(rong, "S05")
  assert.ok(html.includes("data-muc-gan-loai-trong") && chu(html).includes("S05 không có tin") && !html.includes("data-muc-gan-khong-doc-duoc"), "đọc được mà không có tin thì báo không có tin")
})

test("DA14-AC-6 lỗi đọc: ranh giới lỗi thật hiện «Không tải được số mức gắn» và nút Thử lại, phần khác của trang còn; đọc được thì không hiện", async () => {
  const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://localhost:3462/ops/quality", pretendToBeVisual: true })
  Object.assign(globalThis, { window: dom.window, self: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement,
    Element: dom.window.Element, Node: dom.window.Node, getComputedStyle: dom.window.getComputedStyle.bind(dom.window), IS_REACT_ACT_ENVIRONMENT: true })
  const React = await import("react")
  const { createRoot } = await import("react-dom/client")
  const { RegionError } = await import("../src/components/states/region-error")
  // Lỗi là lỗi thật của bộ đọc loadMucGan, ném lại trong lúc dựng như server component của trang.
  const loi = await loadMucGan({ query: async () => { throw new Error("db hỏng") } }).then(() => null, (e: Error) => e)
  assert.ok(loi, "bộ đọc phải ném lỗi")
  const Khoi = ({ hong }: { hong: boolean }) => { if (hong) throw loi; return <p>có số</p> }
  const dung = async (hong: boolean) => {
    const root = createRoot(dom.window.document.getElementById("root")!, { onCaughtError() {}, onUncaughtError() {} })
    await React.act(async () => root.render(<AppRouterContext.Provider value={ROUTER as never}>
      <RegionError what="số mức gắn"><Khoi hong={hong} /></RegionError><p>phần khác</p></AppRouterContext.Provider>))
    const t = dom.window.document.getElementById("root")!.textContent ?? ""
    await React.act(async () => root.unmount())
    return t
  }
  const do_ = await dung(true)
  assert.ok(do_.includes("Không tải được số mức gắn") && do_.includes("Thử lại") && do_.includes("phần khác"), do_)
  const xanh = await dung(false)
  assert.ok(xanh.includes("có số") && !xanh.includes("Thử lại"), xanh)
})

/** Dựng khung trong jsdom với router ghi lại mọi lời gọi replace. */
async function veDom(data: MucGanData, nguon: string, loai: string, truyVan: string) {
  const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://localhost:3462/ops/quality", pretendToBeVisual: true })
  Object.assign(globalThis, { window: dom.window, self: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement,
    Element: dom.window.Element, Node: dom.window.Node, getComputedStyle: dom.window.getComputedStyle.bind(dom.window), IS_REACT_ACT_ENVIRONMENT: true })
  if (!("ResizeObserver" in globalThis)) Object.assign(globalThis, { ResizeObserver: class { observe() {} unobserve() {} disconnect() {} } })
  Object.assign(dom.window, { ResizeObserver: (globalThis as Record<string, unknown>).ResizeObserver })
  Object.assign(dom.window.Element.prototype, { getAnimations: () => [] })
  const React = await import("react")
  const { createRoot } = await import("react-dom/client")
  const { PathnameContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime")
  const goi: string[] = []
  const goc = dom.window.document.getElementById("root")!
  const root = createRoot(goc)
  await React.act(async () => root.render(
    <AppRouterContext.Provider value={{ ...ROUTER, replace: (u: string) => goi.push(u) } as never}>
      <PathnameContext.Provider value="/ops/quality"><SearchParamsContext.Provider value={new URLSearchParams(truyVan) as never}>
        <MucGan data={data} nguon={nguon} loai={loai} areaNames={TEN} />
      </SearchParamsContext.Provider></PathnameContext.Provider></AppRouterContext.Provider>))
  return { goi, goc, dong: () => React.act(async () => root.unmount()) }
}

test("DA14-AC-6 bấm Tabs thật: ghi ?muc-gan= và ?muc-gan-loai= qua router, giữ tham số khác", coDb, async () => {
  const { goi, goc, dong } = await veDom(await dungDong(), "S06", "*", "lat-do=toa&muc-gan=S06")
  const { act } = await import("react")
  for (const chuTab of ["Căn hộ", "S05"]) {
    const el = [...goc.querySelectorAll('[role="tab"]')].find((x) => x.textContent === chuTab)
    assert.ok(el, `không thấy tab ${chuTab}`)
    await act(async () => { (el as HTMLElement).click() })
  }
  assert.deepEqual(goi, ["/ops/quality?lat-do=toa&muc-gan=S06&muc-gan-loai=apartment", "/ops/quality?lat-do=toa&muc-gan=S05"])
  await dong()
})

test("DA14-AC-6 nhãn tám mức viết cứng; mặc định nguồn S03, loại tất cả", () => {
  assert.deepEqual(MUC_GAN.map((m) => NHAN_MUC_GAN[m]), ["Căn", "Trục", "Toà", "Phân khu", "Dự án", "Phường", "Chỉ tới tỉnh", "Chưa có khu vực"])
  assert.deepEqual([nguonMucGan(undefined), nguonMucGan("S99"), nguonMucGan("S05"), nguonMucGan("S06")], ["S03", "S03", "S05", "S06"])
  assert.deepEqual([loaiMucGan(undefined), loaiMucGan("apartment"), loaiMucGan("A;B")], ["*", "apartment", "*"])
})

test("DA14-AC-6 báo chưa đủ ngày: 2 ngày hiện, 3 ngày và 7 ngày không; dòng thật có 7 ngày", coDb, async () => {
  const data = await dungDong()
  assert.equal(data.so_ngay_ls, 7)
  const co = (n: number) => ve({ ...data, canh_bao: [], so_ngay_ls: n }, "S06").includes("data-muc-gan-chua-du-ngay")
  assert.deepEqual([0, 2, 3, 6, 7].map(co), [true, true, false, false, false])
})

test("DA14-AC-6 cảnh báo của S06 căn hộ không lọt sang nguồn S03 hay loại Nhà riêng", coDb, async () => {
  const data = await dungDong()
  for (const [n, l] of [["S03", "*"], ["S05", "*"], ["S06", "house"]]) {
    const h = ve(data, n, l)
    assert.ok(!h.includes("data-muc-gan-canh-bao") && !h.includes("data-muc-gan-badge"), `${n} ${l}: không được có cảnh báo`)
  }
  for (const l of ["*", "apartment"]) assert.ok(ve(data, "S06", l).includes("data-muc-gan-canh-bao"), `S06 ${l}: phải có cảnh báo`)
})

test("DA14-AC-6 nút trong trạng thái trống bấm được: loại trống về Tất cả loại, nguồn trống về S03", coDb, async () => {
  const data = await dungDong()
  for (const [n, l, chuNut, mong] of [["S03", "house", "Tất cả loại", "/ops/quality"], ["S05", "*", "Về S03", "/ops/quality"]] as const) {
    const { goi, goc, dong } = await veDom(data, n, l, `${n === "S03" ? "" : `muc-gan=${n}`}${l === "*" ? "" : "&muc-gan-loai=" + l}`)
    const nut = [...goc.querySelectorAll("[data-muc-gan-loai-trong] button")].find((x) => x.textContent === chuNut)
    assert.ok(nut, `${n} ${l}: thiếu nút ${chuNut} trong trạng thái trống`)
    await (await import("react")).act(async () => { (nut as HTMLElement).click() })
    assert.deepEqual(goi, [mong])
    await dong()
  }
})

test("DA14-AC-6 tham số URL của hai hàng chọn", () => {
  assert.equal(thamSoMucGan("", "muc-gan", "S06", "S03"), "?muc-gan=S06")
  assert.equal(thamSoMucGan("muc-gan=S06", "muc-gan-loai", "apartment", "*"), "?muc-gan=S06&muc-gan-loai=apartment")
  assert.equal(thamSoMucGan("muc-gan=S06&muc-gan-loai=apartment", "muc-gan", "S05", "S03"), "?muc-gan=S05", "đổi nguồn bỏ loại")
  assert.equal(thamSoMucGan("lat-do=toa&muc-gan=S06", "muc-gan", "S03", "S03"), "?lat-do=toa", "giữ tham số khác, bỏ khoá mặc định")
  assert.equal(gomMucGan([]), null)
})

// ---------- AC-7: phiếu tin của Dòng chảy ----------
test("DA14-AC-7 phiếu tin: tin chỉ tới tỉnh có ward rỗng và market là tỉnh; levelOf xếp B0; tin khu cấp phường lên B1", coDb, async () => {
  const { makeFlowSchema, inSchema, NOW } = await import("./ops-dong-chay-fixture")
  const { getDataFlow } = await import("../src/lib/data-flow-queries")
  const { levelOf } = await import("../src/lib/data-level")
  const sch = `${S}_df`
  const IN = "2026-10-24T09:00:00"
  await makeFlowSchema(admin as never, sch, { offers: [
    ["t-tinh", "S03", "sale", "apartment", 3e9, 70, "vn-hanoi", IN, [], false],
    ["t-phuong", "S03", "sale", "apartment", 3e9, 70, "vn-hanoi-a", IN, [], false],
  ], ads: 0 })
  try {
    const df = await inSchema(sch, (k) => getDataFlow("all", { now: NOW, mode: "local", query: (t, v) => k.query(t, v) }))
    const r = Object.fromEntries(df.records.map((x) => [x.offerId, x]))
    assert.equal(r["t-tinh"].ward, null, "ward: tin chỉ tới tỉnh không có phường")
    assert.equal(r["t-tinh"].market, "Hà Nội", "market: tỉnh hiện ở Thị trường")
    assert.equal(r["t-phuong"].ward, "Phường A")
    const lv = (x: (typeof df.records)[number]) => levelOf({ kind: x.kind, propertyType: x.propertyType, priceVnd: x.priceVnd, areaM2: x.areaM2, ward: x.ward, located: false })
    assert.deepEqual([lv(r["t-tinh"]), lv(r["t-phuong"])], ["B0", "B1"])
    // Chiều đỏ trên cùng lược đồ: câu phiếu tin bỏ lọc khu cấp phường (luật cũ) thì tin chỉ tới tỉnh mang tên tỉnh ở «Phường».
    const cu = await inSchema(sch, (k) => getDataFlow("all", { now: NOW, mode: "local",
      query: (t, v) => k.query(t.replace("CASE WHEN a.region_type = 'submarket' THEN a.name END AS ward", "a.name AS ward"), v) }))
    const tinhCu = cu.records.find((x) => x.offerId === "t-tinh")
    assert.equal(tinhCu?.ward, "Hà Nội", "đối chứng: bỏ lọc submarket thì phép kiểm ward ở trên phải đỏ")
  } finally {
    await admin!.query(`DROP SCHEMA IF EXISTS "${sch}" CASCADE`)
  }
})
