// ai-calls.test.mjs — PL29 `so-cuoc-goi-ai` AC-5: ma trận viết trước 3 model (giá ≠ 0 · giá 0 · chưa có giá) × 2 kết quả
// (ok · lỗi) × 3 ngày giờ Việt Nam, có lượt sát nửa đêm. Số kỳ vọng tính tay, không suy từ hàm đang kiểm.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { AI_CALLS_SQL, AI_CALLS_SQL_MOC, AI_SPEND_SQL, ngayVN, phanVi, readAiCalls, tongHopDong, tomTat } from "./ai-calls.mjs"

const GIA = { "m-dat": { gia_vao: 10000, gia_ra: 40000 }, "m-local": { gia_vao: 0, gia_ra: 0 } } // m-moi: chưa có giá
const c = (at, viec, model, vao, ra, ms, ok = true) => ({ at, viec, model, input_tokens: vao, output_tokens: ra, latency_ms: ms, ok })
// Ba ngày VN: 27/10, 28/10, 29/10. 2026-10-27T16:59Z = 23:59 VN ngày 27; 2026-10-27T17:01Z = 00:01 VN ngày 28.
const CALLS = [
  c("2026-10-27T03:00:00Z", "judge", "m-dat", 1000, 200, 100),
  c("2026-10-27T16:59:00Z", "judge", "m-dat", 3000, 600, 300),
  c("2026-10-27T17:01:00Z", "judge", "m-dat", 500, 100, 200),
  c("2026-10-28T05:00:00Z", "judge", "m-dat", null, null, 50, false),
  c("2026-10-28T06:00:00Z", "enrich", "m-local", 2000, 400, 1000),
  c("2026-10-28T07:00:00Z", "enrich", "m-local", 1000, 100, 3000),
  c("2026-10-28T08:00:00Z", "enrich", "m-local", null, null, 2000, false),
  c("2026-10-29T01:00:00Z", "enrich", "m-moi", 700, 70, 400),
  c("2026-10-29T02:00:00Z", "enrich", "m-moi", 300, 30, 600, false),
]
// Kỳ vọng tính tay (USD = token × giá / 1e6, làm tròn 4 số). Giá cố ý lớn để số tính tay gọn.
const KY_VONG = [
  { ngay: "2026-10-29", viec: "enrich", model: "m-moi", cuoc: 2, loi: 1, tokenVao: 1000, tokenRa: 100, chiPhi: null, p50Ms: 500, p95Ms: 590 },
  { ngay: "2026-10-28", viec: "enrich", model: "m-local", cuoc: 3, loi: 1, tokenVao: 3000, tokenRa: 500, chiPhi: 0, p50Ms: 2000, p95Ms: 2900 },
  // ngày 28: lượt 00:01 VN (500 + 100) + lượt lỗi không token → 500×10000/1e6 + 100×40000/1e6 = 5 + 4 = 9
  { ngay: "2026-10-28", viec: "judge", model: "m-dat", cuoc: 2, loi: 1, tokenVao: 500, tokenRa: 100, chiPhi: 9, p50Ms: 125, p95Ms: 193 },
  // ngày 27: (1000 + 3000) × 0,01 + (200 + 600) × 0,04 = 40 + 32 = 72
  { ngay: "2026-10-27", viec: "judge", model: "m-dat", cuoc: 2, loi: 0, tokenVao: 4000, tokenRa: 800, chiPhi: 72, p50Ms: 200, p95Ms: 290 },
]

test("ngay theo gio Viet Nam: 16:59Z con ngay cu, 17:01Z sang ngay moi", () => {
  assert.equal(ngayVN("2026-10-27T16:59:00Z"), "2026-10-27")
  assert.equal(ngayVN("2026-10-27T17:01:00Z"), "2026-10-28")
})

test("phan vi noi suy tuyen tinh nhu percentile_cont", () => {
  assert.equal(phanVi([100, 300], 0.5), 200)
  assert.equal(phanVi([1000, 2000, 3000], 0.95), 2900)
  assert.equal(phanVi([], 0.5), null)
})

test("ma tran 3 model × 2 ket qua × 3 ngay: tung nhom dung so", () => {
  assert.deepEqual(tongHopDong(CALLS, GIA), KY_VONG)
})

test("CHUA CO GIA KHONG PHAI 0: model khong co dong gia → chi phi null", () => {
  const n = tongHopDong(CALLS, GIA).find((x) => x.model === "m-moi")
  assert.equal(n.chiPhi, null, "CHUA CO GIA KHONG PHAI 0")
  // đối chứng: model giá 0 thật thì chi phí là 0, không phải null
  assert.equal(tongHopDong(CALLS, GIA).find((x) => x.model === "m-local").chiPhi, 0)
})

test("doi chung do: ban dot bien coi model chua co gia la gia 0 → bat", () => {
  const dotBien = tongHopDong(CALLS, { ...GIA, "m-moi": { gia_vao: 0, gia_ra: 0 } })
  assert.notDeepEqual(dotBien, KY_VONG, "CHUA CO GIA KHONG PHAI 0")
})

