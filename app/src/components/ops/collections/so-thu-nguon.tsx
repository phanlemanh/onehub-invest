"use client"

// BT34 một nguồn: dòng đầu (mã, kết luận, nhịp), hai hình, và hai bảng số cho trình đọc màn hình. Số thô nằm ở <data value>.
import type { ReactNode } from "react"

import { Badge, type BadgeProps } from "@/components/reui/badge"
import { FramePanel } from "@/components/reui/frame"
import { CAC_O, TEN_KET_LUAN, TEN_O, ngayNgan, soVi, type KetLuan, type Muc, type NgayThu, type NguonThu } from "@/lib/so-thu-theo-ngay"
import { sourceLabel, type SourceRoles } from "@/lib/source-labels"

import { HinhCot, HinhDuong } from "./so-thu-hinh"

const NHAN: Record<Exclude<KetLuan, "dat">, { ten: string; variant: NonNullable<BadgeProps["variant"]> }> = {
  lech: { ten: "Lệch", variant: "destructive-light" },
  "khong-do-duoc": { ten: "Không đo được", variant: "warning-light" },
  "chua-khai": { ten: "Chưa khai chuẩn", variant: "secondary" },
}
const NHIP = { ngay: "Thu hằng ngày", tuan: "Thu hằng tuần" } as const

/** Ba tình trạng thiếu mức, mỗi tình trạng một câu; mức đã duyệt thì in số. `ten` là «trần» hay «mức», `tu` là chữ đứng trước số. */
function chuMuc(m: Muc, ten: string, tu = ten, dv = ""): string {
  if (m.loai === "duyet") return `${tu} ${soVi(m.so)}${dv}`
  if (m.loai === "cho-duyet") return `${tu} ${soVi(m.so)}${dv} đang chờ duyệt`
  return m.loai === "chua-khai" ? `chưa khai ${ten}` : `không có ${ten}`
}

function Hinh({ ten, so, children }: { ten: string; so: string; children: ReactNode }) {
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <figcaption className="flex flex-col gap-0.5">
        <span className="text-sm font-medium first-letter:uppercase">{ten}</span>
        <span className="text-muted-foreground text-xs tabular-nums">{so}</span>
      </figcaption>
      {children}
    </figure>
  )
}
/** Bảng số của một hình, chỉ cho trình đọc màn hình. Bọc trong khối sr-only vì bảng tự nở rộng hơn 1 px. */
function BangSo({ ten, cot, children, hinh }: { ten: string; cot: string[]; children: ReactNode; hinh: "cot" | "duong" }) {
  return (
    <div className="sr-only">
      {/* eslint-disable-next-line onehub-ui/no-raw-table -- bảng số cho trình đọc màn hình, không hiện trên màn */}
      <table data-bang={hinh}>
        <caption>{ten}</caption>
        <thead><tr>{cot.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}
const So = ({ v, dv = "" }: { v: number | null | undefined; dv?: string }) => (v == null ? <>không có số</> : <data value={v}>{soVi(v)}{dv}</data>)

export function SoThuNguon({ nguon, soNgay, ngayDo, roles }: { nguon: NguonThu; soNgay: number; ngayDo: string; roles: SourceRoles }) {
  const ngay: NgayThu[] = nguon.ngay.slice(-soNgay)
  const gan = ngay.findLast((d) => d.thu.items !== null)
  const { du } = nguon
  const cuoi = ngay.at(-1)?.du
  return (
    <FramePanel className="@container flex min-w-0 flex-col gap-4 overflow-visible focus-within:z-10 hover:z-10" data-so-thu-nguon={nguon.code}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h4 className="text-sm font-semibold tracking-tight">{sourceLabel(nguon.code, roles)}</h4>
        <span className="flex flex-wrap items-center gap-1.5" data-so-thu-nhan="">
          {nguon.nhan === null ? <Badge variant="warning-light">Không đọc được dòng đo</Badge>
            : nguon.nhan.length === 0 ? <Badge variant="success-light">Đạt cả bốn chuẩn</Badge>
            : nguon.nhan.map((n) => <Badge key={n.verdict} variant={NHAN[n.verdict].variant}>{NHAN[n.verdict].ten}: {n.ten.join(", ")}</Badge>)}
        </span>
        <span className="text-muted-foreground text-xs tabular-nums">Đo ngày {ngayNgan(ngayDo)}{nguon.nhip ? ` · ${NHIP[nguon.nhip]}` : ""}</span>
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-6 @3xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Hinh ten={`số ${nguon.donVi} thu mỗi ngày`} so={`${gan ? `${ngayNgan(gan.day)}: ${gan.thu.chu}` : "chưa có số nào trong khoảng này"} · ${chuMuc(nguon.tran, "trần")}`}>
          <HinhCot nguon={nguon} ngay={ngay} />
          <BangSo hinh="cot" ten={`${nguon.code}, số thu mỗi ngày và bốn chuẩn`} cot={["Ngày", "Số thu", "Chi tiết", ...CAC_O.map((o) => TEN_O[o])]}>
            {ngay.map((d) => (
              <tr key={d.day} data-ngay={d.day} data-trang-thai={d.thu.trangThai}>
                <th scope="row">{ngayNgan(d.day)}</th>
                <td>{d.thu.items === null ? "" : <So v={d.thu.items} />}</td>
                <td>{d.thu.chu}</td>
                {CAC_O.map((o) => <td key={o} data-o={o}>{d.chuan ? TEN_KET_LUAN[d.chuan[o].verdict] : "chưa đo"}</td>)}
              </tr>
            ))}
          </BangSo>
        </Hinh>
        {du ? (
          <Hinh ten={du.ten} so={[cuoi?.value == null ? "không có số" : `${ngayNgan(ngayDo)}: ${soVi(cuoi.value)}${du.donVi}`, chuMuc(du.muc, "mức", "mức từ", du.donVi), ...nguon.phu].join(" · ")}>
            <HinhDuong nguon={nguon} ngay={ngay} />
            <BangSo hinh="duong" ten={`${nguon.code}, ${du.ten}`} cot={["Ngày", "Số đo", "Mức", "Kết luận"]}>
              {ngay.filter((d) => d.du).map((d) => (
                <tr key={d.day} data-ngay={d.day}>
                  <th scope="row">{ngayNgan(d.day)}</th>
                  <td><So v={d.du!.value} dv={du.donVi} /></td>
                  <td>{d.du!.limit === null ? "chưa có mức" : <So v={d.du!.limit} dv={du.donVi} />}</td>
                  <td>{TEN_KET_LUAN[d.du!.verdict]}</td>
                </tr>
              ))}
            </BangSo>
          </Hinh>
        ) : <Hinh ten="Chuẩn «đủ»" so={nguon.nhan === null ? "không đọc được dòng đo" : "chưa khai mức, chưa có số đo"}>{null}</Hinh>}
      </div>
    </FramePanel>
  )
}
