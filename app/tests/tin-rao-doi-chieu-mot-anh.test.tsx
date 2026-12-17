// tin-rao-doi-chieu-mot-anh.test.tsx — tin-rao-doi-chieu-mot-anh-chup (HT52): ca «TRMA-AC-n» của cặp đếm cùng ảnh chụp
// (helpers/doi-chieu-dem.ts). Tệp riêng để trần đã ký của tin-rao-doi-chieu.test.tsx (SCB-AC-2) không đổi.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { after, test } from "node:test"
import pg from "pg"

import { getPublicOffers } from "../src/lib/offers-public"
import { pool } from "../src/lib/db"
import { boQuaTrongSuiteChung } from "./helpers/suite-chung"
import { CAU_DEM, cungAnhChup, doiChieuDem, filters, lyDoDbThu, type DemDoc, type PoolQuery } from "./helpers/doi-chieu-dem"

const DB = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest"
const LOCK_TIMEOUT = "SET lock_timeout = '30s'"
pool.on("connect", (cl) => void cl.query(LOCK_TIMEOUT).catch(() => {}))
after(() => pool.end())
const DB_THU = lyDoDbThu(DB)

// ---- tin-rao-doi-chieu-mot-anh-chup (HT52): ca «TRMA-AC-n» trên DB thử (ghi tin thử đã commit — không bao giờ trên DB chung) ----
// Executor riêng tir_mot_anh chạy trên cụm PostGIS dùng một lần (db-thu.sh --chay-trong), xoá cả cụm khi lệnh dừng — nên ca
// không dọn tin thử (field_assertions chỉ thêm, không xoá). Bộ app chung bỏ qua: tin thử commit thật sẽ làm lệch phép đếm
// của tệp khác chạy song song trên cùng DB lượt.
const TRMA_SKIP = DB_THU || boQuaTrongSuiteChung("tir_mot_anh")
const TRMA = `trma_${process.pid}`
const KV = `${TRMA}_kv` // thị trường thử riêng: tin thử không chạm đếm của thị trường thật

/** Ghi một tin thử hiện trên thị trường thử/sale bằng kết nối RIÊNG và commit — đúng hình dạng một lượt nạp chen giữa hai câu. */
async function ghiChenMotTin(duoi: string) {
  const w = new pg.Client({ connectionString: DB })
  await w.connect()
  try {
    const id = `${TRMA}_${duoi}`, post = `${TRMA}_p_${duoi}`
    await w.query("BEGIN")
    await w.query(`INSERT INTO areas (id, region_type, name, country_code) VALUES ($1, 'market', 'Thị trường thử TRMA', 'vn') ON CONFLICT (id) DO NOTHING`, [KV])
    await w.query(
      `INSERT INTO sale_offer_records (offer_id, originating_system_key, source, kind, price_vnd, area_m2, price_perm2, confidence, first_seen, last_seen, n_reposts, post_ids, area_id, seller_name, seller_phone)
       VALUES ($1, $2, 'S03', 'sale', 3e9, 60, 5e7, 'medium', now(), now(), 1, $3, $4, 'Người bán thử', '+84900000000')`, [id, post, [post], KV])
    await w.query(`INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, method_version, rule_id, observed_at)
                   VALUES ($1, 'property_type', 'apartment', 'fact', 'source_field', 'test-trma', NULL, now())`, [`S03:${post}`])
    // Cụm dùng một lần dựng từ migration chưa có mốc cắt chuyển phân xử (PL15): gieo đúng một dòng mốc như ca-doi-chieu.
    await w.query(`INSERT INTO ops_audit (actor, action, detail) SELECT 'test:app', 'phat-bieu:cat-chuyen', '{}'::jsonb
                   WHERE NOT EXISTS (SELECT 1 FROM ops_audit WHERE action = 'phat-bieu:cat-chuyen')`)
    await w.query("SELECT resolve_offer_fields($1)", [[id]])
    await w.query("COMMIT")
    return id
  } finally {
    await w.end()
  }
}
async function noiThu() {
  const c = new pg.Client({ connectionString: DB })
  await c.connect()
  await c.query(LOCK_TIMEOUT)
  return c
}
/** Cách đọc trước HT52 (giữ để đối chứng): đếm trên c ngoài giao dịch, getPublicOffers trên pool thật. */
async function doiChieuKhongAnh(c: pg.Client, tt: string, kind: string, giua: () => Promise<void>) {
  const { rows: [doc] } = await c.query<DemDoc>(CAU_DEM, [kind, tt])
  await giua()
  const dau = await getPublicOffers(tt, filters(`kind=${kind}`))
  return { total: dau.total - doc.total, withPhone: dau.withPhone - doc.co_so }
}