test("tom tat: cong nhom co gia, dem nhom chua co gia", () => {
  assert.deepEqual(tomTat(KY_VONG), { cuoc: 9, loi: 3, tokenVao: 8500, tokenRa: 1500, chiPhi: 81, nhomChuaCoGia: 1 })
})

// HT87: giá có bậc, tính TỪNG LỜI rồi mới gom. Haiku: 0,1/0,5 USD một triệu token; lời quá 100.000 token vào thì 0,5/2,5.
const GIA_BAC = { h: { gia_vao: 0.1, gia_ra: 0.5, nguong_token: 100_000, gia_vao_tren: 0.5, gia_ra_tren: 2.5 } }
const tien = (...tokenVao) => tongHopDong(tokenVao.map((v) => c("2026-12-01T03:00:00Z", "doc", "h", v, 1000, 10)), GIA_BAC)[0].chiPhi
test("HT87 bac gia: 100.000 token gia thuong, 100.001 gia gap nam, hai loi 60.000 van gia thuong", () => {
  assert.equal(tien(100_000), 0.0105) // 100.000 × 0,1 + 1.000 × 0,5
  assert.equal(tien(100_001), 0.0525) // 100.001 × 0,5 + 1.000 × 2,5 = 52.500,5 → 0,0525
  assert.equal(tien(60_000, 60_000), 0.013) // 120.000 × 0,1 + 2.000 × 0,5
})
test("HT87 so tien giu bon so le, tong cua tomTat cung vay", () => {
  assert.equal(tien(1_000), 0.0006)
  assert.equal(tomTat([{ ...KY_VONG[1], chiPhi: 0.0006 }, { ...KY_VONG[1], chiPhi: 0.0105 }]).chiPhi, 0.0111)
})

// HT68: hai lần chụp khối aiCalls với cùng mốc OPS_FACTS_NOW phải gửi cùng câu và cùng mốc, không để now() của DB trượt
// cửa sổ giữa hai lần (VH2-AC-5 của scripts/nhip-song-db.test.mjs đỏ 2/10 lượt vì vậy). Client giả ghi lại câu và tham số.
// HT87: lượt đọc thứ hai là tổng tiền của ai_spend, cùng mốc.
const NHOM_TIEN = [{ nhom: "doc_lan_mot", ngay_usd: 3.2, thang_usd: 120.1 }, { nhom: "viec_khac", ngay_usd: 0.01, thang_usd: 9.3 }, { nhom: "doc_lan_hai", ngay_usd: 0, thang_usd: 0 }]
const clientGhi = () => { const goi = []; return { goi, query: async (sql, params) => { goi.push({ sql, params }); return { rows: sql === AI_SPEND_SQL ? NHOM_TIEN : [] } } } }
test("HT68 co moc: cau gui di la ban $2::timestamptz, khong con now(), tham so [days, moc ISO]", async () => {
  const cl = clientGhi()
  await readAiCalls(cl, 30, new Date("2026-12-03T05:00:00Z"))
  assert.deepEqual(cl.goi.slice(1), [{ sql: AI_SPEND_SQL, params: [new Date("2026-12-03T05:00:00Z")] }])
  assert.ok(!cl.goi[0].sql.includes("now()"), "bản có mốc không được còn now() — cửa sổ sẽ trượt theo giờ DB")
  assert.equal(cl.goi[0].sql, AI_CALLS_SQL_MOC)
  assert.match(cl.goi[0].sql, /c\.at >= \$2::timestamptz - make_interval\(days => \$1::int\) and c\.at <= \$2::timestamptz/,
    "cửa sổ có mốc phải chặn cả đầu trên ở mốc")
  assert.deepEqual(cl.goi[0].params, [30, "2026-12-03T05:00:00.000Z"])
})
test("HT68 khong moc: giu hanh vi cu — dung AI_CALLS_SQL voi now(), tham so [days]", async () => {
  const cl = clientGhi()
  const r = await readAiCalls(cl, 30)
  assert.equal(cl.goi[0].sql, AI_CALLS_SQL)
  assert.deepEqual(cl.goi[0].params, [30])
  assert.equal(r.days, 30)
  const t = JSON.parse(readFileSync(new URL("../../agent/config/tran-chung.json", import.meta.url), "utf8"))
  assert.deepEqual(r.tran, { ngayUsd: 3.21, ngayTran: t.ngay_usd, thangUsd: 129.4, thangTran: t.thang_usd })
})
test("HT68 hai ban chi khac dung cho moc cua cua so", () => {
  assert.ok(AI_CALLS_SQL_MOC, "phải dựng được bản có mốc")
  assert.equal(AI_CALLS_SQL_MOC.replace("$2::timestamptz - make_interval(days => $1::int) and c.at <= $2::timestamptz", "now() - make_interval(days => $1::int)"), AI_CALLS_SQL)
})
