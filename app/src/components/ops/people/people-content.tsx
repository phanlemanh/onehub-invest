import { Suspense } from "react"

import { FramePanel } from "@/components/reui/frame"
import type { User } from "@/lib/auth"
import { localOnlyTable } from "@/lib/ops-queries"
import { xemNoiDungTin } from "@/lib/ops-access"
import { danhBaTongQuan, danhSachNguoi, type LocNguoi } from "@/lib/ops/people"
import { hoSoDau, layVung } from "@/lib/ops/people-ho-so"
import { soCheBiDanh } from "@/lib/ops/people-nguon"
import { chuanHoaLoc, coNg1, danhSachMoiGioi, hangSo, mucLocDuAn, mucLocKhu, type LocChuan } from "@/lib/ops/people-loc"
import { boLocDuAn, hrefLoc, LOC_TRONG, locTheoKhu, type LocMoiGioi } from "@/lib/ops/people-loc-url"
import type { SourceNameEntry } from "@/lib/mask-source-names"

import { LocDuAn, LocDuAnCho } from "./people-filters"
import { hangMoiGioi, hangNguoi } from "./people-rows"
import type { HangMoiGioi } from "./people-text"
import { PersonBody } from "./person-body"
import { PeopleSheet } from "./people-sheet"
import { DanhSachSkeleton, HangSoSkeleton } from "./people-skeleton"
import { PeopleStats } from "./people-stats"
import { DanhSachMoiGioi, PeopleView } from "./people-view"
import { VungLoi } from "./person-vung-loi"

/**
 * Nội dung /ops/people. Chạy ở máy thu và trên cloud (NG5 `danh-ba-nguoi-len-cloud`: sáu bảng Người lên cloud, câu đọc chọn
 * nguồn tin theo DB). DB không có bảng parties (cloud chưa áp DDL hay chưa đồng bộ lượt đầu): KHÔNG truy vấn danh bạ. Bí danh che theo vai và bộ che tên nguồn ngay ở máy chủ. Lỗi truy vấn ném lên RegionError.
 * Vai không xem được bí danh: bỏ chữ tìm ?q= trước khi truy vấn — lọc trên giá trị thô là đường dò bí danh đã che
 * (che-tim-bi-danh-viewer, Hỏi-1); lọc nguồn và phân trang giữ nguyên.
 *
 * Có bảng NG1 → danh sách môi giới (`danh-sach-moi-gioi`, NG3): hàng số và danh sách là hai vùng tự đọc, tự bắt lỗi. Chưa có
 * bảng NG1 → danh sách như trước vòng NG3, kèm Alert «Chưa có số tổng hợp».
 */
export async function PeopleContent({ user, loc }: { user: User; loc: LocNguoi | LocMoiGioi }) {
  if (await localOnlyTable("parties")) return <PeopleView mode="cloud" />
  const xem = xemNoiDungTin(user)
  if (await coNg1()) return <MoiGioiContent xem={xem} loc={{ ...LOC_TRONG, ...loc }} />
  const boTim = !xem && loc.q.trim() !== ""
  // Dòng dưới giữ nguyên văn của trước vòng NG3: các test danh bạ cũ dựng bản đột biến bằng cách tìm đúng chuỗi này.
  const locDung = xem ? { ...loc, uuTienSo: true } : { ...loc, q: "" }
  const [tong, ds, entries] = await Promise.all([
    danhBaTongQuan(),
    danhSachNguoi(locDung),
    xem ? soCheBiDanh() : Promise.resolve([]),
  ])
  return (
    <PeopleView
      mode="local"
      chuaCoNg1
      tong={tong}
      loc={{ ...locDung, page: ds.page }}
      coTim={xem}
      boTim={boTim}
      rows={ds.rows.map((r) => hangNguoi(r, entries, xem))}
      total={ds.total}
      page={ds.page}
      pages={ds.pages}
    />
  )
}

/**
 * Đường NG3. Vai Người xem: không lọc liên hệ, không chữ tìm (`chuanHoaLoc` đã bỏ), hàng số đếm trên toàn danh bạ không theo
 * lọc. Mục lọc khu đọc riêng: lỗi thì ô ấy tắt, trang vẫn dựng. Mục lọc dự án là vùng riêng có khung chờ (câu chậm, AC-3 Known
 * limits): khung trang, hàng số và bảng không đợi nó.
 */
