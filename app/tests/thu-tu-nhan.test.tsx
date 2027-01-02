// NB16 thu-tu-nhan-khi-doi-chieu, ca «NB16-AC-1», «-2», «-4», «-5»: bốn câu đọc nhãn trả dòng theo một thứ tự cố định dù Postgres đổi cách đọc.
// DB trắng dựng từ db/migrations (khuôn gia-tot-du-an-fixture). Mỗi phép so chạy trên MỘT kết nối, đổi cách đọc bằng công tắc enable_* của chính kết
// nối ấy. Cùng lượt chạy, bản chép bỏ đúng một ORDER BY phải ra hai dãy khác nhau và làm đỏ chính phép so; không khác thì phép đo không chứng được gì.
import assert from "node:assert/strict"
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import path from "node:path"
import { after, test } from "node:test"
import { pathToFileURL } from "node:url"
import { JSDOM } from "jsdom"
import pg from "pg"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"

import type { DoiChieu } from "../src/lib/labels-luot-hai"
import type { LabelRow } from "../src/lib/labels-normalize"
import type { DongThuanTruong } from "../src/lib/labels-queries"

const APP = path.join(import.meta.dirname, "..")
const HAI = "src/lib/labels-luot-hai.ts", LQ = "src/lib/labels-queries.ts"
const DO1 = "../pipeline/do-hang-ngay.mjs", DO2 = "../pipeline/do-mot-can-nha.mjs"
const CHEP = path.join(APP, ".next", "cache", `nb16-${process.pid}`)

/** Bốn thứ tự của vòng này: tệp → [đoạn có thứ tự, đoạn bỏ thứ tự]. */
const BO: Record<string, [string, string]> = {
  [HAI]: ["basis FROM eval_labels WHERE item_id = $1 AND labeler_id = $2 ORDER BY id`", "basis FROM eval_labels WHERE item_id = $1 AND labeler_id = $2`"],
  [LQ]: ["FROM eval_label_agreement WHERE lat = $1 ORDER BY field`", "FROM eval_label_agreement WHERE lat = $1`"],
  [DO1]: ["AND i.stratum <= $3\n      ORDER BY i.item_id`", "AND i.stratum <= $3`"],
  [DO2]: ["GROUP BY i.item_id, i.stratum, i.draft\n      ORDER BY i.item_id`", "GROUP BY i.item_id, i.stratum, i.draft`"],
}

/** Nạp bản chép của một tệp đã bỏ đúng một ORDER BY; import trong bản chép trỏ về tệp thật. */
let soBan = 0
async function boThuTu<T>(rel: string): Promise<T> {
  const [co, khong] = BO[rel]
  const goc = readFileSync(path.join(APP, rel), "utf8")
  assert.equal(goc.split(co).length, 2, `${rel}: câu đọc chưa có ORDER BY, hoặc có ở nhiều chỗ`)
  const src = goc.replace(co, () => khong).replace(/(from |import\()"([^"]+)"/g, (nguyen, dau: string, t: string) => {
    if (!t.startsWith(".") && !t.startsWith("@/")) return nguyen
    const g = t.startsWith("@/") ? path.join(APP, "src", t.slice(2)) : path.join(path.dirname(path.join(APP, rel)), t)
    const f = ["", ".ts", ".tsx", "/index.ts"].map((x) => g + x).find((x) => existsSync(x) && statSync(x).isFile())
    assert.ok(f, `không giải được import ${t} ở ${rel}`)
    return `${dau}"${pathToFileURL(f).href}"`
  })
  mkdirSync(CHEP, { recursive: true })
  const f = path.join(CHEP, `ban-${++soBan}${path.extname(rel)}`)
  writeFileSync(f, src)
  return (await import(pathToFileURL(f).href)) as T
}
const that = async <T,>(rel: string) => (await import(pathToFileURL(path.join(APP, rel)).href)) as T

