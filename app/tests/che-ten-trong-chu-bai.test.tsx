// HT95 che-ten-nguon-trong-chu-bai: chữ người đăng viết trên các trang Ops hiện mã S0x thay tên nguồn thật. Chạy trên DB trắng dựng từ
// db/migrations (khuôn gia-tot-du-an-fixture), qua hàm đọc và route thật. Mọi tên nguồn là tên BỊA, mỗi ô một tên riêng để biết đúng ô nào lọt;
// kỳ vọng viết tay. Mỗi phép đo có bản đột biến đỏ trên cùng dữ liệu.
import assert from "node:assert/strict"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { after, before, test } from "node:test"
import { pathToFileURL } from "node:url"
import { JSDOM } from "jsdom"
import type pg from "pg"
import type { ReactElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"

import type { User } from "../src/lib/auth"
import type { DataFlow } from "../src/lib/data-flow-queries"
import { thieuGi, type DealChiTiet, type ThamSoDeal } from "../src/lib/deals-chi-tiet"
import type { DoiChieu } from "../src/lib/labels-luot-hai"
import type { RawLabels } from "../src/lib/labels-normalize"
import type { TinGan } from "../src/lib/labels-queries"
import { taoNguoi } from "./helpers/phien-thu"

const APP = path.join(import.meta.dirname, "..")
const LAT = "ht95-thu", LAT_NHAP = "s03-cuon-chieu"

/** Tên bịa của từng ô. `mã` là mã phải hiện thay nó. */
const TEN = {
  bai: ["S71", "Zorvabai"], nhom: ["S72", "Quixonhom"], nhap: ["S73", "Plimtanhap"], nhomMoi: ["S74", "Vexorimoi"],
  bai2: ["S75", "Drovahai"], nhom2: ["S76", "Kelumhai"], the: ["S77", "Morbithe"], toa: ["S78", "Fendatoa"], tang: ["S79", "Gorvitang"],
  nguoi: ["S80", "Hulpanguoi"], nhan: ["S81", "Jibronhan"], lyDo: ["S82", "Naxolydo"], ghi: ["S83", "Pravoghi"],
  dBlock: ["S84", "Rukadtoa"], dFloor: ["S85", "Sibedtang"], dStreet: ["S86", "Tolmduong"], dDistrict: ["S87", "Uvardkhu"],
  soNha: ["S88", "Qix"], dai: ["S89", "Nhà Rồng Zorvane"], thu: ["S90", "Cindothu"], kepA: ["S91", "Eskarikep"],
} as const
const ma = (k: keyof typeof TEN) => TEN[k][0]
const ten = (k: keyof typeof TEN) => TEN[k][1]
const MOI_TEN = Object.values(TEN).map(([, t]) => t.toLowerCase())
/** Tên bịa còn nằm trong một giá trị bất kỳ. Trả tên ô, để thông điệp nói đúng chỗ lọt. */
const conTen = (v: unknown) => {
  const chu = (typeof v === "string" ? v : JSON.stringify(v) ?? "").normalize("NFC").toLowerCase()
  return Object.keys(TEN).filter((_, i) => chu.includes(MOI_TEN[i]))
}

// ---- bản chép có đột biến ----
const CHEP = path.join(APP, ".next", "cache", `ht95-${process.pid}`)
let soBan = 0
/** Chép một tệp của app, đổi các đoạn nêu trong `doi`; import trỏ về tệp thật, trừ tệp có trong `thay` (đường tương đối app → URL bản chép). */
function chep(rel: string, doi: [string, string][] = [], thay: Record<string, string> = {}): string {
  let src = readFileSync(path.join(APP, rel), "utf8")
  for (const [tu, thanh] of doi) {
    assert.ok(src.includes(tu), `đột biến không áp được ở ${rel}: ${tu}`)
    src = src.replaceAll(tu, thanh)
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
  writeFileSync(f, rel.endsWith("x") ? `import React from "react"\n${src}` : src)
  return pathToFileURL(f).href
}
const CHE = "src/lib/che-chu-bai.ts", LQ = "src/lib/labels-queries.ts", LH = "src/lib/labels-luot-hai.ts", DEALS = "src/lib/deals.ts"
const DFQ = "src/lib/data-flow-queries.ts", DFC = "src/components/ops/data-flow/data-flow-content.tsx"
const CQ = "src/lib/collections-queries.ts", ROUTE = "src/app/api/v1/ops/labels/route.ts", LC = "src/components/ops/labels/labels-content.tsx"
const THAN_CHE = "return maskSourceNames(chu, so)"
/** «Cây không che»: hàm che trả nguyên chữ. */
const khongChe = () => ({ [CHE]: chep(CHE, [[THAN_CHE, "return void so, chu ?? null"]]) })
/** Hàm che xoá cả ô khi ô có tên, thay vì đổi thành mã. */
const traRong = () => ({ [CHE]: chep(CHE, [[THAN_CHE, 'return maskSourceNames(chu, so) === chu ? chu : chu == null ? null : ""']]) })

// ---- DB ----
type Fx = { dungMau: () => Promise<void>; dbCa: () => Promise<pg.Client>; donHet: () => Promise<void>; MAY_CHU?: string }
let fx: Fx
let c: pg.Client
let pool: pg.Pool
let nguoi: { id: string; email: string; cookie: string }
const USER = (): User => ({ id: nguoi.id, email: nguoi.email, plan: "free", role: "ops" }) as User
const chen = async (bang: string, dong: Record<string, unknown>) => {
  const k = Object.keys(dong)
  const { rows } = await c.query(`INSERT INTO ${bang} (${k.map((x) => `"${x}"`).join(", ")}) VALUES (${k.map((_, i) => `$${i + 1}`).join(", ")}) RETURNING *`, Object.values(dong))
  return rows[0]
}
const gio = (phut: number) => new Date(Date.now() - 3_600_000 + phut * 60_000).toISOString()
const bai = (id: string, text: string, them: Record<string, unknown> = {}) =>
  chen("stg_zalo_posts", { post_id: id, snapshot_id: "ht95-snap", group_name: "Nhóm thử", text, posted_at: gio(0), captured_at: gio(0), ...them })
const tin = (id: string, them: Record<string, unknown> = {}) => chen("sale_offer_records", {
  offer_id: id, source: "S03", kind: "sale", property_type: "apartment", price_vnd: 2_000_000_000, area_m2: 50, price_perm2: 40_000_000, bedrooms: 2, area_id: "ht95-a",
  first_seen: gio(0), last_seen: gio(0), post_ids: [], price_tier: "P1", confidence: "high", n_reposts: 1, ...them,
})
const muc = async (lat: string, ref: string, them: Record<string, unknown> = {}) =>
  Number((await chen("eval_label_items", { lat, source_code: "S03", ref_id: ref, text_hash: `h-${lat}-${ref}`, split: "dev", double_label: false, seed: "ht95", ...them })).item_id)

/** Thư mục nhà thử: trang Thu thập đọc nhật ký cổng, cấu hình và lệnh `openclaw` ở đây; đặt trước mọi import mã app. */
const NHA = mkdtempSync(path.join(tmpdir(), "ht95-nha-"))
const NHAT_KY = path.join(NHA, ".openclaw/logs/oneinvest-zalo-pipe.log")
const nhaCu = process.env.HOME
before(async () => {
  const khung = await import(pathToFileURL(path.join(APP, "../pipeline/scripts/gia-tot-du-an-fixture.itest.mjs")).href)
  fx = khung as Fx
  await fx.dungMau()
  c = await fx.dbCa()
  const { MAY_CHU } = await import(pathToFileURL(path.join(APP, "../pipeline/scripts/db-thu-dbv.mjs")).href) as { MAY_CHU: string }
  const { rows } = await c.query("SELECT current_database() AS db")
  process.env.DATABASE_URL = `${MAY_CHU}/${rows[0].db}` // pool của app đọc lúc import, mọi import mã app đọc DB đều ở sau dòng này
  delete process.env.VERCEL
  process.env.HOME = NHA
  for (const d of ["logs", "bin"]) mkdirSync(path.join(NHA, ".openclaw", d), { recursive: true })
  writeFileSync(NHAT_KY, "")
  pool = (await import("../src/lib/db")).pool as unknown as pg.Pool
  await c.query("UPDATE source_registry SET real_name = NULL, source_ids = '{}', match_whole = false")
  for (const [code, t] of Object.values(TEN)) await chen("source_registry", { code, label_vi: "Nguồn thử", real_name: t })
  for (const id of ["ht95-snap", "ht95-zalo-agent"]) await chen("airbnb_snapshots", { snapshot_id: id, city: "vn", source: "ht95-thu", manifest: "{}" })
  await chen("areas", { id: "ht95-t", region_type: "market", name: "Tỉnh thử", country_code: "vn" })
  await chen("areas", { id: "ht95-a", parent_id: "ht95-t", region_type: "submarket", name: "Phường thử", country_code: "vn" })
  nguoi = await taoNguoi(c, "ops")
})
after(async () => {
  rmSync(CHEP, { recursive: true, force: true })
  process.env.HOME = nhaCu
  rmSync(NHA, { recursive: true, force: true })
  await pool?.end().catch(() => {})
  await fx?.donHet()
})

// ---- AC-2 ----
type Dfc = { DataFlowContent: (p: { window: "all"; nowMs: number; getUser: () => Promise<User | null> }) => Promise<ReactElement<{ flow: DataFlow }>> }
const dungDf = async (url = pathToFileURL(path.join(APP, DFC)).href) =>
  (await ((await import(url)) as Dfc).DataFlowContent({ window: "all", nowMs: Date.now(), getUser: async () => USER() })).props.flow

test("HT95-AC-2 đoạn hiện ra là 600 ký tự đầu của bài đã che, tên nằm ở mốc cắt không còn mẩu nào", async () => {
  const dem = (n: number) => "can ho dep ".repeat(Math.ceil(n / 11)).slice(0, n)
  assert.equal([...ten("dai")].length, 16)
  const bon: { id: string; goc: string; ky: string; vat: boolean }[] = []
  for (let vt = 580; vt <= 600; vt++) for (const dang of ["NFC", "NFD"] as const) {
    const goc = dem(vt - 1) + ten("dai").normalize(dang) + dem(230)
    bon.push({ id: `ac2-${vt}-${dang}`, goc, ky: [...(dem(vt - 1) + ma("dai") + dem(230))].slice(0, 600).join(""), vat: vt >= 585 })
  }
  // Nhiều tên dài ở đầu bài: 800 ký tự gốc che xong còn dưới 600, đoạn hiện ra vẫn phải đủ 600.
  const day = `${ten("dai")} `.repeat(45) + dem(900)
  bon.push({ id: "ac2-day", goc: day, ky: day.replaceAll(ten("dai"), ma("dai")).slice(0, 600), vat: false })
  // Không có tên nguồn: đúng bằng câu cắt của Postgres, kể cả bài có biểu tượng cảm xúc (một ký tự, hai đơn vị mã).
  for (const [id, goc] of [["ac2-thuong", "Căn hộ đẹp, giá tốt. ".repeat(50)], ["ac2-cam-xuc", `${dem(590)}${"🏠".repeat(40)}${dem(300)}`], ["ac2-ngan", "bài ngắn"]])
    bon.push({ id, goc, ky: (await c.query("SELECT left($1::text, 600) AS t", [goc])).rows[0].t, vat: false })
  assert.equal(bon.filter((x) => x.vat).length, 32)
  for (const x of bon) { await bai(x.id, x.goc); await tin(x.id, { post_ids: [x.id] }) }

  const kiem = (flow: DataFlow, x: (typeof bon)[number]) => assert.equal(flow.records.find((r) => r.offerId === x.id)?.postText, x.ky, "HT95: còn mẩu tên ở mốc cắt")
  const that = await dungDf()
  for (const x of bon) kiem(that, x)

  const cat = chep(DFQ, [["SELECT s.text, s.group_name FROM", "SELECT left(s.text, 600) AS text, s.group_name FROM"]])
  const dot = await dungDf(chep(DFC, [], { [DFQ]: cat }))
  for (const x of bon.filter((y) => y.vat)) assert.throws(() => kiem(dot, x), /HT95: còn mẩu tên ở mốc cắt/, `chiều đỏ không đỏ: ${x.id}`)
  await c.query("DELETE FROM sale_offer_records WHERE offer_id LIKE 'ac2-%'")
})

// ---- AC-3, AC-4 ----
type Lq = typeof import("../src/lib/labels-queries")
type Lh = typeof import("../src/lib/labels-luot-hai")
type Nhan = { lq: Lq; lh: Lh; route: { GET: (r: Request) => Promise<Response>; POST: (r: Request) => Promise<Response> } }
const nhanThat = async (): Promise<Nhan> => ({ lq: await import("../src/lib/labels-queries"), lh: await import("../src/lib/labels-luot-hai"), route: await import("../src/app/api/v1/ops/labels/route") })
/** Ba tệp của Gắn nhãn với đột biến; `thay` thay cả hàm che dùng chung. */
async function nhanDot(o: { lq?: [string, string][]; lh?: [string, string][]; thay?: Record<string, string> }): Promise<Nhan> {
  const lq = chep(LQ, o.lq, o.thay)
  return { lq: await import(lq), lh: await import(chep(LH, o.lh, o.thay)), route: await import(chep(ROUTE, [], { [LQ]: lq })) }
}
const goiGet = (n: Nhan, lat: string) => n.route.GET(new Request(`http://localhost/api/v1/ops/labels?lat=${lat}`, { headers: { cookie: nguoi.cookie } }))

let dungLat: Promise<{ i1: number; i2: number }> | null = null
/** Lát theo nhóm hai bài (bài 2 đã lưu nhãn, để mở lượt hai) và lát có nháp máy một bài. */
const lat = () => (dungLat ??= (async () => {
  await bai("l1", `Bán căn hai phòng ngủ, xem thêm ở ${ten("bai")} nhé`, { group_name: `Hội ${ten("nhom")} A`, captured_at: gio(1) })
  await bai("l2", `Căn góc đăng trên ${ten("bai2")}`, { group_name: `Hội ${ten("nhom2")} B`, captured_at: gio(2) })
  await bai("l3", "Căn thử", { group_name: `Hội ${ten("nhomMoi")} C`, captured_at: gio(3) })
  // Mã nhóm do máy cấp lúc chèn.
  const { unit_code: stratum } = await chen("collection_units", { source_code: "S03", group_key: "g-ht95", name: "Nhóm thử", note: `Nhóm của ${ten("the")}` })
  const i1 = await muc(LAT, "l1", { stratum })
  const i2 = await muc(LAT, "l2", { stratum })
  await muc(LAT, "l3", { stratum })
  // Toà khớp và mang tên; tầng lệch và mang tên; người bán lệch, một bên có tên; dự án chỉ người gắn có.
  await tin("l2-tin", { post_ids: ["l2"], block_raw: `Toà ${ten("toa")}`, floor_raw: `Tầng ${ten("tang")} 5`, seller_name: `Anh ${ten("nguoi")}`, bedrooms: 2 })
  for (const [field, value] of [["building", `toà ${ten("toa").toLowerCase()}`], ["floor", `tầng ${ten("tang").toLowerCase()} 7`], ["seller_name", "chị lan"],
    ["project", `khu ${ten("nhan").toLowerCase()}`], ["property_type", "apartment"], ["bedrooms", "2"]])
    await chen("eval_labels", { item_id: i2, labeler_id: nguoi.id, field, value })
  await chen("eval_label_reasons", { item_id: i2, labeler_id: nguoi.id, reason: `Thấy ở ${ten("lyDo")}` })
  await chen("eval_label_cases", { item_id: i2, labeler_id: nguoi.id, case_kind: null, note: `Hỏi ${ten("ghi")}` })
  await bai("n1", "Bài có nháp", { group_name: "Nhóm nháp" })
  await muc(LAT_NHAP, "n1", { stratum: "2026-12-25", draft: JSON.stringify({ hien: "e1", cach_doc: { e1: { trang_thai: "co", o: { project: `Khu ${ten("nhap")}`, building: "S5.03" } } } }) })
  return { i1, i2 }
})())

const oBangSo = (d: DoiChieu | null, f: string) => d?.cuaToi.find((x) => x.field === f)?.value
/** Dấu lệch «Bộ đọc» của từng dòng trên bảng so, đọc từ HTML dựng bằng thành phần thật. */
async function dauLech(d: DoiChieu): Promise<string> {
  const { BangSo } = await import("../src/components/ops/labels/bang-so")
  const doc = new JSDOM(renderToStaticMarkup(<BangSo d={d} />)).window.document
  const dong = [...doc.querySelectorAll("tr[data-field]")]
  assert.ok(dong.length >= 20, "bảng so không dựng đủ dòng")
  return dong.filter((r) => r.querySelectorAll("td")[2].querySelector('[data-slot="badge"]')).map((r) => r.getAttribute("data-field")).join(",")
}

test("HT95-AC-3 mọi chữ của Gắn nhãn hiện mã; ô nháp mang tên bỏ trống; dấu khớp, lệch giữ nguyên", async () => {
  const { i2 } = await lat()
  const kiem = async (n: Nhan) => {
    const t = await n.lq.tinKe(nguoi.id, LAT), nhom = await n.lq.nhomCuaLat(nguoi.id, LAT), bang = await n.lh.bangTruongHop(LAT)
    const d = await n.lh.doiChieu(nguoi.id, i2), nh = await n.lq.tinKe(nguoi.id, LAT_NHAP)
    // Mười bốn ô, chuỗi viết tay.
    const KY: [string, unknown, unknown][] = [
      ["chữ bài", t?.text, "Bán căn hai phòng ngủ, xem thêm ở S71 nhé"], ["tên nhóm", t?.groupName, "Hội S72 A"], ["nháp", nh?.nhap?.o, { building: "S5.03" }],
      ["chọn nhóm", nhom.map((x) => x.ten), ["Hội S74 C"]], ["bảng trường hợp", bang.map((x) => x.ten), ["Hội S74 C"]],
      ["lượt hai: chữ bài", d?.text, "Căn góc đăng trên S75"], ["lượt hai: tên nhóm", d?.groupName, "Hội S76 B"], ["lượt hai: thẻ nhóm", d?.the, "Nhóm của S77"],
      ["lượt hai: toà", d?.boDoc?.building, "toà S78"], ["lượt hai: tầng", d?.boDoc?.floor, "tầng S79 5"], ["lượt hai: người bán", d?.boDoc?.seller_name, "anh S80"],
      ["lượt hai: nhãn đã lưu", [oBangSo(d, "building"), oBangSo(d, "floor"), oBangSo(d, "seller_name"), oBangSo(d, "project")], ["toà S78", "tầng S79 7", "chị lan", "khu S81"]],
      ["lượt hai: lý do", d?.lyDo, "Thấy ở S82"], ["lượt hai: ghi chép", d?.truongHop.map((x) => x.note), ["Hỏi S83"]],
    ]
    assert.equal(KY.length, 14)
    for (const [o, co, ky] of KY) assert.deepEqual(co, ky, `HT95 ô «${o}»`)
    assert.deepEqual([oBangSo(d, "property_type"), oBangSo(d, "bedrooms"), d?.boDoc?.property_type], ["apartment", "2", "apartment"])
    // Dấu tính từ giá trị gốc: tầng và người bán lệch; toà, loại hình, phòng ngủ khớp. Ô máy đọc mà người gắn chưa có cũng là lệch.
    assert.equal(await dauLech(d!), "listing_intent,kind,floor,area_m2,price_min_vnd,price_max_vnd,seller_name", "HT95 dấu khớp, lệch đổi")
    assert.deepEqual(conTen([t, nhom, bang, d, nh]), [], "HT95 còn tên ở ô")
    for (const l of [LAT, LAT_NHAP]) {
      const res = await goiGet(n, l)
      assert.equal(res.status, 200)
      const than = await res.text()
      assert.ok((JSON.parse(than) as { tin: TinGan }).tin.text.length > 5, "API không trả bài")
      assert.deepEqual(conTen(than), [], "HT95 lời đáp API còn tên")
    }
  }
  await kiem(await nhanThat())

  // Bỏ che từng ô: phải đỏ và nêu đúng ô ấy.
  const BO: [string, "lq" | "lh", string, string][] = [
    ["chữ bài", "lq", "cheChu(the.text, so)", "the.text"], ["tên nhóm", "lq", "groupName: cheChu(r.group_name, so)", "groupName: r.group_name"],
    ["nháp", "lq", "boONhapCoTen(nhapChoLat(lat, r.draft), so)", "nhapChoLat(lat, r.draft)"], ["chọn nhóm", "lq", "cheChu(r.group_name ?? r.stratum, so)", "(r.group_name ?? r.stratum)"],
    ["bảng trường hợp", "lh", "cheChu(r.group_name ?? r.stratum, so)", "(r.group_name ?? r.stratum)"], ["lượt hai: chữ bài", "lh", "che(hien.text)", "hien.text"],
    ["lượt hai: tên nhóm", "lh", "che(b.group_name)", "b.group_name"], ["lượt hai: thẻ nhóm", "lh", "che(the.rows[0]?.note || null)", "(the.rows[0]?.note || null)"],
    ["lượt hai: toà", "lh", "che(chu(o.block_raw))", "chu(o.block_raw)"], ["lượt hai: tầng", "lh", "che(chu(o.floor_raw))", "chu(o.floor_raw)"],
    ["lượt hai: người bán", "lh", "che(chu(o.seller_name))", "chu(o.seller_name)"], ["lượt hai: nhãn đã lưu", "lh", "O_CHU.has(r.field) ? che(r.value) : r.value", "r.value"],
    ["lượt hai: lý do", "lh", "che(lyDo.rows[0]?.reason)", "(lyDo.rows[0]?.reason ?? null)"], ["lượt hai: ghi chép", "lh", "note: che(r.note)", "note: r.note"],
  ]
  assert.equal(BO.length, 14)
  for (const [o, tep, tu, thanh] of BO) await assert.rejects(kiem(await nhanDot({ [tep]: [[tu, thanh]] })), (e: Error) => e.message.includes(`HT95 ô «${o}»`), `chiều đỏ không đỏ: ${o}`)
  await assert.rejects(kiem(await nhanDot({ thay: traRong() })), /HT95 ô «chữ bài»/, "chiều đỏ không đỏ: trả rỗng")
  // Chỉ che cột máy đọc: ô toà đang khớp thành ô lệch.
  const lech = await (await nhanDot({ lh: [["O_CHU.has(r.field) ? che(r.value) : r.value", "r.value"]] })).lh.doiChieu(nguoi.id, i2)
  assert.match(await dauLech(lech!), /building/, "chiều đỏ không đỏ: che một cột")
})

test("HT95-AC-4 lưu đúng chữ người gắn gõ, phép kiểm so với bài gốc, nháp không ghi mã", async () => {
  await lat()
  const RONG: RawLabels = Object.fromEntries((await import("../src/lib/labels-normalize")).LABEL_FIELDS_NHOM.map((f) => [f, f === "multi_unit" ? { value: "no" } : { not_stated: true }])) as RawLabels
  let so = 0
  /** Một bài mới của lát nháp, gửi qua route; trả mã trạng thái và các ô có giá trị trong DB. */
  const gui = async (n: Nhan, doi: RawLabels, them: { reason?: string; draft?: string } = {}) => {
    const ref = `g${++so}`
    await bai(ref, `Bán căn khu ${ten("bai")} Riverside`)
    const id = await muc(LAT_NHAP, ref, { stratum: "2026-12-24", draft: them.draft ?? null })
    const res = await n.route.POST(new Request("http://localhost/api/v1/ops/labels", { method: "POST", headers: { "content-type": "application/json", cookie: nguoi.cookie },
      body: JSON.stringify({ lat: LAT_NHAP, item_id: id, values: { ...RONG, ...doi }, reason: them.reason }) }))
    const { rows } = await c.query("SELECT field, value FROM eval_labels WHERE item_id = $1", [id])
    return { ma: res.status, dong: rows.length, o: Object.fromEntries(rows.filter((r) => r.value !== null).map((r) => [r.field, r.value])) }
  }
  const kiemGoc = async (n: Nhan) => {
    const g = await gui(n, { project: { value: `Khu ${ten("bai")} Riverside`, basis: "chu_bai" }, unit_number: { value: `${ten("bai")}-12A`, basis: "anh" } })
    assert.equal(g.ma, 200, "HT95 giá trị có trong bài gốc bị từ chối")
    assert.deepEqual(g.o, { multi_unit: "no", project: "khu zorvabai riverside", unit_number: "Zorvabai-12A" })
  }
  const that = await nhanThat()
  await kiemGoc(that)
  const maChuBai = await gui(that, { project: { value: "Khu S71 Riverside", basis: "chu_bai" } })
  assert.deepEqual([maChuBai.ma, maChuBai.dong], [400, 0], "mã S0x với căn cứ «Chữ bài» phải bị từ chối, không ghi dòng nào")
  const maKhac = await gui(that, { project: { value: "Khu S71 Riverside", basis: "kien_thuc_nghe" } }, { reason: "đoán" })
  assert.deepEqual([maKhac.ma, maKhac.o.project], [200, "khu s71 riverside"])

  const nhapDb = JSON.stringify({ hien: "e1", cach_doc: { e1: { trang_thai: "co", o: { project: `Khu ${ten("nhap")}`, building: "S5.03" } } } })
  /** Gửi nguyên nháp nhận được, như người gắn bấm Lưu mà không sửa gì. */
  const kiemNhap = async (n: Nhan) => {
    await c.query("DELETE FROM eval_label_items WHERE lat = $1", [LAT_NHAP])
    await bai(`nguon-${++so}`, "Bài có nháp")
    await muc(LAT_NHAP, `nguon-${so}`, { stratum: "2026-12-25", draft: nhapDb })
    const t = await n.lq.tinKe(nguoi.id, LAT_NHAP)
    assert.equal(t?.nhap?.o.building, "S5.03", "nháp không tới người gắn")
    const kq = await gui(n, Object.fromEntries(Object.entries(t.nhap.o).map(([f, v]) => [f, { value: v ?? "", basis: "anh" }])) as RawLabels)
    assert.equal(kq.ma, 200)
    assert.deepEqual(kq.o, { multi_unit: "no", building: "s5.03" }, "HT95 nháp ghi mã hay tên nguồn vào nhãn")
  }
  await kiemNhap(that)

  const chuDaChe = await nhanDot({ lq: [["rows[0] ? { text: rows[0].text ?? \"\", stratum", "rows[0] ? { text: cheChu(rows[0].text, await docSoTenBatBuoc()) ?? \"\", stratum"]] })
  await assert.rejects(kiemGoc(chuDaChe), /HT95 giá trị có trong bài gốc bị từ chối/, "chiều đỏ không đỏ: kiểm với chữ đã che")
  const cheNhap = await nhanDot({ thay: { [CHE]: chep(CHE, [["Object.entries(nhap.o).filter(([, v]) => v === null || cheChu(v, so) === v)", "Object.entries(nhap.o).map(([f, v]) => [f, cheChu(v, so)])"]]) } })
  await assert.rejects(kiemNhap(cheNhap), /HT95 nháp ghi mã/, "chiều đỏ không đỏ: che nháp thay vì bỏ ô")
})

// ---- AC-5 ----
type Deals = typeof import("../src/lib/deals")
const TS: ThamSoDeal = { location: null, project: null, type: null, kind: "sale", tab: "all", page: 1, size: 15 }
const CAN = ["d1", "d2", "d3"]
let dungCan: Promise<void> | null = null
/** Ba căn cùng tiêu chí mang tên ở cả bốn ô (d3 cần xác minh) và một căn trống cả bốn ô. */
const can = () => (dungCan ??= (async () => {
  await c.query("DELETE FROM sale_offer_records")
  for (const [i, id] of [...CAN, "d-trong"].entries()) {
    const co = id !== "d-trong"
    await bai(`p-${id}`, "bài thử")
    await tin(id, { post_ids: [`p-${id}`], ...(co ? { block_raw: `Toà ${ten("dBlock")}`, floor_raw: `Tầng ${ten("dFloor")}`, street_raw: `Đường ${ten("dStreet")}`, district_raw: `Khu ${ten("dDistrict")}` } : {}),
      street_number: `${ten("soNha")} 12`, unit_number: `Căn ${ten("dBlock")}-06` })
    await chen("offer_price_rank", { offer_id: id, kind: "sale", property_type: "apartment", thuoc: "gia-m2", cap: "phuong", nut: "ht95-a", n: 20, trung_vi: 50_000_000, p20: 40_000_000, hang_pct: 5 + i,
      duoi_trung_vi_pct: 20 - i, nhan: "re-trong-phuong", can_xac_minh: id === "d3", run_id: "ht95" })
  }
})())
async function namDuong(m: Deals): Promise<Record<string, DealChiTiet[]>> {
  return {
    getDeals: (await m.getDeals()).rows, getDealsTrang: (await m.getDealsTrang(TS))!.rows, getDeal: [(await m.getDeal("d1")).deal!],
    getCanCungTieuChi: (await m.getCanCungTieuChi("d1", TS))!.rows, getXacMinh: (await m.getXacMinh())!.rows,
  }
}
const O_CHE = { block: "Toà S84", floor: "Tầng S85", street: "Đường S86", district: "Khu S87" } as const

test("HT95-AC-5 toà, tầng, đường, khu vực hiện mã ở năm đường đọc; số nhà, mã căn, danh sách giữ nguyên", async () => {
  await can()
  const kiem = async (m: Deals) => {
    const n = await namDuong(m)
    let che = 0, giu = 0
    for (const [duong, rows] of Object.entries(n)) {
      const co = rows.filter((d) => CAN.includes(d.offerId))
      assert.ok(co.length > 0, `${duong} không trả căn nào`)
      for (const [o, ky] of Object.entries(O_CHE)) { for (const d of co) assert.equal(d[o as keyof typeof O_CHE], ky, `HT95 ${duong} ô ${o}`); che += 1 }
      for (const d of co) assert.deepEqual([d.streetNumber, d.unit], ["Qix 12", "Căn Rukadtoa-06"], `HT95 ${duong} số nhà hay mã căn đổi`)
      giu += 2
      for (const d of rows.filter((x) => x.offerId === "d-trong")) assert.deepEqual([d.block, d.floor, d.street, d.district], [null, null, null, null])
    }
    assert.deepEqual([che, giu], [20, 10])
    return n
  }
  const that = await kiem(await import("../src/lib/deals"))
  assert.ok(that.getDealsTrang.some((d) => d.offerId === "d-trong"), "thiếu căn trống địa chỉ để đối chứng")
  const goc = await namDuong(await import(chep(DEALS, [], khongChe())))
  assert.deepEqual(conTen(goc.getDeals.map((d) => [d.block, d.floor, d.street, d.district])), ["dBlock", "dFloor", "dStreet", "dDistrict"], "cây không che phải lọt đủ bốn ô")
  const khung = (n: Record<string, DealChiTiet[]>) => Object.entries(n).map(([k, r]) => [k, r.map((d) => [d.offerId, thieuGi(d as never, { xemNoiDung: true, mayThu: true })])])
  assert.deepEqual(khung(that), khung(goc), "HT95 danh sách, thứ tự hay câu báo thiếu đổi")
  assert.ok(JSON.stringify(khung(that)).includes("Chỉ biết phường"), "không căn nào mang câu «Chỉ biết phường»")

  for (const o of Object.keys(O_CHE)) {
    await assert.rejects(kiem(await import(chep(DEALS, [[`${o}: cheChu(d.${o}, entries)`, `${o}: d.${o}`]]))), new RegExp(`HT95 getDeals ô ${o}`), `chiều đỏ không đỏ: bỏ che ${o}`)
    await assert.rejects(kiem(await import(chep(DEALS, [[`${o}: cheChu(d.${o}, entries)`, `${o}: d.${o} && ""`]]))), new RegExp(`HT95 getDeals ô ${o}`), `chiều đỏ không đỏ: xoá ${o}`)
  }
  await assert.rejects(kiem(await import(chep(DEALS, [["      floor: cheChu(d.floor, entries),", "      floor: cheChu(d.floor, entries), streetNumber: cheChu(d.streetNumber, entries),"]]))),
    /số nhà hay mã căn đổi/, "chiều đỏ không đỏ: che số nhà")
})

// ---- AC-6 ----
type Cq = typeof import("../src/lib/collections-queries")
const cqThat = pathToFileURL(path.join(APP, CQ)).href

test("HT95-AC-6 tên nhóm ở trang Thu thập hiện mã sau khi ghép; số qua cổng, tài khoản, hai nhóm trùng tên giữ nguyên", async (t) => {
  t.after(() => c.query("UPDATE source_registry SET source_ids = '{}'")) // dọn cả khi ca đỏ: AC-7 cần sổ rỗng thật
  const za = await import("../src/lib/zalo-admin")
  assert.ok(Object.values(za.zaloAdminPaths()).slice(0, 2).every((p) => p.startsWith(NHA)), "đường openclaw phải nằm trong nhà thử")
  // Hai cách viết của một nguồn: hai nhóm khác nhau che ra cùng một tên.
  await c.query("UPDATE source_registry SET source_ids = '{Ilvenkep}' WHERE code = $1", [ma("kepA")])
  const A = `Hội ${ten("thu")} Bảy`, K1 = `Hội ${ten("kepA")} Kép`, K2 = "Hội Ilvenkep Kép", CHI_NHAT_KY = `Chợ ${ten("thu")}`
  for (const [id, nhom, n] of [["t6a", A, 3], ["t6k", K1, 2], ["t6l", K2, 1]] as const) for (let i = 0; i < n; i++)
    await chen("stg_zalo_posts", { post_id: `${id}${i}`, snapshot_id: "ht95-zalo-agent", group_name: nhom, text: "bài", posted_at: gio(i), captured_at: gio(i) })
  // Dòng nhật ký dựng bằng chính khuôn của bên ghi.
  const khuon = readFileSync(path.join(APP, "../collector/openclaw/handler.js"), "utf8").match(/await log\((`post \$\{r\.status\}[^\n]*`)\);/)?.[1]
  assert.ok(khuon, "không thấy khuôn dòng «post» ở handler.js")
  const dong = new Function("r", "group", "account", "ev", "hasMedia", "mediaFacts", `return ${khuon}`) as (...a: unknown[]) => string
  const qua = (nhom: string, tk: string) => `${new Date().toISOString()} ${dong({ status: 202, body: '{"accepted":1}' }, nhom, tk, {}, false, [])}`
  writeFileSync(NHAT_KY, `${[...Array(4).fill(qua(A, "thu-1")), ...Array(2).fill(qua(K1, "thu-1")), qua(K2, "thu-2"), ...Array(5).fill(qua(CHI_NHAT_KY, "thu-2"))].join("\n")}\n`)
  // Danh bạ tài khoản: lệnh giả in đúng khuôn bảng của `openclaw directory groups list`.
  writeFileSync(path.join(NHA, ".openclaw/openclaw.json"), JSON.stringify({ channels: { zalouser: { accounts: { "thu-1": {}, "thu-2": {} } } } }))
  writeFileSync(path.join(NHA, ".openclaw/bin/openclaw"), `#!/bin/sh\ncase "$*" in *"--account thu-1"*) echo '│ group:1 │ ${A} │'; echo '│ group:2 │ ${K1} │';; *"--account thu-2"*) echo '│ group:3 │ ${K2} │';; esac\n`, { mode: 0o755 })
  for (const tk of ["default", "thu-1", "thu-2"]) await za.listZaloGroupDirectory(tk, true)

  // Nhóm chỉ có trong nhật ký xưa nay không được gán tài khoản (tài khoản lấy từ danh bạ, trước bước ghép nhật ký): vòng này giữ nguyên.
  const KY = [["Chợ S90", 0, 5, 5, null], ["Hội S90 Bảy", 3, 4, 4, "thu-1"], ["Hội S91 Kép", 1, 1, 1, "thu-2"], ["Hội S91 Kép", 2, 2, 2, "thu-1"]]
  const cua = (["thu", "kepA"] as const).map(ma)
  const kiem = async (url: string) => {
    const rows = await ((await import(url)) as Cq).getZaloGroups()
    assert.deepEqual([conTen(rows), JSON.stringify(rows).includes("Ilvenkep")], [[], false], "HT95 Thu thập: tên nhóm chưa che")
    const doc = rows.filter((r) => cua.some((m) => r.name.includes(m))).map((r) => [r.name, r.realPosts7d, r.passed, r.accepted, r.ownerAccount])
    assert.deepEqual(doc.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))), KY, "HT95 Thu thập: số hay tài khoản của nhóm lệch")
  }
  await kiem(cqThat)
  await assert.rejects(kiem(chep(CQ, [], khongChe())), /tên nhóm chưa che/, "chiều đỏ không đỏ: hàm che trả nguyên chữ")
  const truocGhep = chep(CQ, [["  for (const r of postRows.rows) {\n", "  const soTruoc = await docSourceNameEntriesVoi(pool);\n  for (const r of postRows.rows) {\n    r.group_name = cheChu(r.group_name, soTruoc);\n"]])
  await assert.rejects(kiem(truocGhep), /số hay tài khoản của nhóm lệch/, "chiều đỏ không đỏ: che trước khi ghép")
})