async function MoiGioiContent({ xem, loc }: { xem: boolean; loc: LocMoiGioi }) {
  const locC = await chuanHoaLoc(loc, xem)
  const boTim = !xem && loc.q.trim() !== ""
  const [tong, khu, entries] = await Promise.all([
    danhBaTongQuan(),
    layVung(() => mucLocKhu()),
    xem ? soCheBiDanh() : Promise.resolve([]),
  ])
  const locSo: LocChuan = xem ? locC : { ...LOC_TRONG, loaiKhu: null }
  return (
    <PeopleView
      mode="moi-gioi"
      tong={tong}
      loc={locC}
      coTim={xem}
      coLienHe={xem}
      theoKhu={xem && locTheoKhu(locC)}
      mucKhu={khu.ok ? khu.data : null}
      oDuAn={
        <Suspense fallback={<LocDuAnCho />}>
          <VungLocDuAn loc={locC} />
        </Suspense>
      }
      hangSo={
        <Suspense fallback={<HangSoSkeleton />}>
          <VungHangSo loc={locSo} toanBo={!xem} />
        </Suspense>
      }
      danhSach={
        <Suspense fallback={<DanhSachSkeleton />}>
          <VungDanhSach loc={locC} xem={xem} entries={entries} boTim={boTim} boDuAn={boLocDuAn(loc)} />
        </Suspense>
      }
    />
  )
}

/** Ô lọc dự án (AC-8): đọc riêng, lỗi thì «Thử lại» trong ô; các ô khác và bảng không mất. */
export async function VungLocDuAn({ loc }: { loc: LocMoiGioi }) {
  const v = await layVung(() => mucLocDuAn())
  return <LocDuAn loc={loc} mucDuAn={v.ok ? v.data : null} />
}

/** Vùng hàng số (AC-1, AC-8): đọc riêng, lỗi thì «Thử lại» tại chỗ, bảng không mất. */
export async function VungHangSo({ loc, toanBo }: { loc: LocChuan; toanBo: boolean }) {
  const v = await layVung(() => hangSo(loc))
  return (
    <div data-people-vung="hang-so">
      {v.ok ? <PeopleStats so={v.data} toanBo={toanBo} /> : <VungLoi what="hàng số" />}
    </div>
  )
}

/**
 * Vùng danh sách (AC-5, AC-6, AC-8): đọc riêng, áp quyền xem ở máy chủ, lỗi thì «Thử lại» trong Frame. `?person=` mở sheet xem
 * nhanh người ấy cạnh bảng: j, k đi theo thứ tự hàng của trang đang thấy; người mở bằng link không nằm trong trang thì đọc
 * nguồn từ danh bạ và không có j, k; khoá không có hay đã gộp thì không mở.
 */
export async function VungDanhSach({
  loc,
  xem,
  entries,
  boTim,
  boDuAn = false,
}: {
  loc: LocChuan
  xem: boolean
  entries: SourceNameEntry[]
  boTim: boolean
  boDuAn?: boolean
}) {
  const v = await layVung(() => danhSachMoiGioi(loc, xem))
  if (!v.ok) {
    return (
      <FramePanel data-people-vung="danh-sach">
        <VungLoi what="danh sách người" />
      </FramePanel>
    )
  }
  const ds = v.data
  const rows = ds.rows.map((r) => hangMoiGioi(r, entries, xem))
  const locTrang: LocMoiGioi = { ...loc, page: ds.page }
  return (
    <>
      <DanhSachMoiGioi
        rows={rows}
        total={ds.total}
        page={ds.page}
        pages={ds.pages}
        loc={locTrang}
        coDiem={xem}
        boTim={boTim}
        boDuAn={boDuAn}
      />
      {loc.person && <SheetNguoi partyKey={loc.person} rows={rows} loc={locTrang} xem={xem} entries={entries} />}
    </>
  )
}

async function SheetNguoi({
  partyKey,
  rows,
  loc,
  xem,
  entries,
}: {
  partyKey: string
  rows: HangMoiGioi[]
  loc: LocMoiGioi
  xem: boolean
  entries: SourceNameEntry[]
}) {
  const i = rows.findIndex((r) => r.partyKey === partyKey)
  const hang = i >= 0 ? rows[i] : null
  const dau = hang ? null : await layVung(() => hoSoDau(partyKey))
  const source = hang?.source ?? (dau?.ok && dau.data && !dau.data.nguoiCuoi ? dau.data.source : null)
  // Đọc hồ sơ lỗi: sheet vẫn mở, thân là lỗi tại chỗ có «Thử lại» — không biến mất lặng lẽ. Khoá không có hay đã gộp: không mở.
  if (!source && dau && !dau.ok)
    return (
      <PeopleSheet partyKey={partyKey} ten={null} source={null} viTri={-1} tong={rows.length} truoc={null} sau={null} dong={hrefLoc(loc, { person: null })}>
        <VungLoi what="hồ sơ người" />
      </PeopleSheet>
    )
  if (!source) return null
  const toi = (j: number) => (j >= 0 && j < rows.length ? hrefLoc(loc, { person: rows[j].partyKey }) : null)
  return (
    <PeopleSheet
      partyKey={partyKey}
      ten={hang?.ten ?? null}
      source={source}
      viTri={i}
      tong={rows.length}
      truoc={i >= 0 ? toi(i - 1) : null}
      sau={i >= 0 ? toi(i + 1) : null}
      dong={hrefLoc(loc, { person: null })}
    >
      <PersonBody partyKey={partyKey} source={source} xem={xem} entries={entries} loc={{ tt: "tat-ca", trang: 1 }} />
    </PeopleSheet>
  )
}