type Hai = Pick<typeof import("../src/lib/labels-luot-hai"), "doiChieu">
type Lq = Pick<typeof import("../src/lib/labels-queries"), "dongThuan" | "ghiNhan">
/* eslint-disable @typescript-eslint/no-explicit-any -- đầu ra của mã .mjs không có kiểu */
type The = { item_id: number | string; [k: string]: any }
type Do1 = { docThe: (c: pg.Client, ngay: string) => Promise<The[]>; KHOA_LAT_THE: Record<string, (t: The) => unknown> }
type Do2 = { docTheSoat: (c: pg.Client) => Promise<The[]>; ganDung: (c: pg.Client, ngay: string) => Promise<any[]> }
type Dem = { giuNhap: (t: The[], ngay: string) => any; boSot: (t: The[], ngay: string) => any[]; phanRa: (t: The[], k: (t: The) => unknown) => any }
/* eslint-enable @typescript-eslint/no-explicit-any */

// ---- DB, dựng ở ca đầu cần tới ----
type Khung = { dungMau: () => Promise<void>; dbCa: () => Promise<pg.Client>; donHet: () => Promise<void> }
let khung: Khung | null = null
let hoPool: { end: () => Promise<void> } | null = null
let dang: Promise<pg.Client> | null = null
const db = () => (dang ??= (async () => {
  khung = await that<Khung>("../pipeline/scripts/gia-tot-du-an-fixture.itest.mjs")
  const { MAY_CHU } = await that<{ MAY_CHU: string }>("../pipeline/scripts/db-thu-dbv.mjs")
  await khung.dungMau()
  const c = await khung.dbCa()
  // rang/canh-cum.sh đặt NB16_CUM khi chấm: ca phải nối đúng cụm dùng một lần của lượt, không phải cụm chung.
  if (process.env.NB16_CUM) assert.equal(String(c.port), new URL(process.env.NB16_CUM).port, "NB16 nối nhầm cụm")
  process.env.DATABASE_URL = `${MAY_CHU}/${(await c.query("SELECT current_database() AS db")).rows[0].db}` // pool của app đọc lúc import
  delete process.env.VERCEL
  hoPool = (await import("../src/lib/db")).pool as unknown as { end: () => Promise<void> }
  // Thống kê không tự đổi giữa hai lần đọc: cách đọc chỉ do công tắc của ca quyết.
  for (const b of ["eval_labels", "eval_label_items"]) await c.query(`ALTER TABLE ${b} SET (autovacuum_enabled = false)`)
  // Hai chỉ mục này trả dòng trùng thứ tự trên đĩa (khoá bằng nhau thì xếp theo chỗ nằm). Postgres chọn nhằm chúng thì đọc qua chỉ mục và quét bảng ra
  // cùng một dãy, chiều đỏ thành may rủi. Bỏ ở DB của lượt, đường chỉ mục còn lại là các chỉ mục duy nhất, luôn khác thứ tự trên đĩa.
  for (const i of ["eval_labels_labeler_idx", "eval_label_items_stratum_idx"]) await c.query(`DROP INDEX ${i}`)
  await c.query("INSERT INTO source_registry (code, label_vi, real_name) VALUES ('S71', 'Nguồn thử', 'Zorvabai')")
  await c.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('nb16-snap', 'vn', 'nb16-thu', '{}')")
  return c
})())
after(async () => {
  rmSync(CHEP, { recursive: true, force: true })
  if (!dang) return
  await dang.catch(() => null)
  await hoPool?.end().catch(() => {})
  await khung?.donHet()
})

// ---- đổi cách đọc trên cùng một kết nối ----
const CHI_MUC = ["indexscan", "bitmapscan", "indexonlyscan"]
async function voiCach<T>(c: pg.Client, tat: string[], doc: () => Promise<T>): Promise<T> {
  for (const t of tat) await c.query(`SET enable_${t} = off`)
  try { return await doc() } finally { for (const t of tat) await c.query(`RESET enable_${t}`) }
}
const QUA_CHI_MUC = ["seqscan", "bitmapscan"], QUA_BANG = CHI_MUC, GOP_XEP = ["hashagg"], GOP_BAM = ["sort", ...CHI_MUC]

/** Hai dãy khoá của một hàm đọc, mỗi dãy một cách đọc. */
const haiDay = async <T,>(c: pg.Client, cach: [string[], string[]], doc: () => Promise<T[]>, khoa: (x: T) => string | number) =>
  [(await voiCach(c, cach[0], doc)).map(khoa), (await voiCach(c, cach[1], doc)).map(khoa)] as const