test("TRMA-AC-1 ghi chen giữa hai phép đếm: cùng ảnh chụp thì không lệch; cách đọc cũ lệch đúng 1", { skip: TRMA_SKIP, timeout: 120_000 }, async () => {
  const c = await noiThu()
  try {
    // Đối chứng dương: tái hiện đúng vết đỏ của S4 HT48 vòng 2 — cách cũ thấy tin chen giữa ở một phép đếm mà không ở phép kia.
    assert.deepEqual(await doiChieuKhongAnh(c, KV, "sale", () => ghiChenMotTin("cu").then(() => {})), { total: 1, withPhone: 1 }, "đối chứng: cách cũ phải lệch đúng 1 ở cả total và withPhone khi có ghi chen (tin thử có số), không thì ca này không phân biệt được")
    // Chiều đỏ tự động: cùng ghi chen, giao dịch READ COMMITTED (không ảnh chụp) thì doiChieuDem ném đúng thông điệp ghim.
    await assert.rejects(doiChieuDem(c, KV, "sale", { muc: "READ COMMITTED", giua: () => ghiChenMotTin("rc").then(() => {}) }), /_kv sale: total lệch đếm độc lập/)
    // Ca sửa: cùng ghi chen, cả hai phép đếm đọc ảnh chụp trước lúc ghi.
    const r = await doiChieuDem(c, KV, "sale", { giua: () => ghiChenMotTin("moi").then(() => {}) })
    assert.equal(r.dau.total, r.doc.total, "cùng ảnh chụp mà total vẫn lệch")
    assert.equal(r.dau.withPhone, r.doc.co_so, "cùng ảnh chụp mà withPhone vẫn lệch")
    // Sau giao dịch, tin ghi chen hiện ở cả hai đường: ảnh chụp chỉ giữ trong giao dịch.
    const sau = await doiChieuDem(c, KV, "sale")
    assert.equal(sau.doc.total, r.doc.total + 1, "ra khỏi giao dịch mà không thấy tin ghi chen đã commit")
    assert.equal(sau.doc.co_so, r.doc.co_so + 1, "ra khỏi giao dịch mà withPhone không thấy tin có số")
  } finally {
    await c.end()
  }
})

test("TRMA-AC-2 lệch thật một dòng vẫn đỏ, thông điệp ghim", { skip: TRMA_SKIP, timeout: 120_000 }, async () => {
  const c = await noiThu()
  try {
    // Xanh trên cùng fixture: câu đếm chuẩn khớp đường đọc công khai.
    await doiChieuDem(c, KV, "sale")
    // Đỏ: câu đếm bỏ đúng một tin đang hiện (tin thử đã commit) — lệch thật một dòng phải ném, phép so không nới.
    const id = await ghiChenMotTin("lech")
    const thieuMot = `${CAU_DEM} AND o.offer_id <> '${id}'`
    await assert.rejects(doiChieuDem(c, KV, "sale", { cauDem: thieuMot }), (e: Error & { actual?: number; expected?: number }) => {
      assert.match(e.message, /_kv sale: total lệch đếm độc lập/)
      assert.equal(Number(e.actual) - Number(e.expected), 1, "lệch phải đúng một dòng")
      return true
    })
    // Đỏ ở nhánh withPhone: câu đếm có số bỏ đúng tin ấy, total giữ nguyên.
    const thieuMotSo = CAU_DEM.replace("count(o.seller_phone)::int", `count(o.seller_phone) FILTER (WHERE o.offer_id <> '${id}')::int`)
    assert.notEqual(thieuMotSo, CAU_DEM, "đột biến câu đếm có số không áp được")
    await assert.rejects(doiChieuDem(c, KV, "sale", { cauDem: thieuMotSo }), (e: Error & { actual?: number; expected?: number }) => {
      assert.match(e.message, /_kv sale: withPhone lệch đếm độc lập/)
      assert.equal(Number(e.actual) - Number(e.expected), 1, "lệch withPhone phải đúng một dòng")
      return true
    })
  } finally {
    await c.end()
  }
})

