import { Button } from "@/components/ui/button"
import { fmtVnDate } from "@/lib/format"
import { docLienHe, docNg1, layVung, loiGiaiDiem } from "@/lib/ops/people-ho-so"
import { hienBiDanh, laMoiGioi, telHref } from "@/lib/ops/people"
import type { SourceNameEntry } from "@/lib/mask-source-names"

import { MoiGioiBadge } from "./people-badges"
import { AN_VOI_VIEWER } from "./people-text"
import { ChuaBiet, Dong, VungHong, VungKhung } from "./person-vung"

const An = () => <span className="text-muted-foreground text-xs">{AN_VOI_VIEWER}</span>

/**
 * Thẻ liên hệ (AC-1): tên chính và tên khác, nguồn, nhãn môi giới suy luận, số kèm căn cứ và nút gọi, tài khoản dạng chữ,
 * lần đầu và lần cuối thấy, điểm tiềm năng. Đọc theo chuỗi gộp; vai Người xem thấy «Ẩn» thay mọi tên, số, tài khoản.
 */
export async function VungLienHe({ partyKey, source, xem, entries }: { partyKey: string; source: string; xem: boolean; entries: SourceNameEntry[] }) {
  const [lh, ng] = await Promise.all([layVung(() => docLienHe(partyKey)), layVung(() => docNg1(partyKey))])
  if (!lh.ok) return <VungHong vung="lien-he" />
  const { ten, so, taiKhoan, soTinSong } = lh.data
  const ng1 = ng.ok ? ng.data : null
  const chu = (kind: string, v: string | null) => hienBiDanh(kind, v, entries, xem)
  const diem = ng1 ? loiGiaiDiem(ng1.potentialScore, ng1.potentialEvidence) : null
  return (
    <VungKhung vung="lien-he" mo="Ai, gọi số nào, từ bao giờ.">
      <dl className="flex flex-col gap-2">
        <Dong nhan="Tên chính">{!xem ? <An /> : ten[0] ? chu("ten", ten[0]) : <ChuaBiet />}</Dong>
        {ten.length > 1 && <Dong nhan="Tên khác">{!xem ? <An /> : ten.slice(1).map((t) => chu("ten", t)).join(" · ")}</Dong>}
        <Dong nhan="Nguồn"><span translate="no">{source}</span></Dong>
        {laMoiGioi(soTinSong) && (
          <div className="flex justify-end">
            <MoiGioiBadge />
          </div>
        )}
        <Dong nhan="Số điện thoại">
          {!xem ? (
            <An />
          ) : so.length === 0 ? (
            <ChuaBiet />
          ) : (
            <ul className="flex flex-col items-end gap-1">
              {so.map((s) => {
                const tel = telHref("sdt", s.value, xem)
                return (
                  <li key={s.value} className="flex flex-wrap items-baseline justify-end gap-2" data-ho-so-so={s.canCu}>
                    {tel ? (
                      <Button variant="link" size="xs" className="px-0 tabular-nums" nativeButton={false} render={<a href={tel} />}>
                        <span translate="no">{chu("sdt", s.value)}</span>
                      </Button>
                    ) : (
                      <span className="tabular-nums" translate="no">{chu("sdt", s.value)}</span>
                    )}
                    <span className="text-muted-foreground text-xs">{s.canCu}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </Dong>
        <Dong nhan="Tài khoản">
          {!xem ? <An /> : taiKhoan.length === 0 ? <ChuaBiet /> : <span translate="no">{taiKhoan.map((t) => chu("tai_khoan_nguon", t)).join(" · ")}</span>}
        </Dong>
        <Dong nhan="Lần đầu thấy">{ng1?.firstSeen ? <span className="tabular-nums">{fmtVnDate(ng1.firstSeen)}</span> : <ChuaBiet />}</Dong>
        <Dong nhan="Lần cuối thấy">{ng1?.lastSeen ? <span className="tabular-nums">{fmtVnDate(ng1.lastSeen)}</span> : <ChuaBiet />}</Dong>
        <div className="flex flex-col gap-1 text-sm" data-ho-so-dong="Điểm tiềm năng">
          <dt className="text-muted-foreground">Điểm tiềm năng</dt>
          <dd className="text-pretty">{diem ? <span data-ho-so-diem="">{diem}</span> : <ChuaBiet />}</dd>
        </div>
      </dl>
    </VungKhung>
  )
}
