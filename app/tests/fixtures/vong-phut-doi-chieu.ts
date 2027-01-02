// vong-phut-doi-chieu.ts — so bảng số của khối vòng phút trên trang với dòng đã lưu (BT37 E2, E5, E10 và bước sau khi áp). Đọc thẳng `detail`, KHÔNG dùng
// hàm gộp của app, nên app gộp sai là lệch. Trả danh sách câu, mỗi câu nêu ngày.
import { JSDOM } from "jsdom"

export type Dong = { entity: string; detail: string | null }
type So = { n: number; p50: number | null; p90: number | null; muon: number; cho: number }
const VI = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 })

export function doiChieu(goc: Element | string, dong: Dong[], soNgay = 30) {
  const el = typeof goc === "string" ? new JSDOM(goc).window.document.body : goc
  const lech: string[] = []
  const khoi = el.querySelector("[data-vong-phut]")
  if (!khoi) return { ngayCoDiem: 0, diem: 0, lech: ["không có khối vòng phút trên trang"] }
  const hang = new Map([...khoi.querySelectorAll("tbody tr[data-ngay]")].map((tr) => [tr.getAttribute("data-ngay")!, [...tr.querySelectorAll("td")].map((t) => t.textContent ?? "")]))
  const moi = new Map(dong.map((d) => [d.entity, d])) // dòng sau thắng: bên gọi xếp theo giờ ghi
  const cuoi = [...moi.keys()].sort().at(-1)
  let diem = 0, ngayCoDiem = 0
  for (const [day, d] of moi) {
    if (!cuoi || Date.parse(cuoi) - Date.parse(day) >= soNgay * 864e5) continue
    const x = JSON.parse(d.detail!) as { chot: boolean; chu: So; anh: So | null }
    const td = hang.get(day)
    if (!td) { lech.push(`${day}: có dòng mà không có trên trang`); continue }
    const phut = (s: So | null, k: "p50" | "p90") => (!s ? "chưa đo" : s[k] !== null ? VI.format(s[k]) : s.n ? "chưa tới" : "không có số")
    const can = [phut(x.anh, "p50"), phut(x.chu, "p50"), phut(x.anh, "p90"), phut(x.chu, "p90"), VI.format(x.chu.n), x.chot ? VI.format(x.chu.muon + x.chu.cho) : "không có số"]
    can.forEach((c, i) => { diem++; if (td[i] !== c) lech.push(`${day} cột ${i + 1}: trang «${td[i]}», dòng «${c}»`) })
    if (x.chu.p50 !== null) ngayCoDiem++
  }
  return { ngayCoDiem, diem, lech }
}