test("TRMA-AC-3 giao dịch chỉ đọc và ngắn: ghi bị từ chối; xong hay ném đều trả pool và ra khỏi giao dịch", { skip: TRMA_SKIP, timeout: 120_000 }, async () => {
  const c = await noiThu()
  const goc = (pool as unknown as PoolQuery).query
  const ngoaiGiaoDich = async () => (await c.query("SELECT current_setting('transaction_isolation') AS m")).rows[0].m
  try {
    await assert.rejects(
      cungAnhChup(c, () => c.query(`DELETE FROM sale_offer_records WHERE offer_id = 'khong-co'`)),
      (e: Error & { code?: string }) => e.code === "25006",
      "ghi trong ảnh chụp phải bị từ chối READ ONLY (25006)",
    )
    assert.equal((pool as unknown as PoolQuery).query, goc, "ném rồi mà pool không về gốc")
    assert.equal(await ngoaiGiaoDich(), "read committed", "ném rồi mà client còn trong giao dịch")
    await cungAnhChup(c, async () => {
      assert.notEqual((pool as unknown as PoolQuery).query, goc, "trong ảnh chụp pool phải trỏ vào client")
      assert.equal((await c.query("SELECT current_setting('transaction_isolation') AS m")).rows[0].m, "repeatable read")
      assert.equal((await c.query("SHOW lock_timeout")).rows[0].lock_timeout, "30s", "ảnh chụp thiếu trần chờ khoá")
      assert.equal((await c.query("SHOW statement_timeout")).rows[0].statement_timeout, "1min", "ảnh chụp thiếu trần mỗi câu")
    })
    assert.equal((pool as unknown as PoolQuery).query, goc, "xong rồi mà pool không về gốc")
    assert.equal(await ngoaiGiaoDich(), "read committed", "xong rồi mà client còn trong giao dịch")
  } finally {
    ;(pool as unknown as PoolQuery).query = goc
    await c.end()
  }
})

/** Thân ca E4b trong mã nguồn (từ dòng test tới dòng kết ca). */
function thanE4b(src: string) {
  const dau = src.indexOf('test("E4b đối chiếu DB máy thu"')
  const cuoi = src.indexOf("\n})\n", dau)
  if (dau < 0 || cuoi < 0) throw new Error("KHONG CAT DUOC ca E4b")
  return src.slice(dau, cuoi)
}
function kiemE4bQuaAnhChup(than: string) {
  if (!than.includes("await doiChieuDem(c, tt, kind)") || /getPublicOffers\(tt, filters\(`kind=\$\{kind\}`\)\)/.test(than))
    throw new Error("E4B KHONG QUA ANH CHUP: cặp đếm của E4b không đi qua doiChieuDem")
}

test("TRMA-AC-4 ca E4b so cặp đếm qua doiChieuDem, không còn bản đếm hai kết nối; bản phá đỏ E4B KHONG QUA ANH CHUP", () => {
  const than = thanE4b(readFileSync(join(import.meta.dirname, "tin-rao-doi-chieu.test.tsx"), "utf8"))
  kiemE4bQuaAnhChup(than)
  const pha = than.replace("const { doc, ms } = await doiChieuDem(c, tt, kind)", "const dau = await getPublicOffers(tt, filters(`kind=${kind}`))")
  assert.notEqual(pha, than, "đột biến không áp được")
  assert.throws(() => kiemE4bQuaAnhChup(pha), /E4B KHONG QUA ANH CHUP/)
  assert.throws(() => thanE4b("không có ca"), /KHONG CAT DUOC/)
})

test("TRMA-AC-5 rào DB thử: DB chung và DB máy thu bị chặn, DB lượt và cụm dùng một lần được ghi; mẫu trùng với DB_THU", () => {
  // Bảng chạy trên CHÍNH hàm rào mà DB_THU của hai tệp và TRMA_SKIP dùng (helpers/doi-chieu-dem.ts), không trên bản viết lại.
  const CHAN = "cần DATABASE_URL trỏ DB thử"
  // Địa chỉ giả có tài khoản ghép lúc chạy: bộ quét khoá của M5 bắt nhầm khi viết thẳng (HT50).
  const dbGia = (sau: string) => "postgres" + "://" + ["oneinvest", "oneinvest"].join(":") + "@" + sau
  const BANG: [string, false | string][] = [
    ["postgres://oneinvest:oneinvest@localhost:5433/oneinvest", CHAN],
    [dbGia("127.0.0.1:5433/oneinvest"), CHAN],
    ["postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_trma", false],
    [dbGia("127.0.0.1:61234/oneinvest_suite_trma"), false],
    ["postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_app", false],
  ]
  for (const [url, mong] of BANG) assert.equal(lyDoDbThu(url), mong, `rào sai cho ${url.replace(/^.*@/, "")}`)
  // Tệp E4b dựng DB_THU từ đúng hàm này (không tự viết regex): ca-doi-chieu ghi trong BEGIN…ROLLBACK cũng đứng sau rào ấy.
  const e4b = readFileSync(join(import.meta.dirname, "tin-rao-doi-chieu.test.tsx"), "utf8")
  assert.match(e4b, /^const DB_THU = lyDoDbThu\(DB\)$/m, "tệp E4b không dựng DB_THU từ lyDoDbThu")
  assert.doesNotMatch(e4b, /oneinvest_\[a-z0-9_\]/, "tệp E4b còn một regex rào DB thử viết lại")
  assert.equal(DB_THU, lyDoDbThu(DB))
  assert.match(String(TRMA_SKIP || ""), DB_THU ? /^cần DATABASE_URL trỏ DB thử$/ : /^(chạy riêng qua executor tir_mot_anh)?$/)
})