type HaiDay = Awaited<ReturnType<typeof haiDay>>
const soThuTu = (day: HaiDay, mong: (string | number)[], loi: string) => {
  assert.deepEqual(day[0], mong, `${loi} (cách đọc thứ nhất)`)
  assert.deepEqual(day[1], mong, `${loi} (cách đọc thứ hai)`)
}
/** Bản bỏ thứ tự phải ra hai dãy khác nhau với cùng tập khoá, và phải làm đỏ chính phép so dùng cho bản thật. */
function phaiDo(day: HaiDay, mong: (string | number)[], loi: string, tienDe: string) {
  assert.notDeepEqual(day[0], day[1], tienDe)
  const xep = (d: readonly (string | number)[]) => d.map(String).sort()
  assert.deepEqual(xep(day[0]), xep(mong), `${tienDe}: tập khoá đổi`)
  assert.deepEqual(xep(day[1]), xep(mong), `${tienDe}: tập khoá đổi`)
  assert.throws(() => soThuTu(day, mong, loi), (e: Error) => e.message.startsWith(loi), `chiều đỏ không đỏ: ${loi}`)
}

// ---- dữ liệu ----
const NGAY = "2026-12-20", CUON = "s03-cuon-chieu", DO2_LAT = "do2-tin-can"
/** Ghi theo thứ tự này nên thứ tự trên đĩa là 3, 8, 1, …: khác thứ tự khoá tăng dần. */
const XAO = [3, 8, 1, 11, 6, 0, 9, 4, 2, 10, 7, 5]
let soThe = 0
/** Một thẻ với mã cho trước, kèm bài gốc. `bam` là text_hash, khoá của chỉ mục duy nhất trên lát. */
async function the(id: number, lat: string, o: { stratum: string; draft?: unknown; doi?: boolean; bam?: string }): Promise<string> {
  const c = await db()
  const ref = `nb16-${++soThe}`
  await c.query("INSERT INTO stg_zalo_posts (post_id, snapshot_id, group_name, text, posted_at, captured_at) VALUES ($1, 'nb16-snap', 'Nhóm thử', 'Bán căn 05 toà QA1, 64 m2', now(), now())", [ref])
  await c.query(`INSERT INTO eval_label_items (item_id, lat, source_code, ref_id, text_hash, split, double_label, seed, stratum, draft) VALUES ($1, $2, 'S03', $3, $4, 'test', $5, 'nb16', $6, $7)`,
    [id, lat, ref, o.bam ?? ref, o.doi ?? false, o.stratum, o.draft ? JSON.stringify(o.draft) : null])
  return ref
}
type Nhan = [field: string, value: string | null]
/** Nhãn của một người trên một thẻ: nhãn thứ i mang id `goc + i`, ghi theo thứ tự XAO. */
async function nhan(itemId: number, nguoi: string, ds: Nhan[], goc: number) {
  const c = await db()
  for (const i of XAO.filter((i) => i < ds.length)) {
    await c.query("INSERT INTO eval_labels (id, item_id, labeler_id, field, value, not_stated, basis, labeled_at) VALUES ($1, $2, $3, $4, $5, $6, 'chu_bai', now())", [goc + i, itemId, nguoi, ds[i][0], ds[i][1], ds[i][1] === null])
  }
}

/** Mười hai nhãn theo thứ tự lưu; không theo bảng chữ cái. */
const MUOI_HAI: Nhan[] = [["listing_intent", "offer"], ["kind", "sale"], ["building", "qa1"], ["stack", "05"], ["floor", "12"], ["area_m2", "64"], ["bedrooms", "2"],
  ["bathrooms", "1"], ["price_min_vnd", "3100000000"], ["price_max_vnd", "3200000000"], ["property_type", "apartment"], ["project", null]]
