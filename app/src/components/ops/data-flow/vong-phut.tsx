"use client"

// BT37 khối «Vòng phút của tin S03» trên trang Dòng chảy dữ liệu (bản mẫu Mạnh duyệt 02/01/2027): hai ô một nửa và 90%, dải tin lên muộn, bốn số, chú giải.
import { useState, type ReactNode } from "react"
import { CircleAlertIcon, RotateCwIcon, TimerIcon, TriangleAlertIcon } from "lucide-react"

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import { DICH, SO_NGAY, chuO, ketLuan, ngayNgan, phanTram, soVi, tinMuon, type Muc, type NgayVongPhut, type VongPhut, type VongPhutKetQua } from "@/lib/vong-phut-theo-ngay"

import { DauNhoDuong, DauNhoNet } from "./vong-phut-dau"
import { HinhVongPhut, PHUT_DAY } from "./vong-phut-hinh"

const TIEU_DE = "Vòng phút của tin S03"
const MO_TA = "Từ lúc bài đăng trong nhóm tới lúc tin hiện trên cổng. Đường chỉ tính tin lên kịp, tức là lên trước khi hết ngày hôm sau; tin lên muộn đếm ở dải dưới."
const KHOANG = [14, 30, SO_NGAY]
const O: { muc: Muc; ten: string }[] = [{ muc: "p50", ten: "Một nửa số tin lên kịp, trong" }, { muc: "p90", ten: "90% số tin lên kịp, trong" }]
const CAU_API = "Đủ ảnh tính trên API; cổng Invest chưa có ô ảnh."

/** Khung chung của mọi trạng thái; tên khối nói rõ số đang vẽ dừng ở đâu. */
function Khung({ coAnh = false, nut, children, ...data }: { coAnh?: boolean; nut?: ReactNode; children: ReactNode } & Record<`data-${string}`, string>) {
  return (
    <Frame id="vong-phut" spacing="default" className="w-full min-w-0 scroll-mt-4" data-vong-phut="" {...data}>
      <FrameHeader className="flex-row flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-px">
          <FrameTitle role="heading" aria-level={2}>{coAnh ? TIEU_DE : `${TIEU_DE}, tới lúc hiện chữ`}</FrameTitle>
          <FrameDescription>{MO_TA}</FrameDescription>
        </div>
        {nut}
      </FrameHeader>
      {children}
    </Frame>
  )
}

/** Số lớn của ngày gần nhất, một đường. */
function SoLon({ duong, d, muc }: { duong: "anh" | "chu"; d: NgayVongPhut; muc: Muc }) {
  const v = d[duong]?.[muc] ?? null, tam = d.chot ? "" : ", tạm tính"
  return (
    <div className="flex flex-col gap-0.5" data-so-lon={duong}>
      <span className="text-muted-foreground flex items-center gap-1.5 text-xs"><DauNhoDuong duong={duong} />{duong === "anh" ? "đủ ảnh" : "chữ hiện"}</span>
      <span className="text-2xl leading-none font-semibold tabular-nums">{v === null ? "—" : chuO(d, duong, muc)}</span>
      <span className="text-muted-foreground text-xs">{v === null ? chuO(d, duong, muc) : `${v > DICH[muc] ? "quá" : "trong"} ${DICH[muc]} phút${tam}`}</span>
    </div>
  )
}

/** Dải tin lên muộn: số và tỉ lệ của từng ngày hiện sẵn, không phải rê chuột. */
function DaiMuon({ ngay }: { ngay: NgayVongPhut[] }) {
  return (
    <FramePanel className="flex flex-col gap-3" data-dai-muon="">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium">Tin lên muộn mỗi ngày</span>
        <span className="text-muted-foreground text-xs">Số tin chưa lên khi hết ngày hôm sau, và phần trăm trên mọi tin của ngày. Ô đậm: từ 10%. Ngày gần còn có thể tăng.</span>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-1">
        {ngay.map((d) => {
          const m = d.chu ? tinMuon(d.chu) : null
          const [so, phu] = !d.chu ? ["—", d.dong === "hong" ? "hỏng" : "chưa đo"] : d.dai === "dut" ? ["đứt", " "] : !d.chot ? ["…", "chờ"] : m!.tong ? [soVi(m!.so), phanTram(m!.so, m!.tong)] : ["0", "0 tin"]
          const dam = d.chot && m?.nhieu
          return (
            <li key={d.day} data-ngay={d.day} data-nhieu={dam ? "" : undefined} className={cn("flex flex-col items-center rounded-md py-1 text-xs whitespace-nowrap tabular-nums", dam && "bg-muted font-semibold")}>
              <span className="text-muted-foreground font-normal">{ngayNgan(d.day)}</span>
              <span className="font-medium">{so}</span>
              <span className={dam ? undefined : "text-muted-foreground"}>{phu}</span>
            </li>
          )
        })}
      </ul>
    </FramePanel>
  )
}

