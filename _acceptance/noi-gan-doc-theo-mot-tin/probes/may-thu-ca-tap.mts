// may-thu-ca-tap.mts — NG1 E6 (AC-6): getPublicOffer (import app/src/lib/offers-public.ts, không sửa) cho mọi tin của bản chép do
// may-thu.sh dựng; mỗi lời gọi trần 5 s; tổng ≤ 45′, p95 ≤ 300 ms; ca hết giờ ghi «hạ tầng» và chạy lại riêng một lần.
// Vượt tổng hay p95 → in «lật: bảng hoá registry_buildings», thoát 1. Chạy từ app/ bằng `node --import tsx` (may-thu.sh ca-tap).
// Tiến độ (GS 05/12, vòng 2 chạm trần 50′ mà không in số): mỗi 2.000 lời gọi in một dòng, ghi thẳng fd 1 không đệm; nhận TERM/INT thì in
// tổng kết dở («dở») rồi thoát 143/130 — số dở không phải kết luận AC-6.
import { writeSync } from "node:fs"
import { getPublicOffer } from "../../../app/src/lib/offers-public"
import { pool } from "../../../app/src/lib/db"

const TRAN_GOI_MS = 5000, TRAN_TONG_PHUT = 45, TRAN_P95_MS = 300
const MOI_DONG = 2000
const inNgay = (dong: string) => { writeSync(1, dong + "\n") }

const db = (await pool.query("SELECT current_database() AS db")).rows[0].db as string
if (!/^oneinvest_suite_[a-z0-9_]+$/.test(db)) { console.log(`FAIL DB đích ${db} không phải bản chép dùng một lần`); process.exit(1) }
const ids = (await pool.query("SELECT offer_id FROM sale_offers ORDER BY offer_id")).rows.map((r) => r.offer_id as string)

const goi = async (id: string): Promise<number | "het-gio"> => {
  const t = performance.now()
  let hen: ReturnType<typeof setTimeout> | undefined
  const kq = await Promise.race([
    getPublicOffer(id).then(() => "xong" as const),
    new Promise<"het-gio">((r) => { hen = setTimeout(() => r("het-gio"), TRAN_GOI_MS) }),
  ])
  clearTimeout(hen)
  return kq === "het-gio" ? "het-gio" : performance.now() - t
}

const t0 = performance.now()
const ms: number[] = []
const hetGio: string[] = []
let daGoi = 0
const soDo = () => {
  const s = [...ms].sort((a, b) => a - b)
  const pv = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0
  return `p50 ${pv(0.5).toFixed(1)} · p95 ${pv(0.95).toFixed(1)} · max ${(s.at(-1) ?? 0).toFixed(1)} ms · hết giờ ${hetGio.length}`
}
const tienDo = (nhan: string) =>
  inNgay(`may-thu ca-tap ${nhan}: ${daGoi}/${ids.length} lời gọi · ${((performance.now() - t0) / 1000).toFixed(0)} s · ${soDo()}`)
for (const [tin, ma] of [["SIGTERM", 143], ["SIGINT", 130]] as const) {
  process.on(tin, () => { tienDo(`dở (nhận ${tin})`); process.exit(ma) })
}
inNgay(`may-thu ca-tap: bắt đầu ${ids.length} tin trên ${db}`)
for (const id of ids) {
  const r = await goi(id); if (r === "het-gio") hetGio.push(id); else ms.push(r)
  daGoi += 1
  if (daGoi % MOI_DONG === 0) tienDo("tiến độ")
}
const conHet: string[] = []
for (const id of hetGio) { console.log(`hạ tầng: ${id} hết giờ ${TRAN_GOI_MS} ms — chạy lại một lần`); const r = await goi(id); if (r === "het-gio") conHet.push(id); else ms.push(r) }
const tong = (performance.now() - t0) / 60000
const s = [...ms].sort((a, b) => a - b)
const pv = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0
console.log(`may-thu ca-tap: ${ids.length} tin trên ${db} · tổng ${tong.toFixed(1)}′ · p50 ${pv(0.5).toFixed(1)} · p95 ${pv(0.95).toFixed(1)} · max ${(s.at(-1) ?? 0).toFixed(1)} ms · hết giờ ${hetGio.length} (còn hết sau chạy lại ${conHet.length})`)
await pool.end()
let rc = 0
if (tong > TRAN_TONG_PHUT || pv(0.95) > TRAN_P95_MS) { console.log("lật: bảng hoá registry_buildings"); rc = 1 }
if (conHet.length) { console.log(`FAIL hết giờ sau chạy lại: ${conHet.slice(0, 5).join(", ")}`); rc = 1 }
if (!rc) console.log("may-thu ca-tap: đạt")
process.exit(rc)
