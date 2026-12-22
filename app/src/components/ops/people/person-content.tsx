import { notFound } from "next/navigation"

import type { User } from "@/lib/auth"
import { localOnlyTable } from "@/lib/ops-queries"
import { xemNoiDungTin } from "@/lib/ops-access"
import { hoSoDau, parseTrang, parseTrangThai } from "@/lib/ops/people-ho-so"
import { soCheBiDanh } from "@/lib/ops/people-nguon"

import { PersonView } from "./person-view"

/**
 * Nội dung /ops/people/[partyKey]. Chạy ở máy thu và trên cloud (NG5). DB thiếu bảng parties → cảnh báo, không truy vấn; khoá sai khuôn hay không có → 404;
 * khoá đã gộp → thẻ «Đã gộp vào …» kèm bằng chứng của khoá (Hỏi-3).
 */
export async function PersonContent({ user, partyKey, tt, trang }: { user: User; partyKey: string; tt?: string; trang?: string }) {
  if (await localOnlyTable("parties")) return <PersonView mode="cloud" partyKey={partyKey} />
  const xem = xemNoiDungTin(user)
  const [dau, entries] = await Promise.all([hoSoDau(partyKey), xem ? soCheBiDanh() : Promise.resolve([])])
  if (!dau) notFound()
  if (dau.nguoiCuoi) {
    return (
      <PersonView
        mode="merged"
        partyKey={dau.partyKey}
        source={dau.source}
        statusLabel={dau.statusLabel}
        nguoiCuoi={dau.nguoiCuoi}
        xem={xem}
        entries={entries}
      />
    )
  }
  return (
    <PersonView
      mode="local"
      partyKey={dau.partyKey}
      source={dau.source}
      status={dau.status}
      statusLabel={dau.statusLabel}
      xem={xem}
      entries={entries}
      loc={{ tt: parseTrangThai(tt), trang: parseTrang(trang) }}
    />
  )
}
