import Link from "next/link"

import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"
import { fmtInt, fmtVnDateTime } from "@/lib/format"
import type { SourceNameEntry } from "@/lib/mask-source-names"
import { docBangChung, layVung } from "@/lib/ops/people-ho-so"
import { hienBiDanh, telHref } from "@/lib/ops/people"

import { AN_VOI_VIEWER } from "./people-text"
import { PersonLuoi, type CotLuoi } from "./person-luoi"
import { VungHong, VungKhung, VungTrong } from "./person-vung"

const COT_BI_DANH: CotLuoi[] = [
  { id: "loai", tieuDe: "Loại", rong: 160 },
  { id: "giaTri", tieuDe: "Giá trị", rong: 220 },
  { id: "nguon", tieuDe: "Nguồn", rong: 80 },
  { id: "thay", tieuDe: "Thấy từ", rong: 140 },
  { id: "gopTu", tieuDe: "Gộp từ", rong: 220 },
]
const COT_LIEN_LAC: CotLuoi[] = [
  { id: "loai", tieuDe: "Loại", rong: 140 },
  { id: "giaTri", tieuDe: "Giá trị", rong: 200 },
  { id: "canCu", tieuDe: "Căn cứ", rong: 160 },
  { id: "lop", tieuDe: "Lớp bằng chứng", rong: 140 },
  { id: "ghi", tieuDe: "Ghi lúc", rong: 140 },
]
const COT_VAI: CotLuoi[] = [
  { id: "cach", tieuDe: "Phương pháp", rong: 200 },
  { id: "lop", tieuDe: "Lớp bằng chứng", rong: 160 },
  { id: "so", tieuDe: "Số tin", rong: 100 },
]

const An = () => <span className="text-muted-foreground text-xs">{AN_VOI_VIEWER}</span>
const Gio = ({ at }: { at: string }) => <span className="text-muted-foreground text-xs tabular-nums">{fmtVnDateTime(at)}</span>

/** Chữ đã che và đường gọi của một bí danh hay số. Tính trước khi dựng ô: bản phát triển của React gửi cả props của thành phần máy chủ. */
function chuGiaTri(kind: string, value: string | null, xem: boolean, entries: SourceNameEntry[]): { hien: string | null; tel: string | null } {
  return { hien: hienBiDanh(kind, value, entries, xem), tel: value == null ? null : telHref(kind, value, xem) }
}

/** Ô giá trị đã áp quyền xem: vai Người xem thấy «Ẩn», số gốc của vai xem được thành nút gọi. */
function GiaTri({ hien, tel }: { hien: string | null; tel: string | null }) {
  if (hien == null) return <An />
  return tel ? (
    <Button variant="link" size="xs" className="justify-start px-0 tabular-nums" nativeButton={false} render={<a href={tel} />}>
      <span translate="no">{hien}</span>
    </Button>
  ) : (
    <span translate="no">{hien}</span>
  )
}

/**
 * Bằng chứng (AC-7): bí danh (cả của khoá đã gộp vào người, ghi khoá gộp từ), phát biểu liên lạc (cả đã rút), vai Người đăng
 * theo phương pháp và lớp bằng chứng. Luật hiển thị như trang «Một người» cũ.
 */
export async function VungBangChung({ partyKey, xem, entries }: { partyKey: string; xem: boolean; entries: SourceNameEntry[] }) {
  const v = await layVung(() => docBangChung(partyKey))
  if (!v.ok) return <VungHong vung="bang-chung" />
  const { biDanh, lienLac, vai, soVaiRut, soSuKien } = v.data
  const mo = [soSuKien == null ? "Sự kiện danh bạ chỉ ở máy thu" : `${fmtInt(soSuKien)} sự kiện danh bạ`, ...(soVaiRut > 0 ? [`${fmtInt(soVaiRut)} vai đã rút không tính`] : [])].join(" · ")
  return (
    <VungKhung vung="bang-chung" mo={mo}>
      <div className="flex flex-col gap-6">
        <section className="flex min-w-0 flex-col gap-2" data-ho-so-bang="bi-danh">
          <h3 className="text-sm font-medium">Bí danh</h3>
          {biDanh.length === 0 ? (
            <VungTrong tieuDe="Chưa có bí danh" />
          ) : (
            <PersonLuoi
              cot={COT_BI_DANH}
              dong={biDanh.map((a, i) => ({
                id: `${a.gopTu ?? "chinh"}-${a.kind}-${i}`,
                o: {
                  loai: (
                    <span className="flex flex-wrap items-center gap-1.5">
                      {a.label}
                      {a.retired && <Badge variant="outline">Đã nghỉ</Badge>}
                    </span>
                  ),
                  giaTri: <GiaTri {...chuGiaTri(a.kind, a.value, xem, entries)} />,
                  nguon: <span translate="no">{a.source}</span>,
                  thay: <Gio at={a.firstSeen} />,
                  gopTu: a.gopTu ? (
                    <Button variant="link" size="xs" className="px-0" nativeButton={false} render={<Link href={`/ops/people/${a.gopTu}`} />}>
                      <span className="font-mono" translate="no" data-ho-so-gop-tu={a.gopTu}>{a.gopTu}</span>
                    </Button>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  ),
                },
              }))}
            />
          )}
        </section>
        <section className="flex min-w-0 flex-col gap-2" data-ho-so-bang="lien-lac">
          <h3 className="text-sm font-medium">Phát biểu liên lạc</h3>
          {lienLac.length === 0 ? (
            <VungTrong tieuDe="Chưa có phát biểu liên lạc" />
          ) : (
            <PersonLuoi
              cot={COT_LIEN_LAC}
              dong={lienLac.map((c, i) => ({
                id: `${c.kind}-${i}`,
                o: {
                  loai: (
                    <span className="flex flex-wrap items-center gap-1.5">
                      {c.kindLabel}
                      {c.rut && <Badge variant="outline">Đã rút</Badge>}
                    </span>
                  ),
                  giaTri: <GiaTri {...chuGiaTri(c.kind, c.value, xem, entries)} />,
                  canCu: c.canCu,
                  lop: c.tierLabel,
                  ghi: <Gio at={c.observedAt} />,
                },
              }))}
            />
          )}
        </section>
        {vai.length > 0 && (
          <section className="flex min-w-0 flex-col gap-2" data-ho-so-bang="vai">
            <h3 className="text-sm font-medium">Vai Người đăng</h3>
            <PersonLuoi
              cot={COT_VAI}
              dong={vai.map((r, i) => ({
                id: `${r.methodLabel}-${r.tierLabel}-${i}`,
                o: { cach: r.methodLabel, lop: r.tierLabel, so: <span className="tabular-nums">{fmtInt(r.so)}</span> },
              }))}
            />
          </section>
        )}
      </div>
    </VungKhung>
  )
}
