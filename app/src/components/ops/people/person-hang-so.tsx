import { StatTiles } from "@/components/page/stat-tiles"
import { fmtInt } from "@/lib/format"
import { CHUA_BIET, CHUA_CO_NG1, docNg1, layVung, type Ng1 } from "@/lib/ops/people-ho-so"

import { ngayLich } from "./people-text"
import { TIEU_DE_VUNG, VungHong, VungKhung, VungTrong } from "./person-vung"

const so = (v: number | null) => (v == null ? CHUA_BIET : fmtInt(v))

/** Tám ô của hàng số, đọc nguyên văn NG1 (AC-2): «đang rao» = active + unknown (tin chưa nghỉ), NULL → «chưa biết». */
export function oHangSo(n: Ng1): { title: string; value: string }[] {
  const dangRao = n.nOffersActive == null || n.nOffersUnknown == null ? null : n.nOffersActive + n.nOffersUnknown
  return [
    { title: "Tin đang rao", value: so(dangRao) },
    { title: "Mới 30 ngày", value: so(n.nOffersNew30d) },
    { title: "Tin đã nghỉ", value: so(n.nOffersRetired) },
    { title: "Bán đang rao", value: so(n.nSaleActive) },
    { title: "Thuê đang rao", value: so(n.nRentActive) },
    { title: "Số phường", value: so(n.nAreas) },
    { title: "Số dự án", value: so(n.nProjects) },
    { title: "Tuần hoạt động", value: n.activeWeeks13 == null ? CHUA_BIET : `${fmtInt(n.activeWeeks13)} / 13` },
  ]
}

/** Hàng số của hồ sơ; bảng NG1 vắng hay chưa có dòng của người → «Chưa có số tổng hợp». */
export async function VungHangSo({ partyKey }: { partyKey: string }) {
  const ng = await layVung(() => docNg1(partyKey))
  if (!ng.ok) return <VungHong vung="hang-so" />
  if (!ng.data) {
    return (
      <VungKhung vung="hang-so">
        <VungTrong tieuDe={CHUA_CO_NG1} mo="Danh sách tin và bằng chứng bên dưới vẫn đọc thẳng từ dữ liệu tin." />
      </VungKhung>
    )
  }
  const footer = ng.data.asOf ? `Tổng hợp ngày ${ngayLich(ng.data.asOf)}` : "Tổng hợp theo người (NG1)"
  return (
    <section className="flex min-w-0 flex-col gap-3" data-ho-so-vung="hang-so" aria-labelledby="ho-so-hang-so">
      <h2 id="ho-so-hang-so" className="text-sm font-semibold tracking-tight">{TIEU_DE_VUNG["hang-so"]}</h2>
      <StatTiles items={oHangSo(ng.data).map((o) => ({ ...o, footer }))} />
    </section>
  )
}
