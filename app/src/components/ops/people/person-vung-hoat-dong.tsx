import { fmtInt } from "@/lib/format"
import { docVungHoatDong, layVung } from "@/lib/ops/people-ho-so"

import { PersonBanDo } from "./person-ban-do"
import { PersonLuoi, type DongLuoi } from "./person-luoi"
import { VungHong, VungKhung, VungTrong } from "./person-vung"

const COT_PHUONG = [{ id: "ten", tieuDe: "Phường", rong: 240 }, { id: "so", tieuDe: "Tin đang rao", rong: 120 }]
const COT_DU_AN = [{ id: "ten", tieuDe: "Dự án", rong: 240 }, { id: "so", tieuDe: "Tin đang rao", rong: 120 }]
const soO = (n: number) => <span className="tabular-nums">{fmtInt(n)}</span>

/**
 * Vùng hoạt động (AC-3): bản đồ tô phường, bảng phường và bảng dự án theo số tin đang rao, giảm dần. Tin đang rao không
 * phường thành một dòng «N tin chưa biết phường»; người không phường nào thấy «Chưa biết vùng hoạt động».
 */
export async function VungHoatDong({ partyKey }: { partyKey: string }) {
  const v = await layVung(() => docVungHoatDong(partyKey))
  if (!v.ok) return <VungHong vung="vung-hoat-dong" />
  const { phuong, khongPhuong, duAn, banDo } = v.data
  const chuaBietPhuong = `${fmtInt(khongPhuong)} tin chưa biết phường`
  if (phuong.length === 0) {
    return (
      <VungKhung vung="vung-hoat-dong">
        <VungTrong tieuDe="Chưa biết vùng hoạt động" mo={khongPhuong > 0 ? `${chuaBietPhuong}. Xem từng tin ở danh sách bên dưới.` : "Người này chưa có tin đang rao."} />
      </VungKhung>
    )
  }
  const dongPhuong: DongLuoi[] = phuong.map((p) => ({ id: p.areaId, o: { ten: p.ten, so: soO(p.soTin) } }))
  if (khongPhuong > 0) dongPhuong.push({ id: "khong-phuong", o: { ten: <span className="text-muted-foreground">{chuaBietPhuong}</span>, so: soO(khongPhuong) } })
  return (
    <VungKhung vung="vung-hoat-dong" mo="Phường và dự án người này đang rao, tô theo số tin." id="vung-hoat-dong">
      <div className="flex flex-col gap-4">
        {banDo.length > 0 && <PersonBanDo areas={banDo} />}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <PersonLuoi cot={COT_PHUONG} dong={dongPhuong} />
          {duAn.length > 0 ? (
            <PersonLuoi cot={COT_DU_AN} dong={duAn.map((d) => ({ id: d.nodeId, o: { ten: d.ten, so: soO(d.soTin) } }))} />
          ) : (
            <p className="text-muted-foreground text-sm">Chưa có tin đang rao nào gắn được dự án.</p>
          )}
        </div>
      </div>
    </VungKhung>
  )
}
