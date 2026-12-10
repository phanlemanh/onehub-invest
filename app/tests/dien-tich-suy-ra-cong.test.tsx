// dien-tich-suy-ra-cong.test.tsx — hồ sơ _acceptance/dien-tich-suy-ra-len-cong (GC3) E3, E4, E5, E8, E9: điều kiện hiện, dữ
// liệu tin, lọc/sắp và bậc dữ liệu của tin S03 thiếu m² có dải suy ra, trên BẢN CHÉP DB máy thu của riêng lượt:
//   cd app && bash ../db/db-thu.sh oneinvest_suite_gc3a --chay node --import tsx --test --test-concurrency=1 tests/dien-tich-suy-ra-cong.test.tsx
// Trong bản chép: áp 154 (GC2), ghi dải bằng ghiDai thật, áp 158. Phép đếm độc lập viết thẳng trên field_assertions +
// silver_labels, không đọc view offer_area_band. Chỉ in số đếm; không in tên, số, chữ bài.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { after, before, test } from "node:test"
import pg from "pg"

import { levelOf } from "../src/lib/data-level"
import { pool } from "../src/lib/db"
import { OFFER_RECENT_DAYS, parseOfferFilters, type OfferFilters } from "../src/lib/offers-filters"
import {
  DEAL_GROUP,
  ORDER,
  VISIBLE,
  apDai,
  getOfferComps,
  getPublicOffer,
  getPublicOffers,
  quenDai,
  whereOf,
} from "../src/lib/offers-public"

const DB_URL = process.env.DATABASE_URL ?? ""
// db-thu đặt tên DB là <tên>_<pid>. Executor gc3_app đặt GC3_APP=1: lúc đó không được bỏ qua ca nào.
const skip = /\/oneinvest_suite_gc3a(_\d+)?(\?|$)/.test(DB_URL) ? false : "chỉ chạy qua executor gc3_app (db-thu oneinvest_suite_gc3a --chay)"
if (process.env.GC3_APP === "1" && skip) throw new Error(`gc3_app: tên DB không khớp, mọi ca sẽ bị bỏ qua`)
const GOC = join(import.meta.dirname, "../..")
const KINDS = ["sale", "rent_lt"] as const
const NHAN_XAU = ["inquiry", "not_listing", "unknown"] as const

const admin = new pg.Client({ connectionString: DB_URL })
const dai = new Map<string, Set<string>>() // kind → offer_id tin thêm lên cổng
// Loại bị luật A của GC2 chặn trọn (cả ba mức trong oChan của thử ngược trên chính bản chép) — Mạnh duyệt 10/12.
const chanTronLoai = new Set<string>()

const f = (q: Record<string, string>): OfferFilters => parseOfferFilters(new URLSearchParams(q))

/** Danh sách trọn (không giới hạn trang) theo đúng where + ORDER của getPublicOffers, sau khi thay mã giữ chỗ. */
async function ds(kind: string, q: Record<string, string> = {}, visible?: string): Promise<string[]> {
  const loc = f({ kind, ...q })
  const w = whereOf(null, loc)
  const where = visible ? w.where.replace(VISIBLE, visible) : w.where
  const params = w.params
  const sql = await apDai(`SELECT o.offer_id FROM sale_offers o JOIN areas a ON a.id = o.area_id WHERE ${where}
                            ORDER BY ${ORDER[loc.sort === "best-deal" ? "newest" : loc.sort]}`)
  return (await pool.query<{ offer_id: string }>(sql, params as unknown[])).rows.map((r) => r.offer_id)
}

/** Bảng dải có mặt hay vắng (đổi tên thật, như cloud chưa áp DDL). */
async function bangDai(coMat: boolean) {
  const { rows } = await admin.query<{ co: boolean }>("SELECT to_regclass('offer_area_band') IS NOT NULL AS co")
  if (rows[0].co !== coMat) {
    await admin.query(coMat ? "ALTER VIEW offer_area_band_gc3tam RENAME TO offer_area_band" : "ALTER VIEW offer_area_band RENAME TO offer_area_band_gc3tam")
  }
  quenDai()
}

/** Đếm độc lập tin thêm: điều kiện VISIBLE còn lại + thiếu m² + phát biểu dtsr sống + không bài nào nhãn khác offer. */
const DOC_LAP = VISIBLE.replace(
  "__DIEN_TICH__",
  `coalesce(o.area_m2, 0) = 0 AND o.source = 'S03'
   AND EXISTS (SELECT 1 FROM unnest(o.post_ids) p JOIN field_assertions fa ON fa.subject_key = 'S03:' || p
                WHERE fa.retracted_at IS NULL AND fa.field = 'living_area' AND fa.rule_id LIKE 'dtsr-%' AND fa.value_low IS NOT NULL)
   AND NOT EXISTS (SELECT 1 FROM unnest(o.post_ids) q JOIN silver_labels s ON s.post_id = q
                    WHERE s.listing_intent IS NOT NULL AND s.listing_intent <> 'offer')`,
)
const demDocLap = async (kind: string) =>
  Number((await admin.query(`SELECT count(*) n FROM sale_offers o JOIN areas a ON a.id = o.area_id WHERE ${DOC_LAP} AND o.kind = $1`, [kind])).rows[0].n)

