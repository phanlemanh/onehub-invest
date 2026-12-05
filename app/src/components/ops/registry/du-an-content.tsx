import { notFound } from "next/navigation"

import { maskSourceNames } from "@/lib/mask-source-names"
import { dungCay } from "@/lib/ops/registry/cay"
import { cheDoDanhBa } from "@/lib/ops/registry/doc"
import { docDuAn } from "@/lib/ops/registry/du-an"
import { docQuyCanDuAn } from "@/lib/ops/registry/quy-can"
import { dungHangToa } from "@/lib/ops/registry/hang-toa"
import { docThuocTinhDuAn } from "@/lib/ops/thuoc-tinh-can"
import { getSourceNameEntries } from "@/lib/source-roles"

import { RegistryView } from "./registry-view"
import { DuAnView } from "./du-an-view"

/**
 * Nội dung /ops/registry/[nodeId]. Chế độ theo `cheDoDanhBa` như trang danh sách (DN4); thiếu bảng → cảnh báo «Chỉ ở máy thu».
 * Nút không phải dự án gốc → 404. Tên toà, tên phân khu qua bộ che tên nguồn ở máy chủ.
 */
export async function DuAnContent({ id }: { id: number }) {
  const cheDo = await cheDoDanhBa()
  if (cheDo === "vang") return <RegistryView mode="cloud" />
  const [duAn, entries, quyCan] = await Promise.all([docDuAn(id, undefined, cheDo), getSourceNameEntries(), docQuyCanDuAn(id, undefined, cheDo)])
  if (!duAn) notFound()
  const che = (s: string) => maskSourceNames(s, entries) ?? "—"
  const goc = dungCay(duAn.nut, {}, entries)[0]
  const nutGoc = duAn.nut.find((n) => n.id === id)
  if (!goc || !nutGoc) notFound()
  // Thuộc tính căn S16 (DA40): đọc theo đúng các toà của trang, một câu cho lưới lẫn ô phủ (DA67); lỗi đọc không làm hỏng lưới
  // toà — trang hiện lỗi nội tuyến.
  // Cloud: thuộc tính căn đọc view máy thu (`v_unit_thuoc_tinh`, `v_s16_gia_cdt`) — chưa lên cloud ở DN4, lưới không có cột thuộc tính.
  const { thuocTinh: tt, phu } = cheDo === "cloud"
    ? { thuocTinh: { ok: true as const, data: undefined }, phu: { ok: true as const, data: null } }
    : await docThuocTinhDuAn(duAn.toa.map((t) => t.key))
  const rows = dungHangToa(duAn, id, entries, tt.ok ? tt.data : undefined)
  const tinh = nutGoc.tinhId
  return (
    <DuAnView
      ten={goc.ten}
      biDanh={goc.biDanh}
      bac={goc.bac}
      tinh={tinh ? (duAn.tinh[tinh] ?? null) : null}
      nguon={goc.nguon}
      maNoi={duAn.maNoi.map((m) => `${m.source} ${che(m.ma)}`)}
      soPhanKhu={goc.soPhanKhu}
      soToa={goc.soToa}
      toaChuaCan={goc.toaChuaCan}
      soTruc={duAn.toa.reduce((a, t) => a + t.soTruc, 0)}
      soCan={goc.soCan}
      tin={goc.tin}
      rows={rows}
      phuThuocTinh={phu.ok ? phu.data : null}
      loiThuocTinh={!tt.ok || !phu.ok}
      quyCan={quyCan.ok ? quyCan.data : "loi"}
    />
  )
}
