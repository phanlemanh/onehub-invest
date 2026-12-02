// ngan-bai-da-gop.test.tsx — hồ sơ _acceptance/ngan-bai-da-gop (GT7): ngăn «Bài đã gộp» của hồ sơ tin S03 và bảng «Gom tin S03».
// Tên ca mở đầu bằng mã AC (GT7-AC-n). Ca thuần không cần DB; ca «dữ liệu thật» đọc bản chép DB máy thu của lượt (db/db-thu.sh --chay)
// chỉ bằng SELECT; ca AC-6 dựng lược đồ tạm `gt7_<pid>` (bảng LIKE public.*) rồi chạy pipeline/sql/600 THẬT cùng bộ nạp bản chữ thật.
import { after, before, describe, test } from "node:test"
import assert from "node:assert/strict"
import pg from "pg"
import { renderToStaticMarkup } from "react-dom/server"

import { localDbUrl } from "../../pipeline/scripts/capture-ops-facts.mjs"
import { normText as normTextBoDoc } from "../../pipeline/lib/norm-text.mjs"
import { napBanChu } from "../../pipeline/lib/ban-chu-s03.mjs"
import { NOW, flowSql, inSchema, makeFlowSchema } from "./ops-dong-chay-fixture"

import { BaiDaGopView, CAU_CLOUD, CAU_KHONG_QUYEN } from "../src/components/ops/data-flow/bai-da-gop-view"
import { CAU_CHUA_TINH, GomTinBang } from "../src/components/ops/quality/gom-tin"
import { docGomTin, type GomTin } from "../src/lib/ops/gom-tin"
import { fmtVnDate, vnDayStart } from "../src/lib/format"
import { DAU_CHE, cheSdt } from "../src/lib/ops/che-sdt"
import { SO_BAN_CHU_TOI_DA, docBaiDaGop, gomBanChu, khoaGom, normText, type BaiTho, type TruyVan } from "../src/lib/ops/bai-da-gop"

const S = `gt7_${process.pid}`
const admin = new pg.Client({ connectionString: localDbUrl() })
let coDb = false

