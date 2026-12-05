// doi-chieu-dem-dai.test.tsx — GC3 dien-tich-suy-ra-len-cong, R3-1 của lượt chấm 3: thước đếm độc lập của E4b
// (helpers/doi-chieu-dem.ts) phải tính tin thiếu m² có dải suy ra khi DB có offer_area_band, như đường đọc công khai.
// Tệp riêng để trần đã ký của tin-rao-doi-chieu.test.tsx (SCB-AC-2) không đổi. READ ONLY, chỉ in số.
import assert from "node:assert/strict"
import { after, test } from "node:test"
import pg from "pg"

import { pool } from "../src/lib/db"
import { CAU_DEM, HIEN, cauDemVoi, coDaiTren, cungAnhChup, doiChieuDem, hienVoi, type DemDoc } from "./helpers/doi-chieu-dem"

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

test("DTD-2 DB có dải: đếm mặc định khớp đường công khai; câu đếm bỏ dải đỏ đúng bằng số tin chỉ có dải", { skip: process.env.CI ? "CI không có dữ liệu thu" : false, timeout: 300_000 }, async (t) => {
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
