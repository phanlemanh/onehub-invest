// doi-chieu-dem-dai.test.tsx — GC3 dien-tich-suy-ra-len-cong, R3-1 của lượt chấm 3: thước đếm độc lập của E4b
// (helpers/doi-chieu-dem.ts) phải tính tin thiếu m² có dải suy ra khi DB có offer_area_band, như đường đọc công khai.
// Tệp riêng để trần đã ký của tin-rao-doi-chieu.test.tsx (SCB-AC-2) không đổi. READ ONLY, chỉ in số.
import assert from "node:assert/strict"
import { readFileSync, unlinkSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { after, test } from "node:test"
import pg from "pg"

import { pool } from "../src/lib/db"
import * as offersPublic from "../src/lib/offers-public"
import { CAU_DEM, HIEN, cauDemVoi, coDaiTren, cungAnhChup, doiChieuDem, filters, hienVoi, type DemDoc } from "./helpers/doi-chieu-dem"
import { boQuaTrongSuiteChung } from "./helpers/suite-chung"

type Offers = typeof import("../src/lib/offers-public")

// DTD-2, DTD-3 đọc toàn bộ tin trên bản chép DB máy thu; ở pha song song của npm test, tệp khác làm DDL trên view sale_offers
// trong giao dịch (giữ ACCESS EXCLUSIVE tới rollback) nên hai ca chờ khoá. npm test chạy chúng ngay sau pha song song, tuần tự,
// cùng DB lượt (app/package.json scripts.test; sổ audit-p1-resilience d-20261210T145329Z-29).
const DTD_PHA = "app_ui pha tuần tự"

const DB = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest"
const THI_TRUONG = ["vn-hanoi", "vn-hcmc"]
const LOAI = ["sale", "rent_lt"]

after(() => pool.end())

test("DTD-1 câu đếm: bản không dải giữ nguyên chữ cũ, bản có dải đọc offer_area_band", () => {
  assert.equal(hienVoi(false), HIEN)
  assert.equal(cauDemVoi(false), CAU_DEM)
  assert.ok(!CAU_DEM.includes("offer_area_band"), "bản không dải không được chạm offer_area_band (DB chưa có quan hệ thì câu hỏng)")
  assert.ok(cauDemVoi(true).includes("offer_area_band"), "bản có dải không đọc offer_area_band")
  assert.notEqual(cauDemVoi(true), CAU_DEM)
})

test("DTD-2 DB có dải: đếm mặc định khớp đường công khai; câu đếm bỏ dải đỏ đúng bằng số tin chỉ có dải", { skip: process.env.CI ? "CI không có dữ liệu thu" : boQuaTrongSuiteChung(DTD_PHA), timeout: 300_000 }, async (t) => {
  const c = new pg.Client({ connectionString: DB })
  await c.connect()
  try {
    await c.query("SET lock_timeout = '30s'")
    if (!(await coDaiTren(c))) {
      t.skip("DB không có offer_area_band: không có tin dải để đo")
      return
    }
    // Chọn cặp thị trường × loại có nhiều tin chỉ có dải nhất, đếm hai câu trên cùng ảnh chụp.
    let chon = { tt: "", kind: "", lech: 0 }
    for (const tt of THI_TRUONG) {
      for (const kind of LOAI) {
        const lech = await cungAnhChup(c, async () => {
          const { rows: [cu] } = await c.query<DemDoc>(CAU_DEM, [kind, tt])
          const { rows: [dai] } = await c.query<DemDoc>(cauDemVoi(true), [kind, tt])
          return dai.total - cu.total
        })
        assert.ok(lech >= 0, `${tt} ${kind}: bản có dải đếm ít hơn bản không dải (${lech})`)
        console.log(`${tt} ${kind}: tin chỉ có dải ${lech}`)
        if (lech > chon.lech) chon = { tt, kind, lech }
      }
    }
    if (chon.lech === 0) {
      t.skip("không thị trường nào có tin chỉ có dải đang hiện: chiều đỏ không phân biệt được")
      return
    }
    // Xanh: thước mặc định tự dò dải.
    await doiChieuDem(c, chon.tt, chon.kind)
    // Đỏ: thước bỏ dải (đúng lỗi R3-1) lệch đúng bằng số tin chỉ có dải.
    await assert.rejects(doiChieuDem(c, chon.tt, chon.kind, { cauDem: CAU_DEM }), (e: Error & { actual?: number; expected?: number }) => {
      assert.match(e.message, /total lệch đếm độc lập/)
      assert.equal(Number(e.actual) - Number(e.expected), chon.lech, "lệch phải đúng bằng số tin chỉ có dải")
      return true
    })
  } finally {
    await c.end()
  }
})

// ---- DTD-3: E4B-AC-3 sửa bằng SET LOCAL jit = off trên client riêng (offers-public truyVan). Trong ảnh chụp của thước (HT52) đường
// đọc phải chạy trên client của thước, không lấy client riêng — không thì hai phép đếm đọc hai ảnh chụp. ----
const RAO_ANH_CHUP = "pool.query !== POOL_QUERY_LUC_NAP || "

/** Nạp offers-public với rào ảnh chụp bị gỡ (bản phá), module cạnh tệp thật dùng chung ./db; xoá tệp ngay sau khi nạp. */
async function banPhaRao(): Promise<Offers> {
  const goc = join(import.meta.dirname, "../src/lib/offers-public.ts")
  const src = readFileSync(goc, "utf8")
  assert.ok(src.includes(RAO_ANH_CHUP), "đột biến gỡ rào ảnh chụp không áp được")
  const tep = join(import.meta.dirname, `../src/lib/.dtd3-pha-${process.pid}.ts`)
  writeFileSync(tep, src.replace(RAO_ANH_CHUP, ""))
  try {
    return await import(tep)
  } finally {
    unlinkSync(tep)
  }
}

type Dem = { rieng: number; cauC: number }
/** Gọi getPublicOffers của `m` (trong ảnh chụp của thước hay không), đếm số lần lấy client RIÊNG từ pool và số câu chạy trên c.
 *  Client riêng = pool.connect() gọi KHÔNG kèm callback (truyVan lấy client bằng promise); pool.query của pg-pool tự gọi
 *  connect KÈM callback nên không bị đếm. Không vá pool.query: offers-public so pool.query với hàm lúc nạp để biết có đang
 *  trong ảnh chụp không — vá nó là tự tắt đường tắt JIT (lượt thử MSA @4afb42d9: «ngoài ảnh chụp … (0)»). */
async function demDuongChay(c: pg.Client, m: Offers, trongAnh: boolean): Promise<Dem> {
  const dem = { rieng: 0, cauC: 0 }
  const p = pool as unknown as { connect: (...a: unknown[]) => unknown }
  const gocConnect = p.connect
  const cq = c as unknown as { query: (...a: unknown[]) => unknown }
  const gocQuery = cq.query
  p.connect = (...a: unknown[]) => {
    if (typeof a[0] !== "function") dem.rieng++
    return gocConnect.apply(pool, a)
  }
  cq.query = (...a: unknown[]) => (dem.cauC++, gocQuery.apply(c, a))
  try {
    const goi = () => m.getPublicOffers("vn-hcmc", filters("kind=sale&limit=1"))
    if (trongAnh) await cungAnhChup(c, goi)
    else await goi()
  } finally {
    p.connect = gocConnect
    cq.query = gocQuery
  }
  return dem
}

test("DTD-3 trong ảnh chụp của thước đường đọc chạy trên client thước; ngoài ảnh chụp tắt JIT trên client riêng; bản phá gỡ rào đỏ", { skip: process.env.CI ? "CI không có dữ liệu thu" : boQuaTrongSuiteChung(DTD_PHA), timeout: 120_000 }, async (t) => {
  const c = new pg.Client({ connectionString: DB })
  await c.connect()
  try {
    await c.query("SET lock_timeout = '30s'")
    const { rows } = await c.query<{ k: string | null }>(`SELECT (SELECT relkind::text FROM pg_class WHERE oid = to_regclass('offer_area_band')) AS k`)
    if (rows[0].k !== "v") {
      t.skip("offer_area_band không phải VIEW (chưa áp 158, hay DB kiểu cloud): đường tắt JIT không bật")
      return
    }
    offersPublic.quenDai()
    // Ngoài ảnh chụp: đường tắt JIT lấy client riêng (đối chứng dương — không thì phép đếm dưới không phân biệt được).
    const ngoai = await demDuongChay(c, offersPublic, false)
    assert.ok(ngoai.rieng >= 1, `ngoài ảnh chụp mà không lấy client riêng (${ngoai.rieng}): đường tắt JIT không chạy`)
    // Trong ảnh chụp: mọi câu đi qua c, không client riêng nào.
    const trong = await demDuongChay(c, offersPublic, true)
    assert.equal(trong.rieng, 0, "trong ảnh chụp mà đường đọc lấy client riêng: hai phép đếm đọc hai ảnh chụp")
    assert.ok(trong.cauC >= 5, `trong ảnh chụp mà câu của getPublicOffers không chạy trên client thước (${trong.cauC} câu)`)
    // Chiều đỏ: gỡ rào ảnh chụp thì trong ảnh chụp vẫn lấy client riêng.
    const pha = await demDuongChay(c, await banPhaRao(), true)
    assert.ok(pha.rieng >= 1, "bản phá gỡ rào ảnh chụp mà phép đếm không thấy client riêng: ca này không phân biệt được")
  } finally {
    await c.end()
  }
})
