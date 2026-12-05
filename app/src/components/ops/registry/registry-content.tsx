import { cheChuaNoi, dungCay } from "@/lib/ops/registry/cay"
import { cheDoDanhBa, docDanhBa } from "@/lib/ops/registry/doc"
import { docQuyCanTong } from "@/lib/ops/registry/quy-can"
import { getSourceNameEntries } from "@/lib/source-roles"

import { RegistryView } from "./registry-view"

/**
 * Nội dung /ops/registry. Chế độ theo `cheDoDanhBa` (DN4): máy thu đọc view như cũ; cloud (VERCEL=1, đủ bảng danh bạ do sync-cloud
 * chở lên) đọc bảng cloud; thiếu bảng → màn «Chỉ ở máy thu» như trước DN4. Tên và bí danh qua bộ che tên nguồn ngay ở máy chủ.
 * Lỗi truy vấn ném lên RegionError.
 */
export async function RegistryContent() {
  const che = await cheDoDanhBa()
  if (che === "vang") return <RegistryView mode="cloud" />
  const [danhBa, entries, quyCan] = await Promise.all([docDanhBa(undefined, che), getSourceNameEntries(), docQuyCanTong(undefined, che)])
  return (
    <RegistryView
      mode="local"
      tong={danhBa.tong}
      rows={dungCay(danhBa.nut, danhBa.tinh, entries)}
      chuaNoi={cheChuaNoi(danhBa.chuaNoi, entries)}
      quyCan={quyCan.ok ? quyCan.data : "loi"}
    />
  )
}