// ---- AC-7 ----
type HamTrang = { df: () => Promise<unknown>; nhan: () => Promise<unknown>; can: () => Promise<Record<string, DealChiTiet[]>>; thu: () => ReturnType<Cq["getZaloGroups"]>; api: () => Promise<Response> }

test("HT95-AC-7 sổ tên rỗng, vắng bảng, đọc lỗi: không trang nào hiện chữ chưa che", async () => {
  await lat()
  await can()
  await bai("s7", `Bài có ${ten("bai")}`, { group_name: `Nhóm ${ten("nhom")}` })
  await tin("s7", { post_ids: ["s7"] })
  const cauGoc = pool.query.bind(pool) as (...a: unknown[]) => unknown
  const SO: [string, () => Promise<unknown>, () => Promise<unknown>][] = [
    ["rỗng", () => c.query("CREATE TABLE so_tam AS TABLE source_registry; UPDATE source_registry SET real_name = NULL"), () => c.query("UPDATE source_registry s SET real_name = t.real_name FROM so_tam t WHERE t.code = s.code; DROP TABLE so_tam")],
    ["vắng bảng", () => c.query("ALTER TABLE source_registry RENAME TO so_an"), () => c.query("ALTER TABLE so_an RENAME TO source_registry")],
    ["đọc lỗi", async () => { (pool as { query: unknown }).query = (...a: unknown[]) => (/coalesce\(source_ids/.test(String(a[0])) ? Promise.reject(Object.assign(new Error("lỗi thử"), { code: "57014" })) : cauGoc(...a)) },
      async () => { (pool as { query: unknown }).query = cauGoc }],
  ]
  const trang = async (o: { dfc?: string; lc?: string; deals?: string; cq?: string; nhan?: Nhan } = {}): Promise<HamTrang> => {
    const lc = (await import(o.lc ?? pathToFileURL(path.join(APP, LC)).href)) as { LabelsContent: (p: { user: User; lat: string }) => Promise<ReactElement> }
    const m = (await import(o.deals ?? pathToFileURL(path.join(APP, DEALS)).href)) as Deals
    const n = o.nhan ?? (await nhanThat()), cq = (await import(o.cq ?? cqThat)) as Cq
    return { df: () => dungDf(o.dfc), nhan: async () => (await lc.LabelsContent({ user: USER(), lat: LAT })).props, can: () => namDuong(m), thu: () => cq.getZaloGroups(), api: () => goiGet(n, LAT) }
  }
  const THIEU_SO = /^Chưa có sổ tên nguồn để che chữ bài$/, DOC_LOI = /^lỗi thử$/
  /** Phải là đúng lỗi của sổ tên: lỗi khác (phiên hỏng, lát sai) nghĩa là chưa đo được trạng thái của sổ. */
  const loi = async (viec: Promise<unknown>, noi: string, mong: RegExp) => {
    const kq = await viec.then((v) => ({ v }), (e: Error) => ({ e }))
    if ("v" in kq) { assert.deepEqual(conTen(kq.v), [], `HT95 ${noi}: hiện chữ chưa che`); assert.fail(`HT95 ${noi}: không báo lỗi`) }
    assert.match(kq.e.message, mong, `HT95 ${noi}: lỗi không phải của sổ tên`)
    assert.ok(conTen(`${kq.e.message}${kq.e.stack}`).length === 0, `HT95 ${noi}: thông điệp lỗi mang tên nguồn`)
  }
  const goiApi = async (t: HamTrang) => { const r = await t.api(), than = await r.text(); assert.equal(r.status, 200, `API nhãn trả ${r.status}`); return than }
  const mongLoi = (ca: string) => (ca === "đọc lỗi" ? DOC_LOI : THIEU_SO)
  const kiem = async (t: HamTrang, ca: string) => {
    const mong = mongLoi(ca)
    await loi(t.df(), `Dòng chảy dữ liệu, sổ ${ca}`, mong)
    await loi(t.nhan(), `Gắn nhãn, sổ ${ca}`, mong)
    await loi(goiApi(t), `API nhãn, sổ ${ca}`, mong)
    const nhom = await t.thu()
    assert.ok(nhom.some((r) => r.realPosts7d + r.mockPosts7d > 0), "Thu thập: bảng nhóm phải còn dòng và còn số")
    assert.deepEqual(nhom.filter((r) => r.name !== ""), [], `HT95 Thu thập, sổ ${ca}: hiện chữ chưa che`)
    if (ca === "đọc lỗi") return loi(t.can(), `Căn giá tốt, sổ ${ca}`, mong)
    for (const [duong, rows] of Object.entries(await t.can())) for (const d of rows)
      assert.deepEqual([d.block, d.floor, d.street, d.district, d.sellerName, d.groupName, d.postTextFull], Array(7).fill(null), `HT95 Căn giá tốt ${duong}, sổ ${ca}: hiện chữ chưa che`)
  }
  const that = await trang()
  // Bản nuốt lỗi rồi trả chữ gốc, và bản lặng lẽ trả bài trống.
  const nuot = { [CHE]: chep(CHE, [["const so = await docSourceNameEntriesVoi(q)\n  if (so.length === 0) throw new Error(\"Chưa có sổ tên nguồn để che chữ bài\")\n  return so", "return docSourceNameEntriesVoi(q).catch(() => [])"], [THAN_CHE, "return maskSourceNames(chu, so) ?? chu ?? null"]]) }
  const trong = { [CHE]: chep(CHE, [["if (so.length === 0) throw new Error(\"Chưa có sổ tên nguồn để che chữ bài\")", ""]]) }
  const nhanNuot = await nhanDot({ thay: nuot }), nhanTrong = await nhanDot({ thay: trong })
  const lcCua = (thay: Record<string, string>) => chep(LC, [], { [LQ]: chep(LQ, [], thay), [LH]: chep(LH, [], thay) })
  const tNuot = await trang({ dfc: chep(DFC, [], nuot), lc: lcCua(nuot), deals: chep(DEALS, [["entries = await docSourceNameEntries();", "entries = await docSourceNameEntries().catch(() => []);"]], nuot), cq: chep(CQ, [], nuot), nhan: nhanNuot })
  const tTrong = await trang({ lc: lcCua(trong), nhan: nhanTrong })
  // Sổ lành: cùng phiên, cùng lát thì API trả 200 và chữ đã che. Thiếu vế này thì một lời gọi sai cũng «báo lỗi» như khi sổ hỏng.
  const thanLanh = await goiApi(that)
  assert.deepEqual([conTen(thanLanh), /S[78]\d/.test(thanLanh)], [[], true], "API nhãn khi sổ lành: phải có chữ đã che")
  for (const [ca, dat, go] of SO) {
    await dat()
    try {
      await kiem(that, ca)
      await assert.rejects(loi(tNuot.df(), "x", mongLoi(ca)), /hiện chữ chưa che/, `chiều đỏ không đỏ: Dòng chảy dữ liệu nuốt lỗi, sổ ${ca}`)
      await assert.rejects(loi(tNuot.nhan(), "x", mongLoi(ca)), /hiện chữ chưa che/, `chiều đỏ không đỏ: Gắn nhãn nuốt lỗi, sổ ${ca}`)
      await assert.rejects(loi(goiApi(tNuot), "x", mongLoi(ca)), /hiện chữ chưa che/, `chiều đỏ không đỏ: API nhãn nuốt lỗi, sổ ${ca}`)
      assert.notDeepEqual(conTen(await tNuot.thu()), [], `chiều đỏ không đỏ: Thu thập trả chữ gốc, sổ ${ca}`)
      assert.notDeepEqual(conTen(await tNuot.can()), [], `chiều đỏ không đỏ: Căn giá tốt trả chữ gốc, sổ ${ca}`)
      if (ca !== "đọc lỗi") {
        await assert.rejects(loi(tTrong.nhan(), "x", THIEU_SO), /không báo lỗi/, `chiều đỏ không đỏ: Gắn nhãn trả bài trống, sổ ${ca}`)
        await assert.rejects(loi(goiApi(tTrong), "x", THIEU_SO), /không báo lỗi/, `chiều đỏ không đỏ: API nhãn trả bài trống, sổ ${ca}`)
      }
    } finally {
      await go()
    }
  }
  // Sổ trở lại thì trang chạy lại: ba trạng thái trên không để sót gì.
  assert.equal((await dungDf()).records.find((r) => r.offerId === "s7")?.postText, "Bài có S71")
})

// ---- AC-1: phần không cần trình duyệt ----
test("HT95-AC-1 hai nhóm che ra cùng một tên vẫn là hai dòng có khoá riêng; vai dưới Vận hành không nhận chữ bài", async () => {
  const { groupRows } = await import("../src/components/ops/data-flow/quality-rows")
  const g = (group: string) => ({ group, source: "S03", received: 10, readable: 5, offers: 2, latestAt: null, imageMerged: 0, inquiry: 0, imageUnmerged: 0, basket: 0, ad: 0 })
  const rows = groupRows({ groups: [g("Hội S71"), g("Hội S71")] } as unknown as DataFlow, {}, Date.now())
  assert.equal(new Set(rows.map((r) => r.id)).size, 2)
  await bai("v1", `Bài có ${ten("bai")}`, { group_name: `Nhóm ${ten("nhom")}` })
  await tin("v1", { post_ids: ["v1"] })
  const { DataFlowContent } = (await import(pathToFileURL(path.join(APP, DFC)).href)) as Dfc
  const cua = async (role: string) => (await DataFlowContent({ window: "all", nowMs: Date.now(), getUser: async () => ({ ...USER(), role }) as User })).props.flow.records.find((r) => r.offerId === "v1")
  assert.deepEqual([(await cua("ops"))?.postText, (await cua("ops"))?.postGroup], ["Bài có S71", "Nhóm S72"])
  assert.deepEqual([(await cua("viewer"))?.postText, (await cua("viewer"))?.postGroup], [null, null])
})