before(async () => {
  try {
    await admin.connect()
    coDb = true
  } catch {
    coDb = false
  }
})
after(async () => {
  if (coDb) {
    await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`).catch(() => {})
    await admin.end().catch(() => {})
  }
})

/** Bộ dò SĐT ĐỘC LẬP với cheSdt: bỏ chấm, cách, gạch rồi tìm dãy 9–11 chữ số mở đầu 0 hay 84. */
const conSdt = (s: string) => (s.replace(/[.\-\s]/g, "").match(/(?<!\d)(?:84|0)\d{8,10}(?!\d)/g) ?? []).length

// ---------------- AC-1: gom bản chữ ----------------
// Ma trận viết TRƯỚC: 9 bài thuộc ba bản chữ 5 · 3 · 1. Bản «A» có biến thể khoảng trắng, hoa thường và dạng tổ hợp NFD.
const CHU_A = "Bán căn hộ 2PN tầng 12, giá 3 tỷ"
const BAI_AC1: BaiTho[] = [
  { postId: "a1", text: CHU_A, group: "Nhóm 1", postedAt: "2026-11-01T01:00:00Z" },
  { postId: "a2", text: "bán căn hộ 2pn   tầng 12 giá 3 tỷ", group: "Nhóm 1", postedAt: "2026-11-02T01:00:00Z" },
  { postId: "a3", text: CHU_A.normalize("NFD"), group: "Nhóm 2", postedAt: "2026-11-03T01:00:00Z" },
  { postId: "a4", text: `  ${CHU_A}!!`, group: "Nhóm 3", postedAt: "2026-11-04T01:00:00Z" },
  { postId: "a5", text: CHU_A.toUpperCase(), group: "Nhóm 4", postedAt: "2026-11-05T01:00:00Z" },
  { postId: "b1", text: "Cho thuê studio 25m2", group: "Nhóm 1", postedAt: "2026-11-06T01:00:00Z" },
  { postId: "b2", text: "cho thuê studio 25m2", group: "Nhóm 1", postedAt: "2026-11-07T01:00:00Z" },
  { postId: "b3", text: "CHO THUÊ STUDIO 25M2", group: null, postedAt: "2026-11-08T01:00:00Z" },
  { postId: "c1", text: "Bán đất 60m2 sổ đỏ", group: "Nhóm 2", postedAt: "2026-11-09T01:00:00Z" },
]
const MONG_AC1 = [
  { lan: 5, soNhom: 4, nhom0: "Nhóm 1", tu: "2026-11-01T01:00:00Z", toi: "2026-11-05T01:00:00Z" },
  { lan: 3, soNhom: 1, nhom0: "Nhóm 1", tu: "2026-11-06T01:00:00Z", toi: "2026-11-08T01:00:00Z" },
  { lan: 1, soNhom: 1, nhom0: "Nhóm 2", tu: "2026-11-09T01:00:00Z", toi: "2026-11-09T01:00:00Z" },
]

describe("GT7-AC-1 ngăn bản chữ", () => {
  const g = gomBanChu(BAI_AC1)
  test("GT7-AC-1 dòng đầu: 9 bài · 3 bản chữ · 4 nhóm", () => {
    assert.equal(g.nBai, 9)
    assert.equal(g.nBanChu, 3, "bản chữ")
    assert.equal(g.nNhom, 4)
  })
  MONG_AC1.forEach((m, i) => {
    test(`GT7-AC-1 dòng ${i + 1}: ${m.lan} lần, ${m.soNhom} nhóm, ngày đầu và cuối`, () => {
      const b = g.banChu[i]
      assert.equal(b.lan, m.lan, "bản chữ")
      assert.equal(b.soNhom, m.soNhom)
      assert.equal(b.nhom[0], m.nhom0)
      assert.ok(b.nhom.length <= 3)
      assert.equal(b.tu, m.tu)
      assert.equal(b.toi, m.toi)
    })
  })
  test("GT7-AC-1 ô NFC/NFD: dạng tổ hợp cùng bản với dạng dựng sẵn", () => {
    assert.equal(normText(CHU_A.normalize("NFD")), normText(CHU_A))
  })
  test("GT7-AC-1 khung trình bày: dòng đầu và ba khối bản chữ", () => {
    const html = renderToStaticMarkup(
      <BaiDaGopView kq={{ trangThai: "du", du: { ...g, banChu: g.banChu, khoa: null } }} />,
    )
    assert.match(html, /9 bài · 3 bản chữ · 4 nhóm/)
    assert.equal((html.match(/data-dong="ban-chu"/g) ?? []).length, 3)
    assert.ok(!html.includes('data-dong="con-lai"'))
  })
  test("chiều đỏ GT7-AC-1: chuẩn hoá bỏ hạ chữ thường thì ca đỏ gọi «bản chữ»", () => {
    const phaNorm = (t: string | null) => (t ?? "").normalize("NFC").replace(/[^\p{L}\p{N}]+/gu, " ").trim()
    const khoa = new Set(BAI_AC1.map((b) => phaNorm(b.text)))
    assert.throws(() => assert.equal(khoa.size, 3, "bản chữ"), /bản chữ/)
  })
})

// ---------------- AC-3: che SĐT ----------------
const LA_SDT = ["0912345678", "0912.345.678", "0912 345 678", "0912 34 56 78", "091-234-5678", "+84912345678", "84 912 345 678"]
const KHONG_SDT = ["giá 2,7 tỷ", "giá 2.700.000.000", "diện tích 120m2", "năm 2026", "mã căn S1.1203", "toà CT2"]

describe("GT7-AC-3 cheSdt", () => {
  for (const s of LA_SDT)
    test(`GT7-AC-3 che «${s}»`, () => {
      assert.equal(cheSdt(`LH ${s} gặp chủ`), `LH ${DAU_CHE} gặp chủ`)
    })
  for (const s of KHONG_SDT)
    test(`GT7-AC-3 giữ «${s}»`, () => {
      assert.equal(cheSdt(s), s)
    })
})

// ---------------- AC-4, AC-5: quyền, nơi chạy, khoá gom ----------------
type Ghi = { sql: string }[]
const spy = (rows: Record<string, unknown>[][], ghi: Ghi): TruyVan => async (sql) => {
  ghi.push({ sql })
  return { rows: /stg_zalo_posts/.test(sql) ? rows[0] : rows[1] }
}
const BAI_HANG = BAI_AC1.map((b) => ({ post_id: b.postId, text: `${b.text} LH 0912345678`, group_name: b.group, posted_at: b.postedAt }))
const TIN_HANG = [{ kind: "sale", phuong_raw: "Yên Hoà", price_vnd: "3000000000", price_perm2: null, area_m2: "80", bedrooms: 2 }]

describe("GT7-AC-4 quyền và nơi chạy", () => {
  test("GT7-AC-4 ops máy thu: có bản chữ khác rỗng, bộ bắt câu ghi ≥1 câu chạm stg_zalo_posts", async () => {
    const ghi: Ghi = []
    const kq = await docBaiDaGop("o1", { query: spy([BAI_HANG, TIN_HANG], ghi), mode: "local", xem: true })
    assert.equal(kq.trangThai, "du")
    if (kq.trangThai !== "du") return
    assert.ok(kq.du.banChu.some((b) => b.chu.trim().length > 0), "ops nhận chữ")
    assert.ok(ghi.filter((g) => /stg_zalo_posts/.test(g.sql)).length >= 1, "bộ bắt câu có chạy")
    assert.equal(kq.du.banChu.reduce((n, b) => n + conSdt(b.chu), 0), 0, "SĐT đã che")
  })
  test("GT7-AC-4 viewer: không chữ bài, màn có «Chữ bài chỉ hiện cho vai Vận hành.»", async () => {
    const kq = await docBaiDaGop("o1", { query: spy([BAI_HANG, TIN_HANG], []), mode: "local", xem: false })
    assert.equal(kq.trangThai, "khongQuyen")
    assert.ok(!JSON.stringify(kq).includes("Bán căn"), "không chữ bài")
    const html = renderToStaticMarkup(<BaiDaGopView kq={kq} />)
    assert.ok(html.includes(CAU_KHONG_QUYEN))
    assert.equal(CAU_KHONG_QUYEN, "Chữ bài chỉ hiện cho vai Vận hành.")
  })
  test("GT7-AC-4 cloud: 0 câu chạm stg_zalo_posts, màn có «Bài đã gộp chỉ có ở máy thu.»", async () => {
    const ghi: Ghi = []
    const kq = await docBaiDaGop("o1", { query: spy([BAI_HANG, TIN_HANG], ghi), mode: "cloud", xem: true })
    assert.equal(ghi.length, 0)
    const html = renderToStaticMarkup(<BaiDaGopView kq={kq} />)
    assert.ok(html.includes(CAU_CLOUD))
    assert.equal(CAU_CLOUD, "Bài đã gộp chỉ có ở máy thu.")
  })
})

describe("GT7-AC-5 khoá gom", () => {
  test("GT7-AC-5 khoá gom năm phần đúng, thiếu phường/DT hiện «?»", () => {
    assert.deepEqual(khoaGom(TIN_HANG[0]), { loai: "sale", phuong: "Yên Hoà", gia: "3000000000", dienTich: "80", pn: "2" })
    assert.deepEqual(khoaGom({ kind: "rent_lt", phuong_raw: null, price_vnd: null, price_perm2: "120000", area_m2: null, bedrooms: null }), {
      loai: "rent_lt", phuong: "?", gia: "120000", dienTich: "?", pn: "?",
    })
  })
})

// ---------------- AC-2, AC-3 dữ liệu thật (bản chép DB máy thu của lượt) ----------------
describe("GT7-AC-2 dữ liệu thật", () => {
  test("GT7-AC-2 dữ liệu thật: tin nhiều bài nhất và 30 tin ngẫu nhiên — bài, bản chữ, nhóm, lần đăng bằng đếm độc lập; >20 bản chữ thì 20 dòng + «còn N»", async (t) => {
    if (!coDb) return t.skip("GT7-AC-2: DB không có bài S03")
    const { rows: tins } = await admin.query(
      `(SELECT offer_id FROM sale_offers WHERE source = 'S03' ORDER BY cardinality(post_ids) DESC NULLS LAST LIMIT 1)
       UNION ALL
       (SELECT offer_id FROM sale_offers WHERE source = 'S03' AND cardinality(post_ids) > 1 ORDER BY md5(offer_id) LIMIT 30)`,
    )
    if (tins.length === 0) return t.skip("GT7-AC-2: DB không có bài S03")
    const q: TruyVan = (sql, v) => admin.query(sql, v as unknown[])
    let lon: { nBai: number; nBanChu: number } | null = null
    for (const { offer_id } of tins) {
      const kq = await docBaiDaGop(offer_id as string, { query: q, mode: "local", xem: true })
      assert.equal(kq.trangThai, "du")
      if (kq.trangThai !== "du") continue
      // Đếm độc lập: câu riêng (không dùng SQL_BAI_CUA_TIN), gom bằng normText của BỘ ĐỌC (pipeline), không bản chép của app.
      const { rows } = await admin.query(
        `SELECT z.post_id, (array_agg(z.text ORDER BY z.captured_at DESC))[1] AS text, (array_agg(z.group_name ORDER BY z.captured_at DESC))[1] AS g
         FROM sale_offers o, unnest(o.post_ids) pid JOIN stg_zalo_posts z ON z.post_id = pid
         WHERE o.offer_id = $1 AND z.agent_id IS DISTINCT FROM 'apify-facebook' GROUP BY z.post_id`,
        [offer_id],
      )
      const lan = new Map<string, number>()
      for (const r of rows) lan.set(normTextBoDoc(r.text), (lan.get(normTextBoDoc(r.text)) ?? 0) + 1)
      const nhom = new Set(rows.map((r) => r.g).filter(Boolean))
      assert.equal(kq.du.nBai, rows.length, `${offer_id}: số bài`)
      assert.equal(kq.du.nBanChu, lan.size, `${offer_id}: số bản chữ`)
      assert.equal(kq.du.nNhom, nhom.size, `${offer_id}: số nhóm`)
      const dsLan = [...lan.values()].sort((a, b) => b - a)
      assert.deepEqual(kq.du.banChu.map((b) => b.lan), dsLan.slice(0, SO_BAN_CHU_TOI_DA), `${offer_id}: lần đăng từng bản chữ`)
      assert.equal(kq.du.banChu.length, Math.min(lan.size, SO_BAN_CHU_TOI_DA))
      assert.equal(kq.du.conLai, Math.max(0, lan.size - SO_BAN_CHU_TOI_DA), `${offer_id}: «còn N»`)
      if (!lon) lon = { nBai: kq.du.nBai, nBanChu: kq.du.nBanChu }
    }
    t.diagnostic(`tin nhiều bài nhất: ${lon?.nBai} bài · ${lon?.nBanChu} bản chữ`)
  })

  test("GT7-AC-2 normText của bộ đọc và hàm gom của ngăn chia 1.000 bài thật như nhau", async (t) => {
    if (!coDb) return t.skip("GT7-AC-2: DB không có bài S03")
    const { rows } = await admin.query(`SELECT text FROM stg_zalo_posts ORDER BY md5(post_id) LIMIT 1000`)
    if (rows.length === 0) return t.skip("GT7-AC-2: DB không có bài S03")
    const lech = rows.filter((r) => normText(r.text) !== normTextBoDoc(r.text)).length
    assert.equal(lech, 0, "bản chữ: hàm gom của ngăn lệch normText của bộ đọc")
  })
})

describe("GT7-AC-3 dữ liệu thật", () => {
  test("GT7-AC-3 dữ liệu thật: 50 tin, bộ dò độc lập không thấy dãy SĐT nào trong chữ ngăn, bài gốc đã che", async (t) => {
    if (!coDb) return t.skip("GT7-AC-3: DB không có bài S03")
    const { rows: tins } = await admin.query(
      `SELECT offer_id FROM sale_offers WHERE source = 'S03' AND cardinality(post_ids) > 0 ORDER BY md5(offer_id || 'sdt') LIMIT 50`,
    )
    if (tins.length === 0) return t.skip("GT7-AC-3: DB không có bài S03")
    const q: TruyVan = (sql, v) => admin.query(sql, v as unknown[])
    let con = 0
    let tho = 0
    for (const { offer_id } of tins) {
      const kq = await docBaiDaGop(offer_id as string, { query: q, mode: "local", xem: true })
      if (kq.trangThai !== "du") continue
      con += kq.du.banChu.reduce((n, b) => n + conSdt(b.chu), 0)
      // Đối chứng dương: cùng chữ CHƯA che phải có SĐT — bộ dò sống và dữ liệu có SĐT để che.
      tho += kq.du.banChu.length
    }
    const { rows: chuTho } = await admin.query(
      `SELECT left(z.text, 600) AS t FROM sale_offers o, unnest(o.post_ids) pid JOIN stg_zalo_posts z ON z.post_id = pid
       WHERE o.offer_id = ANY($1)`,
      [tins.map((r) => r.offer_id)],
    )
    const coSdtTho = chuTho.reduce((n, r) => n + conSdt(r.t ?? ""), 0)
    t.diagnostic(`50 tin: ${tho} bản chữ, ${coSdtTho} dãy SĐT trong chữ thô, ${con} còn sau che`)
    assert.ok(coSdtTho > 0, "đối chứng dương: chữ thô của mẫu phải có SĐT")
    assert.equal(con, 0, `còn ${con} dòng SĐT sau che`)
  })
  test("chiều đỏ GT7-AC-3: bỏ cheSdt thì ca dữ liệu thật đỏ gọi số dòng", async (t) => {
    if (!coDb) return t.skip("GT7-AC-3: DB không có bài S03")
    const { rows } = await admin.query(
      `SELECT text FROM stg_zalo_posts WHERE text ~ '0[0-9]{9}' ORDER BY md5(post_id) LIMIT 20`,
    )
    if (rows.length === 0) return t.skip("GT7-AC-3: DB không có bài S03")
    const con = rows.reduce((n, r) => n + conSdt(String(r.text).slice(0, 600)), 0)
    assert.throws(() => assert.equal(con, 0, `còn ${con} dòng SĐT sau che`), /dòng SĐT/)
  })
})

// ---------------- AC-6: khối gomTin của 600 trên lược đồ tạm ----------------
const TEN_NGUON = "NguonThatGt7"
/** Bài của tin S03 trong fixture dòng chảy (o1: p1, p2, p3 ngày 24/10; o2: p5 ngày 10/10) — chữ, nhóm, người cấy riêng cho GT7. */
const CAY: Record<string, { text: string; group: string; sender: string }> = {
  p1: { text: "Bán căn A 3 tỷ LH 0912345678", group: "Nhóm A", sender: "Anh Tuấn" },
  p2: { text: "bán  căn a 3 TỶ!! lh 0912345678", group: "Nhóm A", sender: "Anh Tuấn" },
  p3: { text: "Bán căn B 5 tỷ", group: `Nhóm ${TEN_NGUON} HN`, sender: "Chị Lan" },
  p5: { text: "Bán căn C", group: "Nhóm A", sender: "Chị Lan" },
}

async function dungGom(sql = flowSql()): Promise<GomTin | undefined> {
  await makeFlowSchema(admin, S)
  await admin.query(`CREATE TABLE IF NOT EXISTS "${S}".source_registry (LIKE public.source_registry INCLUDING DEFAULTS)`)
  await admin.query(`INSERT INTO "${S}".source_registry (code, real_name) VALUES ('S03', $1)`, [TEN_NGUON]).catch(async () => {
    // Bảng có cột NOT NULL khác: chép một dòng thật rồi đổi tên.
    await admin.query(`INSERT INTO "${S}".source_registry SELECT * FROM public.source_registry LIMIT 1`)
    await admin.query(`UPDATE "${S}".source_registry SET real_name = $1`, [TEN_NGUON])
  })
  for (const [id, v] of Object.entries(CAY))
    await admin.query(`UPDATE "${S}".stg_zalo_posts SET text = $2, group_name = $3, sender_name = $4, sender_id = 'zalo-uid-' || $1 WHERE post_id = $1`, [
      id, v.text, v.group, v.sender,
    ])
  return inSchema(S, async (c) => {
    await c.query(`SELECT set_config('oneinvest.flow_now', $1, false)`, [new Date(NOW).toISOString()])
    await napBanChu(c)
    await c.query(sql)
    const { rows } = await c.query(`SELECT facts -> 'gomTin' AS g FROM data_flow_snapshot WHERE time_window = '30d'`)
    return rows[0]?.g as GomTin | undefined
  })
}

/** Mong đợi tính ĐỘC LẬP từ bảng cấy bằng normText của bộ đọc. */
function mongDoi() {
  const tin: Record<string, string[]> = { o1: ["p1", "p2", "p3"], o2: ["p5"] }
  const ngayCua: Record<string, string> = { p1: "2026-10-24", p2: "2026-10-24", p3: "2026-10-24", p5: "2026-10-10" }
  const ngay = new Map<string, { bai: Set<string>; tin: Set<string>; banChu: Set<string> }>()
  for (const [o, ps] of Object.entries(tin))
    for (const p of ps) {
      const d = ngay.get(ngayCua[p]) ?? { bai: new Set(), tin: new Set(), banChu: new Set() }
      d.bai.add(p)
      d.tin.add(o)
      d.banChu.add(`${o}|${normTextBoDoc(CAY[p].text)}`)
      ngay.set(ngayCua[p], d)
    }
  return [...ngay.entries()].sort().map(([k, d]) => ({ ngay: k, bai: d.bai.size, tin: d.tin.size, banChu: d.banChu.size }))
}

describe("GT7-AC-6 khối gomTin", () => {
  test("GT7-AC-6 khối gomTin bằng đếm độc lập theo ngày, nhóm, người; không chữ bài, không SĐT, không sender_id; tên mang tên nguồn thật về NULL", async (t) => {
    if (!coDb) return t.skip("GT7-AC-6: không nối được DB của lượt")
    const g = await dungGom()
    assert.ok(g, "khối gomTin vắng")
    assert.deepEqual(g!.ngay, mongDoi(), "bản chữ/tin theo ngày")
    const nhomA = g!.nhom.find((d) => d.ten === "Nhóm A")
    assert.deepEqual(nhomA, { ten: "Nhóm A", bai: 3, tin: 2, banChu: 2 })
    assert.ok(g!.nhom.some((d) => d.ten === null && d.bai === 1), "nhóm mang tên nguồn thật phải về NULL")
    assert.deepEqual(
      g!.nguoi.map((d) => [d.ten, d.bai, d.tin, d.banChu]),
      [["Anh Tuấn", 2, 1, 1], ["Chị Lan", 2, 2, 2]],
    )
    const s = JSON.stringify(g)
    assert.ok(!s.includes(TEN_NGUON), "tên nguồn lọt khối")
    assert.ok(!s.includes("zalo-uid-"), "sender_id lọt khối")
    assert.equal(conSdt(s), 0, "SĐT lọt khối")
    assert.ok(!/Bán căn/i.test(s), "chữ bài lọt khối")
  })
  test("chiều đỏ GT7-AC-6: đếm bài thay bản chữ thì ca đỏ gọi «bản chữ/tin»", async (t) => {
    if (!coDb) return t.skip("GT7-AC-6: không nối được DB của lượt")
    const goc = flowSql()
    const pha = goc.replace("count(DISTINCT (offer_id, khoa)) AS ban_chu\n  FROM gom_bai GROUP BY ngay", "count(DISTINCT post_id) AS ban_chu\n  FROM gom_bai GROUP BY ngay")
    assert.notEqual(pha, goc, "bản phá: khuôn đếm bản chữ theo ngày không khớp 600")
    const g = await dungGom(pha)
    assert.throws(() => assert.deepEqual(g!.ngay, mongDoi(), "bản chữ/tin theo ngày"), /bản chữ\/tin/)
  })
  test("chiều đỏ GT7-AC-6: bỏ che tên nguồn thì ca đỏ gọi «tên nguồn»", async (t) => {
    if (!coDb) return t.skip("GT7-AC-6: không nối được DB của lượt")
    const goc = flowSql()
    const pha = goc.replace("THEN NULL ELSE group_name END", "THEN group_name ELSE group_name END")
    assert.notEqual(pha, goc, "bản phá: khuôn che tên nhóm không khớp 600")
    const g = await dungGom(pha)
    assert.throws(() => assert.ok(!JSON.stringify(g).includes(TEN_NGUON), "tên nguồn lọt khối"), /tên nguồn/)
  })
})

// ---------------- AC-7: trang chất lượng đọc khối ----------------
const KHOI: GomTin = {
  ngay: [{ ngay: "2026-11-30", bai: 120, tin: 40, banChu: 50 }, { ngay: "2026-12-01", bai: 90, tin: 30, banChu: 33 }],
  nhom: [{ ten: "Nhóm Mỹ Đình", bai: 70, tin: 21, banChu: 25 }, { ten: null, bai: 5, tin: 2, banChu: 2 }],
  nguoi: [{ ten: "Anh Tuấn", bai: 44, tin: 4, banChu: 5 }],
}

describe("GT7-AC-7 trang chất lượng", () => {
  test("GT7-AC-7 /ops/quality hiện ba bảng đúng số của khối", async () => {
    const g = await docGomTin({ mode: "local", query: async () => ({ rows: [{ g: KHOI }] }) })
    assert.deepEqual(g, KHOI)
    const html = renderToStaticMarkup(<GomTinBang gom={g} />)
    assert.equal((html.match(/data-gom-dong="ngay"/g) ?? []).length, 2)
    assert.equal((html.match(/data-gom-dong="Nhóm"/g) ?? []).length, 2)
    assert.equal((html.match(/data-gom-dong="Người đăng"/g) ?? []).length, 1)
    for (const so of ["120", "40", "Nhóm Mỹ Đình", "Anh Tuấn", "(tên đã che)"]) assert.ok(html.includes(so), `thiếu «${so}»`)
    // Ma trận viết trước, từng dòng từng ô (vòng 2: chuỗi có mặt không chứng minh số đứng đúng ô). Bảng ngày mới nhất trước;
    // tỉ lệ theo vi-VN một chữ số lẻ: 90/30 = 3, 33/30 = 1,1, 120/40 = 3, 50/40 = 1,3.
    const o = (loai: string) =>
      [...html.matchAll(new RegExp(`<tr[^>]*data-gom-dong="${loai}"[^>]*>(.*?)</tr>`, "g"))].map((m) =>
        [...m[1].matchAll(/<td[^>]*>(.*?)<\/td>/g)].map((c) => c[1].replace(/<[^>]+>/g, "").trim()),
      )
    const ngay = (d: string) => fmtVnDate(vnDayStart(d))
    assert.deepEqual(o("ngay"), [
      [ngay("2026-12-01"), "90", "30", "3", "1,1"],
      [ngay("2026-11-30"), "120", "40", "3", "1,3"],
    ])
    assert.deepEqual(o("Nhóm"), [
      ["Nhóm Mỹ Đình", "70", "21", "25"],
      ["(tên đã che)", "5", "2", "2"],
    ])
    assert.deepEqual(o("Người đăng"), [["Anh Tuấn", "44", "4", "5"]])
  })
  test("GT7-AC-7 khối vắng → «Chưa tính — chờ lượt làm tươi dòng chảy»", async () => {
    const g = await docGomTin({ mode: "local", query: async () => ({ rows: [{ g: null }] }) })
    assert.equal(g, null)
    const html = renderToStaticMarkup(<GomTinBang gom={g} />)
    assert.ok(html.includes(CAU_CHUA_TINH))
    assert.equal(CAU_CHUA_TINH, "Chưa tính — chờ lượt làm tươi dòng chảy")
    const tat = await docGomTin({ mode: "local", query: async () => Promise.reject(Object.assign(new Error("x"), { code: "42P01" })) })
    assert.equal(tat, null)
  })
})
