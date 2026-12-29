// so-thu-doi-chieu.ts — đối chiếu bảng số trên trang với dòng trong dq_check_results (BT34 E1, E8, E10). Đọc thẳng `detail`, KHÔNG dùng hàm gộp của app,
// nên app gộp sai là lệch. Trả danh sách câu, mỗi câu nêu mã và ngày.
import { JSDOM } from "jsdom"

export type Dong = { entity: string; check_name: string; detail: string | null }
type Ngay = { day: string; runs: number; items: number | null; snapshots: number; unreadable: number }
type Chi = { day: string; volume: { day: string; channels: (Omit<Ngay, "day"> & { channel: string })[] }; cells: { completeness: { measures: { measure: string; key: string | null; value: number | null; limit: number | null; unit: string }[] } } }

/** Thước vẽ thành đường của từng nguồn, viết tay. */
const THUOC: Record<string, string> = { S01: "listings_seen_35d", S02: "markets_updated_8d", S03: "new_offers_per_day_7d", S06: "sale_ads_36h", S08: "units_per_run", S09: "units_vs_published", S10: "projects_per_run" }

const so = (td: Element | null | undefined) => { const d = td?.querySelector("data"); return d ? Number(d.getAttribute("value")) : null }

export function doiChieu(goc: Element | string, dong: Dong[], { chi, soNgay = 60 }: { chi: (code: string) => boolean; soNgay?: number }) {
  const el = typeof goc === "string" ? new JSDOM(goc).window.document.body : goc
  const lech: string[] = []
  let diem = 0
  const c2 = dong.filter((d) => d.check_name === "scorecard:chuan-dau-ra").map((d) => ({ code: d.entity, ...(JSON.parse(d.detail!) as Chi) }))
  const cuoi = c2.map((d) => d.day).sort().at(-1) // ngày đo mới nhất của mọi nguồn, kể cả nguồn ngoài phạm vi
  if (!cuoi) return { diem, lech: ["không có dòng nào để đối chiếu"], nguon: [] as string[] }
  const dau = new Date(Date.parse(cuoi) - (soNgay - 1) * 864e5).toISOString().slice(0, 10)
  const can = [...new Set(c2.filter((d) => d.day === cuoi && chi(d.code)).map((d) => d.code))].sort()
  const khoi = new Map([...el.querySelectorAll("[data-so-thu-nguon]")].map((n) => [n.getAttribute("data-so-thu-nguon")!, n]))
  for (const code of can) {
    const n = khoi.get(code)
    if (!n) { lech.push(`${code}: không có hình trên trang`); continue }
    const hang = (bang: string) => new Map([...n.querySelectorAll(`[data-bang=${bang}] tbody tr`)].map((tr) => [tr.getAttribute("data-ngay")!, [...tr.querySelectorAll("td")]]))
    const thu = new Map<string, Ngay>()
    for (const d of dong.filter((x) => x.check_name === "scorecard:so-thu-cu" && x.entity === code)) for (const x of (JSON.parse(d.detail!) as { days: Ngay[] }).days) thu.set(x.day, x)
    const cua = c2.filter((x) => x.code === code)
    for (const d of cua) thu.set(d.volume.day, { day: d.volume.day, ...d.volume.channels.find((c) => c.channel === "scan")! })
    const cot = hang("cot")
    if (cot.size !== soNgay) lech.push(`${code}: bảng số thu có ${cot.size} ngày, phải ${soNgay}`)
    for (const [day, td] of cot) {
      const v = thu.get(day), thay = so(td[0])
      // không có bản nào thì trang ghi 0 hoặc để trống tuỳ nhịp nguồn (ca AC-3 xét riêng); ở đây chỉ đòi không có số khác 0
      if (v && !v.snapshots ? (thay ?? 0) !== 0 : thay !== (v?.items ?? null)) lech.push(`${code} ngày ${day}: số thu ${thay}, dòng lưu ${v?.items ?? null}`)
      if (v) diem++
    }
    const duong = hang("duong")
    const thuoc = (d: Chi) => d.cells.completeness.measures.find((x) => (x.measure === "completeness.limit" ? x.key : x.measure) === THUOC[code])
    const donVi = thuoc(cua.find((x) => x.day === cuoi)!)?.unit
    for (const d of cua.filter((x) => x.day >= dau)) {
      const m = thuoc(d)
      if (!m) continue
      const td = duong.get(d.day)
      if (m.unit !== donVi) { if (td) lech.push(`${code} ngày ${d.day}: số «đủ» khác đơn vị mà vẫn lên đường`); continue }
      if (!td || so(td[0]) !== m.value || so(td[1]) !== m.limit) lech.push(`${code} ngày ${d.day}: số đủ ${so(td?.[0])} mức ${so(td?.[1])}, dòng lưu ${m.value} mức ${m.limit}`)
      diem++
    }
  }
  for (const code of khoi.keys()) if (!can.includes(code)) lech.push(`${code}: có hình mà không có dòng ở ngày đo mới nhất`)
  return { diem, lech, nguon: [...khoi.keys()] }
}