before(async () => {
  if (skip) return
  await admin.connect()
  // Bản chép đứng yên mà now() trôi: tin sát mép cửa sổ OFFER_RECENT_DAYS rơi khỏi tập hiện giữa hai lần đọc của cùng một ca
  // (S4 r1: 37 tin thuê + 15 tin bán rơi trong ~10′, làm đỏ AC-3, AC-4, AC-5 mà mã sản phẩm không sai). Dời last_seen của tin
  // nằm trong 2 giờ sát mép vào sâu thêm 2 giờ, để tập hiện đứng yên suốt lượt (trần lượt 30′). Tin ngoài cửa sổ giữ nguyên.
  const MEP = `now() - interval '${OFFER_RECENT_DAYS} days'`
  const doi = await admin.query(
    `UPDATE sale_offers SET last_seen = last_seen + interval '2 hours' WHERE last_seen >= ${MEP} AND last_seen < ${MEP} + interval '2 hours'`)
  console.log(`ghim cửa sổ ${OFFER_RECENT_DAYS} ngày: dời ${doi.rowCount} tin sát mép`)
  await admin.query(readFileSync(join(GOC, "db/migrations/154_dien_tich_suy_ra_dai.sql"), "utf8"))
  const duong = "../../pipeline/lib/dien-tich-suy-ra.mjs"
  const { ghiDai, oChan, thuNguoc } = (await import(duong)) as {
    ghiDai: (c: pg.Client, o: { write: boolean; runId: string }) => Promise<unknown>
    oChan: (bang: unknown[]) => { o: string }[]
    thuNguoc: (c: pg.Client) => Promise<{ bang: unknown[] }>
  }
  // Cùng phép ghiDai tự tính trên cùng bản chép, đọc trước khi ghi: loại nào có cả ba mức trong ô chặn là loại bị chặn trọn.
  const chan = new Set(oChan((await thuNguoc(admin)).bang).map((c) => c.o))
  for (const kind of KINDS) if (["truc", "toa", "phan_khu"].every((m) => chan.has(`${kind}:${m}`))) chanTronLoai.add(kind)
  console.log(`GC3 luật A: loại bị chặn trọn ${[...chanTronLoai].join(", ") || "không có"}`)
  await ghiDai(admin, { write: true, runId: "gc3-app" })
  await admin.query(readFileSync(join(GOC, "db/migrations/158_offer_area_band.sql"), "utf8"))
  for (const kind of KINDS) {
    await bangDai(false)
    const truoc = new Set(await ds(kind))
    await bangDai(true)
    dai.set(kind, new Set((await ds(kind)).filter((id) => !truoc.has(id))))
  }
})

after(async () => {
  if (skip) return
  await bangDai(true).catch(() => {})
  await admin.end()
  await pool.end()
})

test("GC3-AC-3 tin thêm = đếm độc lập; bảng vắng → bằng trước từng offer_id; chiều đỏ bỏ điều kiện m²", { skip }, async () => {
  for (const kind of KINDS) {
    await bangDai(false)
    const tongTruoc = (await getPublicOffers(null, f({ kind, limit: "1" }))).total
    const dsVang = await ds(kind)
    await bangDai(true)
    const tongSau = (await getPublicOffers(null, f({ kind, limit: "1" }))).total
    const docLap = await demDocLap(kind)
    console.log(`GC3-AC-3 ${kind}: trước ${tongTruoc} · sau ${tongSau} · thêm ${tongSau - tongTruoc} · đếm độc lập ${docLap}`)
    if (chanTronLoai.has(kind)) {
      // Mạnh duyệt 10/12: loại bị luật A của GC2 chặn trọn thì không tin nào được thêm — khẳng định chiều chặn, không bỏ qua.
      assert.equal(docLap, 0, `${kind}: loại bị chặn trọn mà đếm độc lập vẫn thấy tin dải`)
      assert.deepEqual(await ds(kind), dsVang, `${kind}: loại bị chặn trọn mà danh sách đổi khi có bảng dải`)
    } else assert.ok(docLap > 0, `${kind}: bản chép không có tin dải nào — ca không phân biệt`)
    assert.equal(tongSau - tongTruoc, docLap, `${kind}: số tin thêm khác đếm độc lập`)
    assert.equal(dai.get(kind)!.size, docLap, `${kind}: tập tin thêm khác đếm độc lập`)
    // Bảng vắng lần hai: danh sách bằng lần đầu từng offer_id và thứ tự.
    await bangDai(false)
    assert.deepEqual(await ds(kind), dsVang, `${kind}: bảng vắng mà danh sách khác hôm nay`)
    await bangDai(true)
    // Chiều đỏ: VISIBLE đột biến bỏ hẳn điều kiện m² → số thêm khác đếm độc lập.
    const dot = VISIBLE.replace("__DIEN_TICH__", "true")
    const nDot = (await ds(kind, {}, dot)).length
    assert.notEqual(nDot - tongTruoc, docLap, `${kind}: đột biến bỏ điều kiện m² không bị bắt`)
  }
  // Bảng vắng: VISIBLE thay đúng chuỗi cũ từng byte.
  await bangDai(false)
  assert.ok((await apDai(VISIBLE)).includes("AND o.price_vnd > 0 AND o.area_m2 > 0 AND o.area_id IS NOT NULL"))
  await bangDai(true)
})

