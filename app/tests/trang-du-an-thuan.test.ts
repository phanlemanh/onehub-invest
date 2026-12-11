// trang-du-an-thuan.test.ts — hồ sơ _acceptance/trang-du-an-invest, ca thuần (không DB) cho ba hàm chữ của trang dự án: ngày lịch
// của bản chụp danh mục (E4 vòng chấm 1), gộp tên toà trùng kiểu viết, dấu phẩy thập phân trong quy mô. Đáp án viết tay.
// Chạy: cd app && env -u DATABASE_URL node --import tsx --test tests/trang-du-an-thuan.test.ts
import { test } from "node:test"
import assert from "node:assert/strict"

import { gopToaTrung, ngayLich, soThapPhanVn } from "../src/lib/projects-public"

test("DA13-thuan ngayLich giữ ngày lịch, từ chối chữ khác dạng", () => {
  assert.equal(ngayLich("2026-12-01"), "2026-12-01")
  assert.equal(ngayLich(" 2026-12-01 "), "2026-12-01")
  assert.equal(ngayLich("2026-12-01T00:00:00Z"), null)
  assert.equal(ngayLich(null), null)
  assert.equal(ngayLich(""), null)
})

test("DA13-thuan gopToaTrung: bản có dấu thắng, thứ tự giữ, khác chữ không gộp", () => {
  assert.deepEqual(gopToaTrung(["TOA A1", "Toà A1", "Toà B2", "TOA B2", "Toà C"]), ["Toà A1", "Toà B2", "Toà C"])
  assert.deepEqual(gopToaTrung(["Đông", "DONG"]), ["Đông"])
  assert.deepEqual(gopToaTrung(["A1", "A2"]), ["A1", "A2"])
  assert.deepEqual(gopToaTrung(["S1", "S1"]), ["S1"])
})

test("DA13-thuan soThapPhanVn đổi dấu chấm thập phân trước ha, m² — không đụng nghìn", () => {
  assert.equal(soThapPhanVn("423.6 ha"), "423,6 ha")
  assert.equal(soThapPhanVn("Diện tích 12.75ha, 1.200 căn"), "Diện tích 12,75ha, 1.200 căn")
  assert.equal(soThapPhanVn("5.000 m²"), "5.000 m²")
  assert.equal(soThapPhanVn(null), null)
})

// Lượt ghim 11/12 đỏ 42703 «column "__dien_tich__" does not exist»: countPublicOffers (DA13) gọi pool.query với `where` của
// whereOf, mà từ GC3 VISIBLE mang mã giữ chỗ `__DIEN_TICH__` chỉ truyVan thay. Ca này soát mã nguồn: không lời gọi pool.query nào
// trong offers-public.ts nhận câu dựng từ VISIBLE hay whereOf.
const MA_GIU_CHO = ["${where}", "${VISIBLE}", "whereOf("]

/** Đối số của từng lời gọi `pool.query(` trong mã nguồn — đếm ngoặc tròn từ «(» mở tới «)» đóng cùng mức. */
function doiSoPoolQuery(src: string): string[] {
  const ra: string[] = []
  // Chỉ lời gọi (kể cả có kiểu `pool.query<{…}>(`), không chữ «pool.query» trong chú thích.
  for (const m of src.matchAll(/pool\.query\s*(?:<[^>]*>)?\s*\(/g)) {
    const mo = m.index + m[0].length - 1
    let muc = 0
    let j = mo
    for (; j < src.length; j++) {
      if (src[j] === "(") muc++
      else if (src[j] === ")" && --muc === 0) break
    }
    ra.push(src.slice(mo, j + 1))
  }
  return ra
}

const poolQueryMangMaGiuCho = (src: string) => doiSoPoolQuery(src).filter((a) => MA_GIU_CHO.some((m) => a.includes(m)))

test("DA13-thuan câu tin công khai không đi pool.query (mã giữ chỗ GC3 phải qua truyVan)", async () => {
  const { readFileSync } = await import("node:fs")
  const src = readFileSync(new URL("../src/lib/offers-public.ts", import.meta.url), "utf8")
  assert.ok(doiSoPoolQuery(src).length >= 5, "bộ soát không thấy lời gọi pool.query nào — phép đo hỏng")
  assert.deepEqual(poolQueryMangMaGiuCho(src), [])
  // Đối chứng dương: đúng dạng lỗi của lượt ghim 11/12 bị bắt.
  const loi = "const { rows } = await pool.query(`SELECT count(*)::int AS n FROM sale_offers o WHERE ${where}`, params);"
  assert.equal(poolQueryMangMaGiuCho(loi).length, 1)
})
