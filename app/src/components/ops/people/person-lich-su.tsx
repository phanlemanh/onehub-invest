import { LocalOnlyAlert } from "@/components/ops/local-only-alert"
import { Badge } from "@/components/reui/badge"
import { Timeline, TimelineContent, TimelineHeader, TimelineItem, TimelineSeparator, TimelineTitle } from "@/components/reui/timeline"
import { fmtVnDateTime } from "@/lib/format"
import { LABELS_VI } from "@/lib/vocab.generated"
import { CHUA_CO_NG1, docLichSu, docNg1, layVung, type LoaiSuKien } from "@/lib/ops/people-ho-so"

import { PersonTuanChart } from "./person-tuan-chart"
import { VungHong, VungKhung, VungTrong } from "./person-vung"

const NHAN: Record<LoaiSuKien, string> = {
  "tin-dau": "Tin",
  ...LABELS_VI.registry_event_kind,
  "bi-danh-moi": "Bí danh",
  "bi-danh-nghi": "Bí danh",
}

/** Lịch sử hoạt động (AC-5): số tin mới theo tuần của NG1 và dòng sự kiện danh bạ, mới nhất trước. */
export async function VungLichSu({ partyKey }: { partyKey: string }) {
  const ng = await layVung(() => docNg1(partyKey))
  const ng1 = ng.ok ? ng.data : null
  const ls = await layVung(() => docLichSu(partyKey, ng1))
  if (!ls.ok || !ng.ok) return <VungHong vung="lich-su" />
  const weeks = ng1?.weeks ?? []
  const { suKien, chiMayThu } = ls.data
  return (
    <VungKhung vung="lich-su" mo="Tin mới theo tuần và các lần danh bạ đổi về người này.">
      <div className="flex flex-col gap-6">
        {weeks.length > 0 ? (
          <PersonTuanChart weeks={weeks} />
        ) : (
          <p className="text-muted-foreground text-sm" data-ho-so-chua-ng1="">{CHUA_CO_NG1}</p>
        )}
        {chiMayThu && (
          <div data-ho-so-chi-may-thu="su-kien">
            <LocalOnlyAlert title="Chỉ ở máy thu">Sự kiện gộp, tách của danh bạ chỉ có ở máy thu. Mở cổng Ops trên máy thu để xem.</LocalOnlyAlert>
          </div>
        )}
        {suKien.length === 0 ? (
          <VungTrong tieuDe="Chưa có sự kiện nào" mo="Sự kiện xuất hiện khi người này có tin đầu, bí danh mới hay được gộp, tách." />
        ) : (
          <Timeline>
            {suKien.map((e, i) => (
              <TimelineItem key={`${e.at}-${i}`} step={i + 1} className={i === suKien.length - 1 ? "pb-0" : "pb-6"} data-ho-so-su-kien={e.loai}>
                <TimelineHeader>
                  <TimelineSeparator />
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <TimelineTitle className="min-w-0 text-sm font-medium wrap-anywhere">{e.chu}</TimelineTitle>
                    <Badge variant="outline">{NHAN[e.loai] ?? e.loai}</Badge>
                  </div>
                </TimelineHeader>
                <TimelineContent className="mt-1">
                  <span className="text-muted-foreground text-xs tabular-nums">{fmtVnDateTime(e.at)}</span>
                </TimelineContent>
              </TimelineItem>
            ))}
          </Timeline>
        )}
      </div>
    </VungKhung>
  )
}