function BonSo({ ngay }: { ngay: NgayVongPhut[] }) {
  const cuoi = ngay.at(-1)!, bay = ngay.slice(-7), chot = bay.filter((d) => d.chu && d.chot)
  const cong = (ds: NgayVongPhut[], f: (d: NgayVongPhut) => number) => ds.reduce((t, d) => t + f(d), 0)
  const coAnh = bay.filter((d) => d.khongAnh !== null)
  const so: [string, string][] = [
    [cuoi.chu ? soVi(cuoi.chu.n) : "—", `tin lên kịp, ngày ${ngayNgan(cuoi.day)}`],
    [chot.length ? soVi(cong(chot, (d) => tinMuon(d.chu!).so)) : "—", `tin lên muộn, ${chot.length} ngày đã chốt gần nhất`],
    [soVi(cong(bay, (d) => d.chuaHien)), "tin cổng chưa hiện được vì thiếu trường, bảy ngày; không tính vào phút"],
    [coAnh.length ? soVi(cong(coAnh, (d) => d.khongAnh!)) : "—", coAnh.length ? "tin không có ảnh dùng được, bảy ngày; không tính vào phút" : "tin không có ảnh dùng được: chưa đo"],
  ]
  return (
    <FramePanel>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4" data-bon-so="">
        {so.map(([v, t]) => (
          <div key={t} className="flex flex-col-reverse justify-end gap-0.5">
            <dt className="text-muted-foreground text-xs">{t}</dt>
            <dd className="text-lg leading-none font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
    </FramePanel>
  )
}

function ChuGiai({ coAnh }: { coAnh: boolean }) {
  const muc = "flex items-center gap-1.5"
  return (
    <FramePanel className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs" data-chu-giai="">
      <span className={muc}><DauNhoDuong duong="anh" />đủ ảnh{coAnh ? "" : ": chưa đo"}</span>
      <span className={muc}><DauNhoDuong duong="chu" />chữ hiện</span>
      <span className={muc}><DauNhoNet loai="dich" />đích, tính tới lúc đủ ảnh</span>
      <span className={muc}><DauNhoNet loai="tam" />ngày gần nhất, tạm tính</span>
      <span className={muc}><DauNhoNet loai="chua-dat" />dưới vạch đích mà chưa đạt, tính trên mọi tin</span>
      {coAnh ? <span className={muc}><DauNhoNet loai="chua-toi" />chưa tới: ngày ấy chưa đủ tin có ảnh để ra số</span> : null}
      <span>{CAU_API}</span>
    </FramePanel>
  )
}

/** Bảng ẩn cho trình đọc màn hình: số phút, số tin muộn, kết luận và ghi chú của từng ngày. */
function BangSo({ ngay }: { ngay: NgayVongPhut[] }) {
  const phut = (d: NgayVongPhut, duong: "anh" | "chu", muc: Muc) => chuO(d, duong, muc, soVi)
  return (
    <div className="sr-only">
      {/* eslint-disable-next-line onehub-ui/no-raw-table -- bảng chỉ cho trình đọc màn hình, không hiện trên màn nên không cần data-grid */}
      <table>
        <caption>Vòng phút của tin S03 theo ngày đăng, đơn vị phút</caption>
        <thead>
          <tr>{["Ngày", "Một nửa, đủ ảnh", "Một nửa, chữ hiện", "90%, đủ ảnh", "90%, chữ hiện", "Lên kịp", "Lên muộn", "Kết luận một nửa", "Kết luận 90%", "Ghi chú"].map((t) => <th key={t} scope="col">{t}</th>)}</tr>
        </thead>
        <tbody>
          {ngay.map((d) => (
            <tr key={d.day} data-ngay={d.day}>
              <th scope="row">{ngayNgan(d.day)}</th>
              <td>{phut(d, "anh", "p50")}</td>
              <td>{phut(d, "chu", "p50")}</td>
              <td>{phut(d, "anh", "p90")}</td>
              <td>{phut(d, "chu", "p90")}</td>
              <td>{d.chu ? soVi(d.chu.n) : "không có số"}</td>
              <td>{d.chu && d.chot ? soVi(tinMuon(d.chu).so) : "không có số"}</td>
              <td>{ketLuan(d, "p50")}</td>
              <td>{ketLuan(d, "p90")}</td>
              <td>{d.ghiChu.join("; ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CoSo({ data }: { data: VongPhut }) {
  const [soNgay, setSoNgay] = useState(30)
  const ngay = data.ngay.slice(-soNgay), cuoi = ngay.at(-1)!
  return (
    <Khung
      coAnh={data.coAnh}
      nut={
        <ToggleGroup multiple={false} value={[String(soNgay)]} onValueChange={(v: string[]) => { if (v[0]) setSoNgay(Number(v[0])) }} variant="outline" size="sm" spacing={0} aria-label="Khoảng ngày của vòng phút">
          {KHOANG.map((k) => <ToggleGroupItem key={k} value={String(k)} className="text-muted-foreground data-pressed:text-foreground">{k} ngày</ToggleGroupItem>)}
        </ToggleGroup>
      }
    >
      {data.chuaDoTu ? (
        <FramePanel>
          <Alert variant="warning" data-vong-phut-dung-do="">
            <TriangleAlertIcon aria-hidden="true" />
            <AlertTitle>Chưa đo từ ngày {ngayNgan(data.chuaDoTu)}</AlertTitle>
            <AlertDescription>Hình dưới dừng ở ngày đăng {ngayNgan(data.ngayCuoi!)}. Kiểm bước đo ở trang Thu thập, khối «Lượt chạy 7 ngày» trên máy thu.</AlertDescription>
          </Alert>
        </FramePanel>
      ) : null}
      <div className="grid grid-cols-1 gap-1 lg:grid-cols-2">
        {O.map(({ muc, ten }) => (
          <FramePanel key={muc} className="@container flex min-w-0 flex-col gap-3 overflow-visible" data-o={muc}>
            <span className="text-sm font-medium">{ten}</span>
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              <SoLon duong="anh" d={cuoi} muc={muc} />
              <SoLon duong="chu" d={cuoi} muc={muc} />
            </div>
            <span className="text-muted-foreground text-xs">Ngày đăng {ngayNgan(cuoi.day)}. Trục nén: vạch càng cao cách nhau càng nhiều phút; số dưới {PHUT_DAY} phút vẽ sát mép dưới.</span>
            <HinhVongPhut ngay={ngay} muc={muc} ten={`${ten}, theo ngày đăng. Dùng phím mũi tên để xem từng ngày.`} />
          </FramePanel>
        ))}
      </div>
      <DaiMuon ngay={ngay} />
      <BonSo ngay={ngay} />
      <ChuGiai coAnh={data.coAnh} />
      <BangSo ngay={ngay} />
    </Khung>
  )
}

export function VongPhutKhoi({ ketQua }: { ketQua: VongPhutKetQua }) {
  if (!ketQua.ok)
    return (
      <Khung data-trang-thai="loi">
        <FramePanel>
          <Alert variant="destructive">
            <CircleAlertIcon aria-hidden="true" />
            <AlertTitle>Không đọc được số vòng phút</AlertTitle>
            <AlertDescription>Các khối khác của trang vẫn dùng được.</AlertDescription>
            <AlertAction>
              {/* Tải lại cả trang như khối «Số thu theo ngày»: lỗi đọc nằm ở máy chủ. */}
              <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
                <RotateCwIcon data-icon="inline-start" aria-hidden="true" />
                Thử lại
              </Button>
            </AlertAction>
          </Alert>
        </FramePanel>
      </Khung>
    )
  if (!ketQua.data.ngayCuoi)
    return (
      <Khung data-trang-thai="trong">
        <FramePanel>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon"><TimerIcon aria-hidden="true" /></EmptyMedia>
              <EmptyTitle>Chưa có ngày nào được đo</EmptyTitle>
              <EmptyDescription>Bước đo chạy mỗi ngày từ 05:00 ở máy thu, sau khi lệnh dựng lại được chạy lần đầu.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </FramePanel>
      </Khung>
    )
  return <CoSo data={ketQua.data} />
}

export function VongPhutSkeleton() {
  return (
    <Frame className="w-full min-w-0" data-vong-phut-dang-tai="">
      <div className="grid grid-cols-1 gap-1 lg:grid-cols-2">
        {[0, 1].map((i) => (
          <FramePanel key={i} className="flex flex-col gap-3">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-66 w-full" />
          </FramePanel>
        ))}
      </div>
    </Frame>
  )
}