const U1 = "usr_nb16_mot", U2 = "usr_nb16_hai"
const THE_SO = 100_001, THE_LUU = 100_002
/** Thẻ của bảng đối chiếu: một người gắn mười hai ô, máy đọc ra một tin có giá khác nhãn. */
let boSo: Promise<void> | null = null
const dungBangSo = () => (boSo ??= (async () => {
  const c = await db()
  const ref = await the(THE_SO, "nb16-so", { stratum: "g1" })
  await nhan(THE_SO, U1, MUOI_HAI, 500_001)
  await c.query(`INSERT INTO sale_offer_records (offer_id, originating_system_key, kind, price_vnd, area_m2, first_seen, last_seen, post_ids, source) VALUES ('offer_nb16', $1, 'sale', 2900000000, 64, now(), now(), ARRAY[$1], 'S03')`, [ref])
})())
/** Lát đồng thuận: bốn thẻ gắn trùng, hai người, mười hai ô; người thứ hai lệch ở hai ô. */
const LAT_DT = "nb16-dong-thuan"
let boDt: Promise<void> | null = null
const dungDongThuan = () => (boDt ??= (async () => {
  for (let i = 0; i < 4; i++) {
    await the(110_001 + i, LAT_DT, { stratum: "g1", doi: true })
    await nhan(110_001 + i, U1, MUOI_HAI, 510_001 + i * 40)
    await nhan(110_001 + i, U2, MUOI_HAI.map(([f, v]) => [f, i === 0 && (f === "floor" || f === "stack") ? "09" : v]), 510_021 + i * 40)
  }
})())
/** Hai lát thẻ của số đo đêm, mỗi lát mười hai thẻ: mã thẻ, thứ tự trên đĩa và thứ tự của chỉ mục khác nhau đôi một. */
const MA_CUON = XAO.map((_, i) => 120_001 + i), MA_DO2 = XAO.map((_, i) => 130_001 + i)
let boDem: Promise<void> | null = null
const dungDem = () => (boDem ??= (async () => {
  const c = await db()
  // Mỗi lát của số đo phải có ô mang tên: một tỉnh hai phường, hai dự án theo chữ bài. Thẻ thứ 12 để trống khu vực và dự án.
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ('nb16-tinh', NULL, 'market', 'Tỉnh thử', 'VN'),
    ('nb16-p1', 'nb16-tinh', 'submarket', 'Phường thử 1', 'VN'), ('nb16-p2', 'nb16-tinh', 'submarket', 'Phường thử 2', 'VN')`)
  const gop = (o: unknown, trang_thai = "co") => ({ hien: "doc-gop", o_nguoi: [], cach_doc: { "doc-gop": { trang_thai, o } } })
  for (const i of XAO) {
    const bam = (k: string) => `${k}-${String((i * 7 + 3) % 12).padStart(2, "0")}`
    const ref = await the(MA_CUON[i], CUON, { stratum: NGAY, bam: bam("c"), draft: gop({ building: i % 3 ? "qa1" : "qa2", area_m2: "64", project: i === 11 ? null : i % 3 ? "du-an-a" : "du-an-b" }, i % 4 ? "co" : "khong-tin") })
    if (i < 11) await c.query(`INSERT INTO sale_offer_records (offer_id, originating_system_key, kind, price_vnd, area_m2, area_id, first_seen, last_seen, post_ids, source) VALUES ($1, $2, 'sale', 2900000000, 64, $3, now(), now(), ARRAY[$2], 'S03')`, [`offer_nb16_cuon_${i}`, ref, i % 3 ? "nb16-p1" : "nb16-p2"])
    await the(MA_DO2[i], DO2_LAT, { stratum: NGAY, bam: bam("d"), draft: { muc: "toa", offer_id: `offer_nb16_${i}`, ...gop({}), cach_doc: { "gan-can": { trang_thai: "co", o: { building: i % 2 ? "QA1" : "QA3" } } } } })
  }
  for (const i of XAO) {
    await nhan(MA_CUON[i], U1, [["listing_intent", "offer"], ["building", "qa1"], ["area_m2", "64"]], 520_001 + i * 20)
    await nhan(MA_DO2[i], U1, [["building", "QA1"], ["stack", null], ["floor", null]], 530_001 + i * 20)
  }
})())

// ---- AC-1 ----
const LOI_1 = "NB16-AC-1 thứ tự nhãn đổi theo cách đọc"
test("NB16-AC-1 bảng đối chiếu trả nhãn theo thứ tự đã lưu, dù đọc qua chỉ mục hay quét cả bảng", async () => {
  await dungBangSo()
  const c = await db()
  const luu = MUOI_HAI.map(([f]) => f)
  const dia = (await c.query("SELECT field FROM eval_labels WHERE item_id = $1 ORDER BY ctid", [THE_SO])).rows.map((r) => r.field)
  assert.equal(luu.length, 12)
  assert.notDeepEqual(dia, luu, "dữ liệu thử: thứ tự trên đĩa phải khác thứ tự lưu")
  assert.notDeepEqual([...luu].sort(), luu, "dữ liệu thử: thứ tự tên trường phải khác thứ tự lưu")
  const day = (m: Hai) => haiDay(c, [QUA_CHI_MUC, QUA_BANG], async () => (await m.doiChieu(U1, THE_SO, c))!.cuaToi, (r) => r.field)
  soThuTu(await day(await that<Hai>(HAI)), luu, LOI_1)
  phaiDo(await day(await boThuTu<Hai>(HAI)), luu, LOI_1, "NB16-AC-1 tiền đề: cách đọc không đổi")
  // «Thứ tự đã lưu» đi qua chính hàm Lưu của màn: DB tự cấp id, không gán tay.
  await the(THE_LUU, "nb16-so", { stratum: "g1" })
  const rows = MUOI_HAI.map(([field, value]) => ({ field, value, not_stated: value === null, basis: "chu_bai" })) as LabelRow[]
  assert.deepEqual(await (await that<Lq>(LQ)).ghiNhan(c, U1, "nb16-so", THE_LUU, rows), { ok: true })
  soThuTu(await haiDay(c, [QUA_CHI_MUC, QUA_BANG], async () => (await (await that<Hai>(HAI)).doiChieu(U1, THE_LUU, c))!.cuaToi, (r) => r.field), luu, LOI_1)
})

// ---- AC-2 ----
const LOI_2 = "NB16-AC-2 thứ tự đồng thuận đổi theo cách đọc"
test("NB16-AC-2 số đồng thuận trả theo tên trường, dù gộp bằng xếp hay bằng băm", async () => {
  await dungDongThuan()
  const c = await db()
  const dong = await (await that<Lq>(LQ)).dongThuan(LAT_DT, c)
  assert.ok(dong.filter((r) => r.capDu === 4).length >= 5, "dữ liệu thử: cần ít nhất năm trường đủ hai người gắn")
  const ten = (await c.query("SELECT f FROM unnest($1::text[]) f ORDER BY f", [dong.map((r) => r.field)])).rows.map((r) => r.f as string)
  const day = (m: Lq) => haiDay(c, [GOP_XEP, GOP_BAM], () => m.dongThuan(LAT_DT, c), (r) => r.field)
  soThuTu(await day(await that<Lq>(LQ)), ten, LOI_2)
  phaiDo(await day(await boThuTu<Lq>(LQ)), ten, LOI_2, "NB16-AC-2 tiền đề: cách đọc không đổi")
})

// ---- AC-5 ----
test("NB16-AC-5 thẻ mẫu soát và thẻ soát căn trả theo mã thẻ tăng dần", async () => {
  await dungDem()
  const c = await db()
  const CA = [
    { ten: "docThe", ma: MA_CUON, tep: DO1, doc: (m: Do1 & Do2) => m.docThe(c, NGAY), cach: [QUA_CHI_MUC, QUA_BANG] },
    { ten: "docTheSoat", ma: MA_DO2, tep: DO2, doc: (m: Do1 & Do2) => m.docTheSoat(c), cach: [GOP_XEP, GOP_BAM] },
  ] as { ten: string; ma: number[]; tep: string; doc: (m: Do1 & Do2) => Promise<The[]>; cach: [string[], string[]] }[]
  for (const { ten, ma, tep, doc, cach } of CA) {
    const loi = `NB16-AC-5 thứ tự thẻ đổi theo cách đọc: ${ten}`
    const day = (m: Do1 & Do2) => haiDay(c, cach, () => doc(m), (t) => Number(t.item_id))
    soThuTu(await day(await that<Do1 & Do2>(tep)), ma, loi)
    phaiDo(await day(await boThuTu<Do1 & Do2>(tep)), ma, loi, `NB16-AC-5 tiền đề: cách đọc không đổi: ${ten}`)
  }
})

// ---- AC-4 ----
/** Đọc bằng bản bỏ thứ tự, ở cách đọc đầu tiên cho dãy khác bản thật. Không cách nào khác thì hai bên giống nhau là đương nhiên. */
async function docLech<T>(c: pg.Client, cach: string[][], dungLai: () => Promise<T[]>, khoa: (x: T) => unknown, moc: T[]) {
  for (const tat of cach) {
    const x = await voiCach(c, tat, dungLai)
    if (JSON.stringify(x.map(khoa)) !== JSON.stringify(moc.map(khoa))) return { tat, x }
  }
  assert.fail("NB16-AC-4 tiền đề: hai dãy trùng thứ tự")
}
const xepTheo = <T,>(ds: T[], khoa: (x: T) => unknown) => [...ds].sort((a, b) => String(khoa(a)).localeCompare(String(khoa(b))))

test("NB16-AC-4 chữ trên bảng so và bảng đồng thuận giống hệt khi dòng về khác thứ tự", async () => {
  await dungBangSo(); await dungDongThuan()
  const c = await db()
  const { BangSo } = await import("../src/components/ops/labels/bang-so")
  const { AgreementTable } = await import("../src/components/ops/labels/agreement-table")
  const { LABEL_FIELDS_NHOM } = await import("../src/lib/labels-normalize")
  const so = (d: DoiChieu) => renderToStaticMarkup(createElement(BangSo, { d }))
  const dt = (rows: DongThuanTruong[]) => renderToStaticMarkup(createElement(AgreementTable, { rows, fields: LABEL_FIELDS_NHOM }))
  const soDong = (html: string) => [...new JSDOM(html).window.document.querySelectorAll("tr[data-field]")].filter((r) => /[1-9]/.test(r.children[1].textContent ?? "")).length
  const [hai, haiBo, lq, lqBo] = [await that<Hai>(HAI), await boThuTu<Hai>(HAI), await that<Lq>(LQ), await boThuTu<Lq>(LQ)]
  const LOI = "NB16-AC-4 chữ trên màn lệch"

  const d = (await hai.doiChieu(U1, THE_SO, c))!
  const { tat, x: cuaToi } = await docLech(c, [QUA_CHI_MUC, QUA_BANG], async () => (await haiBo.doiChieu(U1, THE_SO, c))!.cuaToi, (r) => r.field, d.cuaToi)
  assert.deepEqual(xepTheo(cuaToi, (r) => r.field), xepTheo(d.cuaToi, (r) => r.field), "tập dòng của bảng so phải giữ nguyên")
  const docBo = async () => (await voiCach(c, tat, () => haiBo.doiChieu(U1, THE_SO, c)))!
  assert.ok(soDong(so(d)) >= 5, "bảng so cần ít nhất năm dòng có số")
  assert.equal(so(await docBo()), so(d), LOI)

  const t = await lq.dongThuan(LAT_DT, c)
  const { tat: tatDt, x: tBo } = await docLech(c, [GOP_BAM, GOP_XEP], () => lqBo.dongThuan(LAT_DT, c), (r) => r.field, t)
  assert.deepEqual(xepTheo(tBo, (r) => r.field), xepTheo(t, (r) => r.field), "tập dòng của bảng đồng thuận phải giữ nguyên")
  assert.ok(soDong(dt(t)) >= 5, "bảng đồng thuận cần ít nhất năm dòng có số")
  assert.equal(dt(tBo), dt(t), LOI)

  // Chiều đỏ: đổi đúng một giá trị nhãn trong DB thì phép so HTML phải đỏ ở cả hai bảng.
  await c.query("BEGIN")
  try {
    await c.query("UPDATE eval_labels SET value = '65' WHERE field = 'area_m2' AND labeler_id = $1 AND item_id IN ($2, 110001)", [U1, THE_SO])
    const soDoi = so(await docBo()), dtDoi = dt(await voiCach(c, tatDt, () => lqBo.dongThuan(LAT_DT, c)))
    assert.throws(() => assert.equal(soDoi, so(d), LOI), (e: Error) => e.message.startsWith(LOI), "chiều đỏ không đỏ: bảng so")
    assert.throws(() => assert.equal(dtDoi, dt(t), LOI), (e: Error) => e.message.startsWith(LOI), "chiều đỏ không đỏ: bảng đồng thuận")
  } finally { await c.query("ROLLBACK") }
})

test("NB16-AC-4 số đo đêm giống hệt khi thẻ về khác thứ tự", async () => {
  await dungDem()
  const c = await db()
  const dem = await that<Dem>("../pipeline/lib/do-hang-ngay.mjs")
  const [d1, d1Bo, d2, d2Bo] = [await that<Do1>(DO1), await boThuTu<Do1>(DO1), await that<Do2>(DO2), await boThuTu<Do2>(DO2)]
  const ma = (t: The) => Number(t.item_id)
  const so1 = (ds: The[]) => ({ giu: dem.giuNhap(ds, NGAY), bo: dem.boSot(ds, NGAY), lat: Object.fromEntries(Object.entries(d1.KHOA_LAT_THE).map(([k, f]) => [k, dem.phanRa(ds, f)])) })
  const LOI = "NB16-AC-4 số đo đêm lệch"

  const cuon = await d1.docThe(c, NGAY)
  const lech1 = await docLech(c, [QUA_BANG, QUA_CHI_MUC], () => d1Bo.docThe(c, NGAY), ma, cuon)
  assert.deepEqual(xepTheo(lech1.x, ma), xepTheo(cuon, ma), "tập thẻ mẫu soát phải giữ nguyên")
  const goc1 = so1(cuon)
  assert.deepEqual(so1(lech1.x), goc1, LOI)
  assert.ok(goc1.giu.dong.some((r: { tuan_nay: { giu: number } }) => r.tuan_nay.giu > 0), "số giữ nháp phải khác 0")
  assert.ok(goc1.bo.some((r) => r.tuan_nay.bo > 0), "số bỏ sót phải khác 0")
  // Lát: đủ mười hai thẻ ở mỗi chiều, chia ra ô mang tên chứ không dồn vào ô «chưa gắn».
  assert.deepEqual(Object.fromEntries(Object.entries(goc1.lat).map(([k, v]) => [k, (v as { o: unknown }).o])), {
    thi_truong: { "nb16-tinh": 11, "khong-tin-hieu": 1, "chua-co-danh-ba": 0 },
    phuong: { "nb16-p1": 7, "nb16-p2": 4, "khong-tin-hieu": 1, "chua-co-danh-ba": 0 },
    du_an: { "khong-tin-hieu": 1, "chua-co-danh-ba": 11 },
    du_an_theo_chu: { "theo-chu-bai:du-an-a": 7, "theo-chu-bai:du-an-b": 4, "khong-tin-hieu": 1, "chua-co-danh-ba": 0 },
    toa: { "khong-tin-hieu": 0, "chua-co-danh-ba": 12 },
  }, "lát của số đo")

  const soat = await d2.docTheSoat(c)
  const lech2 = await docLech(c, [GOP_BAM, GOP_XEP], () => d2Bo.docTheSoat(c), ma, soat)
  assert.deepEqual(xepTheo(lech2.x, ma), xepTheo(soat, ma), "tập thẻ soát căn phải giữ nguyên")
  const goc2 = await d2.ganDung(c, NGAY)
  assert.deepEqual(await voiCach(c, lech2.tat, () => d2Bo.ganDung(c, NGAY)), goc2, LOI)
  assert.ok(goc2.some((r) => r.detail.nay?.k > 0), "số gắn đúng phải khác 0")

  // Chiều đỏ: đổi một giá trị nhãn ở mỗi lát thì cả hai nhóm số phải lệch.
  await c.query("BEGIN")
  try {
    await c.query("UPDATE eval_labels SET value = 'qa9' WHERE field = 'building' AND item_id IN ($1, $2)", [MA_CUON[1], MA_DO2[1]])
    await c.query("UPDATE eval_label_items SET draft = jsonb_set(draft, '{cach_doc,doc-gop,o,project}', '\"du-an-c\"') WHERE item_id = $1", [MA_CUON[2]])
    const doi1 = so1(await d1Bo.docThe(c, NGAY)), doi2 = await d2Bo.ganDung(c, NGAY)
    assert.throws(() => assert.deepEqual(doi1, goc1, LOI), (e: Error) => e.message.startsWith(LOI), "chiều đỏ không đỏ: số của DO1")
    for (const k of ["giu", "lat"] as const) assert.throws(() => assert.deepEqual(doi1[k], goc1[k], LOI), (e: Error) => e.message.startsWith(LOI), `chiều đỏ không đỏ: ${k} của DO1`)
    assert.throws(() => assert.deepEqual(doi2, goc2, LOI), (e: Error) => e.message.startsWith(LOI), "chiều đỏ không đỏ: số của DO2")
  } finally { await c.query("ROLLBACK") }
})
