import Link from "next/link"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { LocalOnlyAlert } from "@/components/ops/local-only-alert"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { fmtInt } from "@/lib/format"
import { docTin, layVung, type TrangThaiLoc } from "@/lib/ops/people-ho-so"

import { PersonTinBang } from "./person-tin-bang"
import { VungHong, VungKhung, VungTrong } from "./person-vung"

/** Đường của một trang danh sách tin: trạng thái `tat-ca` và trang 1 không ghi lên URL. */
export function duongTin(partyKey: string, tt: TrangThaiLoc, trang: number): string {
  const q = new URLSearchParams()
  if (tt !== "tat-ca") q.set("tt", tt)
  if (trang > 1) q.set("trang", String(trang))
  const s = q.toString()
  return `/ops/people/${partyKey}${s ? `?${s}` : ""}#danh-sach-tin`
}

const LOC: { tt: TrangThaiLoc; nhan: string; dem: "tatCa" | "dangRao" | "daNghi" }[] = [
  { tt: "tat-ca", nhan: "Tất cả", dem: "tatCa" },
  { tt: "dang-rao", nhan: "Đang rao", dem: "dangRao" },
  { tt: "da-nghi", nhan: "Đã nghỉ", dem: "daNghi" },
]

/** Danh sách tin (AC-4): lọc trạng thái và 50 tin mỗi trang qua liên kết URL; không hiện khoá tin. */
export async function VungTin({ partyKey, loc }: { partyKey: string; loc: { tt: TrangThaiLoc; trang: number } }) {
  const v = await layVung(() => docTin(partyKey, loc))
  if (!v.ok) return <VungHong vung="danh-sach-tin" />
  const { rows, dem, tong, trang, soTrang, chiMayThu } = v.data
  return (
    <VungKhung vung="danh-sach-tin" mo="Mọi tin của người này, mới thấy nhất trước. Bấm loại tin để mở trang một căn." id="danh-sach-tin">
      <div className="flex flex-col gap-4">
        <ButtonGroup aria-label="Lọc theo trạng thái tin">
          {LOC.map((l) => (
            <Button
              key={l.tt}
              variant={l.tt === loc.tt ? "secondary" : "outline"}
              size="sm"
              nativeButton={false}
              aria-current={l.tt === loc.tt ? "page" : undefined}
              render={<Link href={duongTin(partyKey, l.tt, 1)} />}
              data-ho-so-loc={l.tt}
            >
              {l.nhan} · <span className="tabular-nums">{dem[l.dem] == null ? "—" : fmtInt(dem[l.dem])}</span>
            </Button>
          ))}
        </ButtonGroup>
        {chiMayThu ? (
          <div data-ho-so-chi-may-thu="tin-nghi">
            <LocalOnlyAlert title="Chỉ ở máy thu">Tin đã nghỉ chỉ có ở máy thu; máy chủ chỉ giữ tin đang rao. Mở cổng Ops trên máy thu để xem.</LocalOnlyAlert>
          </div>
        ) : rows.length === 0 ? (
          dem.tatCa === 0 ? (
            <VungTrong tieuDe="Người này chưa có tin nào" mo="Tin xuất hiện khi lượt dựng danh bạ gắn vai Người đăng cho người này." />
          ) : (
            <VungTrong tieuDe="Không có tin ở trạng thái này">
              <Button variant="outline" size="sm" nativeButton={false} render={<Link href={duongTin(partyKey, "tat-ca", 1)} />}>
                Xem tất cả
              </Button>
            </VungTrong>
          )
        ) : (
          <PersonTinBang rows={rows} />
        )}
        {tong > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-muted-foreground text-sm tabular-nums" data-ho-so-trang="">
              Trang {fmtInt(trang)}/{fmtInt(soTrang)} · {fmtInt(tong)} tin
            </span>
            <div className="flex items-center gap-2">
              {trang > 1 && (
                <Button variant="outline" size="sm" nativeButton={false} render={<Link href={duongTin(partyKey, loc.tt, trang - 1)} />}>
                  <ChevronLeftIcon data-icon="inline-start" aria-hidden="true" />
                  Trang trước
                </Button>
              )}
              {trang < soTrang && (
                <Button variant="outline" size="sm" nativeButton={false} render={<Link href={duongTin(partyKey, loc.tt, trang + 1)} />}>
                  Trang sau
                  <ChevronRightIcon data-icon="inline-end" aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </VungKhung>
  )
}