test("GC3-AC-4 tin thêm không có nhãn inquiry/not_listing/unknown; chỉ S03 bán/thuê; đối chứng dương từng nhãn", { skip }, async () => {
  const them = [...dai.get("sale")!, ...dai.get("rent_lt")!]
  const { rows } = await admin.query<{ kind: string; source: string; n: string }>(
    "SELECT kind, source, count(*) n FROM sale_offers WHERE offer_id = ANY($1) GROUP BY 1, 2", [them])
  for (const r of rows) assert.ok(KINDS.includes(r.kind as never) && r.source === "S03", `tin thêm ngoài S03 bán/thuê: ${r.kind}/${r.source} ${r.n}`)
  for (const nhan of NHAN_XAU) {
    const giao = Number((await admin.query(
      `SELECT count(DISTINCT o.offer_id) n FROM sale_offers o, unnest(o.post_ids) p JOIN silver_labels s ON s.post_id = p
        WHERE o.offer_id = ANY($1) AND s.listing_intent = $2`, [them, nhan])).rows[0].n)
    console.log(`GC3-AC-4 ${nhan}: giao ${giao}`)
    assert.equal(giao, 0, `tin thêm có bài nhãn ${nhan}`)
  }
  // Đối chứng dương: cấy nhãn xấu cho một bài của một tin thêm → tin rời danh sách; gỡ nhãn → tin về.
  const mau = (await admin.query<{ offer_id: string; post: string }>(
    "SELECT offer_id, post_ids[1] AS post FROM sale_offers WHERE offer_id = ANY($1) ORDER BY offer_id LIMIT 1", [them])).rows[0]
  for (const nhan of NHAN_XAU) {
    await admin.query(
      `INSERT INTO silver_labels (source_code, post_id, text_hash, model, prompt_version, listing_intent, json_ok, run_id)
       VALUES ('S03', $1, md5($1 || $2), 'gc3-thu', 'gc3', $2, true, 'gc3-thu')`, [mau.post, nhan])
    try {
      assert.equal(await getPublicOffer(mau.offer_id), null, `cấy nhãn ${nhan} mà tin vẫn hiện`)
    } finally {
      await admin.query("DELETE FROM silver_labels WHERE model = 'gc3-thu' AND post_id = $1", [mau.post])
    }
    assert.ok(await getPublicOffer(mau.offer_id), `gỡ nhãn ${nhan} mà tin không về`)
  }
})

test("GC3-AC-5 lọc m² và sắp giá/m²: tin có m² bằng trước; tin dải ngoài lọc, đứng cuối khi sắp", { skip }, async () => {
  const O: Record<string, string>[] = [{ area_min: "40" }, { area_max: "80" }, { area_min: "40", area_max: "80" }, { sort: "perm2-asc" }]
  for (const kind of KINDS) {
    const them = dai.get(kind)!
    for (const q of O) {
      await bangDai(false)
      const truoc = await ds(kind, q)
      await bangDai(true)
      const sau = await ds(kind, q)
      const ten = `${kind} ${new URLSearchParams(q)}`
      assert.deepEqual(sau.filter((id) => !them.has(id)), truoc, `${ten}: tin có m² đổi tập hay thứ tự`)
      if (q.sort) {
        const cuoiCoM2 = sau.findLastIndex((id) => !them.has(id))
        const dauDai = sau.findIndex((id) => them.has(id))
        assert.ok(dauDai === -1 || dauDai > cuoiCoM2, `${ten}: tin dải đứng trước tin có m²`)
        assert.equal(sau.length - truoc.length, them.size, `${ten}: sắp làm rơi tin dải`)
      } else {
        assert.ok(sau.every((id) => !them.has(id)), `${ten}: tin dải lọt vào lọc diện tích`)
      }
    }
  }
})

