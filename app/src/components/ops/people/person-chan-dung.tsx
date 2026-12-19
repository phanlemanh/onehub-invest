import { LABELS_VI } from "@/lib/vocab.generated"
import { fmtCompact, fmtInt, fmtPct } from "@/lib/format"
import { CHUA_BIET, CHUA_CO_NG1, cauGoiY, docNg1, docPhanRa, layVung, type Ng1 } from "@/lib/ops/people-ho-so"

import { ChuaBiet, Dong, VungHong, VungKhung, VungTrong } from "./person-vung"

const NHAN_LOAI = LABELS_VI.property_type as Record<string, string>

const khoang = (p25: number | null, p75: number | null) => (p25 != null && p75 != null ? `${fmtCompact(p25)}–${fmtCompact(p75)}` : null)

/** Tỉ lệ bán/thuê trên tin đang rao của NG1; cả hai 0 hay thiếu → null. */
export function tiLeBanThue(n: Pick<Ng1, "nSaleActive" | "nRentActive">): string | null {
  const ban = n.nSaleActive
  const thue = n.nRentActive
  if (ban == null || thue == null || ban + thue === 0) return null
  return `Bán ${fmtPct(ban / (ban + thue), 0)} · Thuê ${fmtPct(thue / (ban + thue), 0)}`
}

/**
 * Chân dung (AC-6): tỉ lệ bán/thuê, khoảng giá p25–p75 theo loại tin (từ NG1), khu và dự án chính, phân bố loại nhà đếm độc
 * lập trên tin đang rao (`unknown` gom vào «chưa biết»), và một câu gợi ý mở lời dựng từ các số ấy.
 */
export async function VungChanDung({ partyKey }: { partyKey: string }) {
  const [ng, pr] = await Promise.all([layVung(() => docNg1(partyKey)), layVung(() => docPhanRa(partyKey))])
  if (!ng.ok || !pr.ok) return <VungHong vung="chan-dung" />
  const n = ng.data
  const loaiNha = pr.data.loaiNha
  if (!n) {
    return (
      <VungKhung vung="chan-dung">
        <VungTrong tieuDe={CHUA_CO_NG1} />
      </VungKhung>
    )
  }
  const giaBan = khoang(n.salePriceP25, n.salePriceP75)
  const giaThue = khoang(n.rentPriceP25, n.rentPriceP75)
  const tong = loaiNha.reduce((s, l) => s + l.soTin, 0)
  const loaiDau = loaiNha.find((l) => l.loai != null)
  const thueNhieuHon = (n.nRentActive ?? 0) > (n.nSaleActive ?? 0)
  const goiY = cauGoiY({
    ban: n.nSaleActive,
    thue: n.nRentActive,
    loaiNhieuNhat: loaiDau?.loai ? (NHAN_LOAI[loaiDau.loai] ?? loaiDau.loai) : null,
    khoangGia: thueNhieuHon ? (giaThue ? `giá thuê ${giaThue}` : null) : giaBan ? `giá bán ${giaBan}` : null,
    khuChinh: n.mainAreaTen,
  })
  return (
    <VungKhung vung="chan-dung" mo="Người này thường rao gì, ở đâu, giá nào.">
      <div className="flex flex-col gap-4">
        <dl className="flex flex-col gap-2">
          <Dong nhan="Bán / thuê">{tiLeBanThue(n) ?? <ChuaBiet />}</Dong>
          <Dong nhan="Giá bán p25–p75">{giaBan ?? <ChuaBiet />}</Dong>
          {(n.nRentActive ?? 0) > 0 && <Dong nhan="Giá thuê p25–p75">{giaThue ?? <ChuaBiet />}</Dong>}
          <Dong nhan="Khu chính">{n.mainAreaTen ?? <ChuaBiet />}</Dong>
          <Dong nhan="Dự án chính">{n.mainProjectTen ?? <ChuaBiet />}</Dong>
        </dl>
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Loại nhà đang rao</h3>
          {tong === 0 ? (
            <p className="text-muted-foreground text-sm">Chưa có tin đang rao.</p>
          ) : (
            <ul className="flex flex-col gap-1 text-sm">
              {loaiNha.map((l) => (
                <li key={l.loai ?? "chua-biet"} className="flex items-baseline justify-between gap-4" data-ho-so-loai-nha={l.loai ?? "chua-biet"}>
                  <span className={l.loai ? undefined : "text-muted-foreground"}>{l.loai ? (NHAN_LOAI[l.loai] ?? l.loai) : CHUA_BIET}</span>
                  <span className="tabular-nums">
                    {fmtInt(l.soTin)} <span className="text-muted-foreground">· {fmtPct(l.soTin / tong, 0)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {goiY && (
          <p className="text-sm" data-ho-so-goi-y="">
            <span className="text-muted-foreground">Gợi ý mở lời: </span>
            {goiY}
          </p>
        )}
      </div>
    </VungKhung>
  )
}
