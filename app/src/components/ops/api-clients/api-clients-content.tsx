import type { User } from "@/lib/auth"
import { docKhachApi } from "@/lib/khach-api"
import { BAC_VAI, QUYEN_OPS, vaiHieuLuc } from "@/lib/ops-access"

import { ApiClientsView } from "./api-clients-view"

/**
 * Nội dung /ops/api-clients. Bốn bảng của 141 chưa có ở nơi đang chạy (cloud chưa áp) → thông báo, không nút ghi. Quyền
 * hiện nút theo bảng QUYEN_OPS: owner cấp, xoay, sửa thoả thuận, thêm khách, bật lại; admin thu hồi, tắt khách. Lỗi đọc ném
 * lên RegionError (Alert + Thử lại). Không bao giờ đọc key_hash.
 */
export async function ApiClientsContent({ user }: { user: User }) {
  const ds = await docKhachApi()
  if (ds === null) return <ApiClientsView mode="chua-dung" />
  const bac = BAC_VAI[vaiHieuLuc(user)]
  const quyen = {
    capKhoa: bac >= BAC_VAI[QUYEN_OPS["api_client.issue_key"].vai],
    thuHoi: bac >= BAC_VAI[QUYEN_OPS["api_client.revoke_key"].vai],
  }
  return <ApiClientsView mode="co" ds={ds} quyen={quyen} />
}
