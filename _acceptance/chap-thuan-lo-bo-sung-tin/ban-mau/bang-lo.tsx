"use client"
// Bản mẫu bấm được NB5 (Cổng Phạm vi). Số và câu trích đều GIẢ. Khi thi công, các phần này thành components/ops/review/lo/*.
import { useMemo, useState } from "react"
import { createRoot } from "react-dom/client"
import { ArrowLeftIcon, CheckIcon, InfoIcon, LockIcon, RotateCcwIcon, TriangleAlertIcon, Undo2Icon } from "lucide-react"
import { useTable, type ColumnDef } from "@tanstack/react-table"

import { DataGrid, DataGridContainer, dataGridFeatures, type DataGridFeatures } from "@/components/reui/data-grid/data-grid"
import { DataGridScrollArea } from "@/components/reui/data-grid/data-grid-scroll-area"
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table"
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Badge } from "@/components/reui/badge"
import { Frame, FrameDescription, FrameFooter, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { ReviewHopHangMuc } from "@/components/ops/review/review-hop-hang-muc"
import { PageHeader } from "@/components/page/page-header"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

type Dong = { id: number; deXuat: string; truoc: string; trich: string; sau: string; viSao: string; cai: boolean; saiThat: boolean }
const CAU: [number, string, string, string, string][] = [
  [1, "Studio 32m², ", "1 vệ sinh khép kín", ", full đồ, vào ở ngay", "Chữ khép kín, tính là WC trong căn."],
  [1, "Bán gấp căn 1PN+1, ", "1WC", ", ban công hướng Đông Nam", "Ghi thẳng số WC."],
  [2, "Căn góc 2 ngủ ", "2 vệ sinh", ", 68m², sổ lâu dài", "Ghi thẳng số vệ sinh."],
  [2, "3PN ", "2wc", " diện tích 82m² thông thuỷ, tầng trung", "Ghi thẳng số WC."],
  [2, "Chính chủ bán 2N", "2VS", " nội thất cơ bản, giá thương lượng", "Bài viết tắt «2VS», VS là vệ sinh."],
  [3, "Căn 3 ngủ lớn 105m², ", "3 phòng tắm", ", hai mặt thoáng", "Phòng tắm tính là WC."],
]
const MAU: Dong[] = Array.from({ length: 82 }, (_, i) => {
  const c = CAU[i < 20 ? i % 2 : i < 70 ? 2 + (i % 3) : 5]
  const cai = [6, 17, 25, 38, 51, 63, 77].includes(i)
  if (i === 44) return { id: 90210 + i * 7, deXuat: "2 WC", truoc: "Căn 2 ngủ ", trich: "2 ban công", sau: ", 1 vệ sinh, view hồ", viSao: "Lấy số đứng sau số phòng ngủ.", cai: false, saiThat: true }
  return { id: 90210 + i * 7, deXuat: `${cai ? c[0] + 1 : c[0]} WC`, truoc: c[1], trich: c[2], sau: c[3], viSao: c[4], cai, saiThat: false }
}).sort((a, b) => a.deXuat.localeCompare(b.deXuat))
const TRANG = 28
const SO_TRANG = Math.ceil(MAU.length / TRANG)
const HOP = [
  { ma: "fill", nhan: "Bổ sung tin", cho: 648, cuNhatNgay: 57, trungViGiay: 37 },
  { ma: "intent_check", nhan: "Đối chiếu ý định", cho: 124, cuNhatNgay: 57, trungViGiay: null },
  { ma: "price_check", nhan: "Đối chiếu giá", cho: 103, cuNhatNgay: 57, trungViGiay: null },
  { ma: "unit_match", nhan: "Ghép căn", cho: 41, cuNhatNgay: 12, trungViGiay: 48 },
] as unknown as Parameters<typeof ReviewHopHangMuc>[0]["hop"]

function Luoi<T extends object>({ cot, dong, khoa, trong }: { cot: ColumnDef<DataGridFeatures, T>[]; dong: T[]; khoa: (d: T) => string; trong: string }) {
  const table = useTable({ features: dataGridFeatures, columns: cot, data: dong, getRowId: khoa, state: { pagination: { pageIndex: 0, pageSize: Math.max(dong.length, 1) } } })
  return (
    <DataGrid table={table} recordCount={dong.length} tableLayout={{ dense: true, width: "auto" }} emptyMessage={trong}>
      <DataGridContainer><DataGridScrollArea><DataGridTable /></DataGridScrollArea></DataGridContainer>
    </DataGrid>
  )
}

type Lo = { ma: string; ten: string; so: number; mau: string; mo: boolean }
const DS_LO: Lo[] = [
  { ma: "wc", ten: "Số WC", so: 186, mau: "75 dòng", mo: true },
  { ma: "pn", ten: "Số phòng ngủ", so: 8, mau: "cả 8 dòng", mo: true },
]
const NGOAI: { ly: string; so: number; di: string }[] = [
  { ly: "Hai lần đọc lệch nhau, bỏ trống hoặc khác đề xuất", so: 47, di: "Duyệt từng thẻ" },
  { ly: "Lệch giá trị tin đang có", so: 230, di: "Quyết theo nhóm (hàng sau)" },
  { ly: "Toà nhà", so: 167, di: "Chờ gắn toà vào danh bạ" },
  { ly: "Chưa đọc đủ hai lần", so: 10, di: "Chờ lượt đọc kế" },
]

function DanhSachLo({ moLo, daDuyet, daRut, onRut }: { moLo: () => void; daDuyet: number | null; daRut: boolean; onRut: () => void }) {
  const cotLo: ColumnDef<DataGridFeatures, Lo>[] = [
    { id: "ten", header: "Lô", size: 150, meta: { autoSize: true }, cell: ({ row: { original: l } }) => (
      <div className="flex flex-col gap-0.5 whitespace-normal"><span className="font-medium">{l.ten}</span><span className="text-muted-foreground text-xs tabular-nums">Soát {l.mau}, sai từ 3 dòng thì trả lô</span></div>) },
    { id: "so", header: "Đề xuất", size: 76, cell: ({ row }) => <span className="tabular-nums">{row.original.so}</span> },
    { id: "nut", header: "", size: 100, cell: ({ row }) => <Button size="sm" variant={row.original.ma === "wc" ? "default" : "outline"} onClick={moLo}>Soát lô</Button> },
  ]
  const cotNgoai: ColumnDef<DataGridFeatures, (typeof NGOAI)[number]>[] = [
    { id: "ly", header: "Không vào lô vì", size: 150, meta: { autoSize: true }, cell: ({ row }) => <span className="whitespace-normal">{row.original.ly}</span> },
    { id: "so", header: "Đề xuất", size: 76, cell: ({ row }) => <span className="tabular-nums">{row.original.so}</span> },
    { id: "di", header: "Đi đâu", size: 110, cell: ({ row }) => <span className="text-muted-foreground whitespace-normal">{row.original.di}</span> },
  ]
  const conLo = daDuyet !== null && !daRut ? DS_LO.filter((l) => l.ma !== "wc") : DS_LO
  return (
    <div className="flex flex-col gap-6">
      <p className="text-muted-foreground text-sm">Mỗi lô gồm các đề xuất mà hai lần đọc độc lập cùng ra một giá trị, trên tin đang trống ô ấy.</p>
      <Luoi cot={cotLo} dong={conLo} khoa={(l) => l.ma} trong="Không còn lô nào chờ soát" />
      {daDuyet !== null && (
        <section className="flex flex-col gap-2" aria-label="Lô đã quyết">
          <h3 className="text-sm font-medium">Lô đã quyết</h3>
          <Alert variant={daRut ? "default" : "success"}>
            {daRut ? <Undo2Icon aria-hidden /> : <CheckIcon aria-hidden />}
            <AlertTitle>{daRut ? "Đã rút lô WC-3012-1" : `Lô WC-3012-1: ghi ${daDuyet} giá trị số WC`}</AlertTitle>
            <AlertDescription className="flex flex-col items-start gap-2">
              <span>{daRut
                ? "Số WC trên tin trở lại như trước, các thẻ về hàng chờ. Nhật ký giữ cả lần duyệt lẫn lần rút."
                : "Mạnh · 30/12 14:32 · soát 75 dòng, 1 dòng sai · bắt 7/7 thẻ cài lỗi."}</span>
              {!daRut && <Button size="sm" variant="outline" onClick={onRut}><RotateCcwIcon data-icon="inline-start" aria-hidden />Rút cả lô</Button>}
            </AlertDescription>
          </Alert>
        </section>
      )}
      <section className="flex flex-col gap-2" aria-label="Ngoài lô">
        <h3 className="text-sm font-medium">Ngoài lô</h3>
        <Luoi cot={cotNgoai} dong={NGOAI} khoa={(l) => l.ly} trong="Không có đề xuất ngoài lô" />
      </section>
    </div>
  )
}

function SoatLo({ onVe, onDuyet, onTra }: { onVe: () => void; onDuyet: (n: number) => void; onTra: () => void }) {
  const [sai, setSai] = useState<ReadonlySet<number>>(new Set())
  const [xong, setXong] = useState<ReadonlySet<number>>(new Set())
  const [trang, setTrang] = useState(0)
  const [chot, setChot] = useState(false)
  const [hoi, setHoi] = useState(false)
  const [mo, setMo] = useState<Dong | null>(null)
  const lat = useMemo(() => MAU.slice(trang * TRANG, (trang + 1) * TRANG), [trang])
  const daSoat = [...xong].reduce((n, t) => n + MAU.slice(t * TRANG, (t + 1) * TRANG).length, 0)
  const saiThat = MAU.filter((d) => sai.has(d.id) && !d.cai).length
  const batCai = MAU.filter((d) => sai.has(d.id) && d.cai).length
  const biTra = saiThat >= 3
  const canBat = saiThat === 2 ? 6 : 5
  const thieuCai = !biTra && batCai < canBat
  const danh = (id: number) => setSai((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const cot = useMemo<ColumnDef<DataGridFeatures, Dong>[]>(() => [
    { id: "dx", header: "Đề xuất", size: 76, cell: ({ row }) => <Badge variant="primary-outline" className="tabular-nums">{row.original.deXuat}</Badge> },
    { id: "trich", header: "Bài viết", size: 180, meta: { autoSize: true }, cell: ({ row: { original: d } }) => (
      <div className="flex min-w-0 flex-col items-start gap-0.5 whitespace-normal">
        <span>{d.truoc}<mark className="bg-warning/20 text-foreground font-medium">{d.trich}</mark>{d.sau}</span>
        <span className="text-muted-foreground text-xs">{d.viSao} <Button variant="link" size="xs" onClick={() => setMo(d)}>Mở bài gốc</Button></span>
      </div>) },
    { id: "sai", header: "", size: 84, cell: ({ row: { original: d } }) => {
      const co = sai.has(d.id)
      if (chot) return d.cai ? <Badge variant={co ? "success-light" : "warning-light"}>{co ? "Bắt được" : "Sót"}</Badge> : co ? <Badge variant="destructive-light">Sai</Badge> : null
      return <Button size="xs" variant={co ? "destructive" : "outline"} aria-pressed={co} onClick={() => danh(d.id)}>{co ? "Bỏ đánh" : "Sai"}</Button>
    } },
  ], [sai, chot])
  const xongTrang = () => {
    setXong((s) => new Set(s).add(trang))
    if (trang < SO_TRANG - 1) { setTrang(trang + 1); window.scrollTo({ top: 0 }) }
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={onVe}><ArrowLeftIcon data-icon="inline-start" aria-hidden />Các lô</Button>
          <span className="text-sm font-medium">Số WC · 186 đề xuất</span>
        </div>
        <span className="text-muted-foreground text-xs tabular-nums">{chot ? (thieuCai ? "" : "Dòng đánh sai và thẻ cài lỗi") : `Trang ${trang + 1}/${SO_TRANG}`}</span>
      </div>
      {!chot ? (
        <Alert variant="info"><InfoIcon aria-hidden /><AlertTitle>Bấm Sai ở dòng không khớp bài</AlertTitle>
          <AlertDescription>Mọi tin ở đây đang trống số WC. 82 dòng gồm 75 dòng máy rút ngẫu nhiên và vài thẻ cài lỗi, không báo dòng nào.</AlertDescription></Alert>
      ) : biTra ? (
        <Alert variant="destructive"><TriangleAlertIcon aria-hidden /><AlertTitle>Lô bị trả: {saiThat} dòng sai trong 75, ngưỡng là 3.</AlertTitle>
          <AlertDescription>Không giá trị nào được ghi. Các thẻ ở lại hàng chờ và không vào lô mới tới khi máy đọc lại bằng cách đọc khác.</AlertDescription></Alert>
      ) : thieuCai ? (
        <Alert variant="warning"><TriangleAlertIcon aria-hidden /><AlertTitle>Chưa đủ để chấp thuận: bắt được {batCai}/7 thẻ cài lỗi, cần ít nhất {canBat}.</AlertTitle>
          <AlertDescription>Soát lại một vòng với 75 dòng khác và thẻ cài khác. Dòng đã đánh sai vẫn bị loại khỏi lô.</AlertDescription></Alert>
      ) : (
        <Alert variant="success"><CheckIcon aria-hidden /><AlertTitle>Đạt ngưỡng: {saiThat} dòng sai trong 75. Bắt được {batCai}/7 thẻ cài lỗi.</AlertTitle>
          <AlertDescription>{saiThat > 0 ? "Dòng sai bị loại khỏi lô, ở lại hàng chờ để duyệt riêng." : "Không dòng nào bị loại."}</AlertDescription></Alert>
      )}
      {!(chot && thieuCai) && <Luoi cot={cot} dong={chot ? MAU.filter((d) => sai.has(d.id) || d.cai) : lat} khoa={(d) => String(d.id)} trong="Không dòng nào bị đánh sai" />}
      <div className="bg-background sticky bottom-0 flex flex-wrap items-center justify-between gap-2 border-t py-3">
        <span className="text-sm tabular-nums" aria-live="polite">Đã soát {daSoat}/{MAU.length} · đánh sai {sai.size}</span>
        <div className="flex flex-wrap items-center gap-2">
          {!chot && <Button size="sm" variant="outline" disabled={trang === 0} onClick={() => setTrang(trang - 1)}>Trang trước</Button>}
          {!chot && xong.size < SO_TRANG && <Button size="sm" onClick={xongTrang}>Soát xong trang này</Button>}
          {!chot && xong.size === SO_TRANG && <Button size="sm" onClick={() => setChot(true)}><LockIcon data-icon="inline-start" aria-hidden />Chốt soát</Button>}
          {chot && biTra && <Button size="sm" onClick={onTra}>Về các lô</Button>}
          {chot && thieuCai && <Button size="sm" onClick={() => { setChot(false); setSai(new Set()); setXong(new Set()); setTrang(0) }}>Soát lại</Button>}
          {chot && !biTra && !thieuCai && <Button size="sm" onClick={() => setHoi(true)}>Chấp thuận {186 - saiThat} đề xuất</Button>}
        </div>
      </div>
      <AlertDialog open={hoi} onOpenChange={setHoi}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ghi số WC cho {186 - saiThat} tin?</AlertDialogTitle>
            <AlertDialogDescription>{75 - saiThat} dòng đã soát ghi là người xác nhận. {186 - 75} dòng ngoài mẫu ghi là máy đọc, duyệt theo lô. Rút được cả lô bất cứ lúc nào.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Để sau</AlertDialogCancel><AlertDialogAction onClick={() => onDuyet(186 - saiThat)}>Chấp thuận</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Sheet open={mo !== null} onOpenChange={(o) => !o && setMo(null)}>
        <SheetContent>
          <SheetHeader><SheetTitle>Bài gốc</SheetTitle><SheetDescription>Chữ bài và ảnh. Không hiện giá trị của thẻ, để dòng cài không tự lộ.</SheetDescription></SheetHeader>
          <p className="px-4 text-sm">{mo?.truoc}{mo?.trich}{mo?.sau}. Liên hệ xem nhà trong giờ hành chính.</p>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function Man() {
  const [man, setMan] = useState<"ds" | "soat">("ds")
  const [daDuyet, setDaDuyet] = useState<number | null>(null)
  const [daRut, setDaRut] = useState(false)
  const [toi, setToi] = useState(false)
  return (
    <div><div className="bg-background text-foreground min-h-screen"><div className="mx-auto flex max-w-7xl flex-col gap-4 p-4 sm:p-6">
      <Alert variant="warning"><TriangleAlertIcon aria-hidden /><AlertTitle className="flex flex-wrap items-center gap-2">Bản mẫu: mọi số và câu trích đều giả
        <Button size="xs" variant="outline" onClick={() => { document.documentElement.classList.toggle("dark", !toi); setToi(!toi) }}>{toi ? "Nền sáng" : "Nền tối"}</Button></AlertTitle></Alert>
      <PageHeader crumbs={[{ label: "Vận hành", href: "#" }, { label: "Hàng duyệt" }]} title="Hàng duyệt" stats={["Chờ duyệt 916", "Quá 3 ngày 871", "Đã quyết hôm nay 0"]} description="Máy đề xuất, người duyệt quyết — mọi quyết định được ghi nhật ký." />
      <Frame spacing="default" className="@container w-full min-w-0">
        <FrameHeader><FrameTitle role="heading" aria-level={2}>Bổ sung tin</FrameTitle><FrameDescription>648 đề xuất, 194 nằm trong lô</FrameDescription></FrameHeader>
        <FramePanel className="p-0">
          <div className="grid min-w-0 grid-cols-1 @4xl:grid-cols-[16rem_minmax(0,1fr)]">
            <ReviewHopHangMuc hop={HOP} chon={"fill" as never} tongCho={916} onChon={() => {}} />
            <div className="min-w-0 p-3">
              {man === "soat" ? (
                <SoatLo onVe={() => setMan("ds")} onTra={() => setMan("ds")} onDuyet={(n) => { setDaDuyet(n); setDaRut(false); setMan("ds") }} />
              ) : (
                <Tabs defaultValue="lo">
                  <TabsList><TabsTrigger value="lo">Theo lô</TabsTrigger><TabsTrigger value="the">Từng thẻ</TabsTrigger></TabsList>
                  <TabsContent value="lo" className="pt-3"><DanhSachLo moLo={() => setMan("soat")} daDuyet={daDuyet} daRut={daRut} onRut={() => setDaRut(true)} /></TabsContent>
                  <TabsContent value="the" className="pt-3"><p className="text-muted-foreground text-sm">Bảng từng thẻ đang có, không đổi.</p></TabsContent>
                </Tabs>
              )}
            </div>
          </div>
        </FramePanel>
        <FrameFooter><span className="text-muted-foreground text-xs">Lượt đọc hai lần gần nhất: 29/12 22:10</span></FrameFooter>
      </Frame>
    </div></div></div>
  )
}
createRoot(document.getElementById("goc")!).render(<Man />)