test("GC3-AC-7 toPublicOffer tin dải: areaM2 null, areaBand; DEAL_GROUP tách tin dải; comps rỗng; tin có m² không đổi", { skip }, async () => {
  const idDai = [...dai.get("sale")!][0] ?? [...dai.get("rent_lt")!][0]
  const d = await getPublicOffer(idDai)
  assert.ok(d, "tin dải không đọc được")
  assert.equal(d.areaM2, null)
  assert.ok(d.areaBand && d.areaBand.low > 0 && d.areaBand.high >= d.areaBand.low && ["truc", "toa", "phan_khu"].includes(d.areaBand.muc))
  assert.deepEqual(await getOfferComps(d), [])
  // Khoá gom: hai tin dải giống hệt trừ mã → khoá khác; tin có m² giữ khoá cũ.
  const tinh = async (sql: string) => (await admin.query<{ k: string | null }>(
    `SELECT ${sql} AS k FROM (VALUES ('dai-1', NULL::numeric), ('dai-2', NULL::numeric), ('so-1', 64.4::numeric))
       AS o(offer_id, area_m2), LATERAL (SELECT 'h1'::text AS seller_phone_hash, NULL::text AS seller_ref, 'sale'::text AS kind,
       2 AS bedrooms) x, (SELECT 'nut'::text AS nut) h ORDER BY o.offer_id`.replaceAll("o.seller_phone_hash", "x.seller_phone_hash")
      .replaceAll("o.seller_ref", "x.seller_ref").replaceAll("o.kind", "x.kind").replaceAll("o.bedrooms", "x.bedrooms"))).rows.map((r) => r.k)
  const [k1, k2, kSo] = await tinh(DEAL_GROUP)
  assert.ok(k1 && k2 && k1 !== k2, "hai tin dải dồn chung một nhóm")
  assert.equal(kSo, "h1|nut|sale|2|64")
  const [c1, c2] = await tinh(DEAL_GROUP.replace(/coalesce\(round\(o\.area_m2\)::text, 'dai:' \|\| o\.offer_id\)/, "round(o.area_m2)::text"))
  assert.equal(c1, c2, "đối chứng: khoá cũ không dồn hai tin dải")
  // Tin có m²: bảng vắng hay có mặt đều ra cùng dữ liệu (areaBand null/vắng).
  const coSo = (await ds("sale")).find((id) => !dai.get("sale")!.has(id))!
  await bangDai(false)
  const a = await getPublicOffer(coSo)
  await bangDai(true)
  const b = await getPublicOffer(coSo)
  assert.ok(a && b)
  assert.equal(b.areaBand ?? null, null)
  assert.deepEqual({ ...b, areaBand: null }, { ...a, areaBand: null })
})

test("GC3-AC-8 tin dải là B0; câu complete của Dòng chảy dữ liệu khớp levelOf trên S03", { skip }, async () => {
  const src = readFileSync(join(GOC, "pipeline/sql/600_data_flow.sql"), "utf8")
  const m = /\/\*<<<COMPLETE\*\/([\s\S]*?)\/\*COMPLETE>>>\*\//.exec(src)
  assert.ok(m, "không đọc được đoạn COMPLETE")
  // DA14 (41681ed06): phiếu tin chỉ ghi phường khi khu cấp phường — đưa ward cho levelOf theo đúng đoạn CO_PHUONG của 600 (Mạnh duyệt 10/12).
  const p = /\/\*<<<CO_PHUONG\*\/([\s\S]*?)\/\*CO_PHUONG>>>\*\//.exec(src)
  assert.ok(p, "không đọc được đoạn CO_PHUONG")
  const { rows } = await admin.query<{ offer_id: string; kind: string; property_type: string | null; price: number | null;
    area: number | null; area_id: string | null; du: boolean }>(
    `SELECT o.offer_id, o.kind, o.property_type, o.price_vnd::float8 AS price, o.area_m2::float8 AS area,
            CASE WHEN coalesce(${p[1]}, false) THEN o.area_id END AS area_id, (${m[1]}) AS du
       FROM sale_offers o LEFT JOIN areas a ON a.id = o.area_id WHERE o.source = 'S03'`)
  const them = new Set([...dai.get("sale")!, ...dai.get("rent_lt")!])
  let du = 0
  let b1 = 0
  for (const r of rows) {
    const lv = levelOf({ kind: r.kind, propertyType: r.property_type, priceVnd: r.price, areaM2: r.area, ward: r.area_id, located: false })
    if (lv !== "B0") b1++
    if (r.du) du++
    if (them.has(r.offer_id)) assert.equal(lv, "B0", "tin dải lên bậc trên B0")
  }
  console.log(`GC3-AC-8: S03 ${rows.length} · complete SQL ${du} · levelOf ≥ B1 ${b1} · tin dải ${them.size}`)
  assert.equal(du, b1, "SQL complete và levelOf lệch nhau")
})
