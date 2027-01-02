import type { User } from "@/lib/auth";
import { getSessionUser } from "@/lib/auth";
import { cheChu, cheRoiCat, docSoTenBatBuoc } from "@/lib/che-chu-bai";
import { pool } from "@/lib/db";
import { getDataFlow, loadFlowMedia, type FlowWindow } from "@/lib/data-flow-queries";
import { isAdmin, xemNoiDungTin } from "@/lib/ops-access";
import { getSourceRoles } from "@/lib/source-roles";
import { docVongPhutAnToan } from "@/lib/vong-phut-theo-ngay";

import { DataFlowView } from "./data-flow-view";

/** Số ký tự của bài gốc hiện trong hồ sơ tin. */
const DOAN_BAI = 600;

/**
 * Nội dung /ops/data-flow (DF1): một đường cho cả hai nơi. `getDataFlow` nhận nơi chạy theo `VERCEL` — máy thu đọc bảng tính
 * sẵn `data_flow_snapshot`, máy chủ đọc khối `dataFlow` của bản tin — nên không còn cổng «không thấy stg_* thì dừng».
 * `getUser` tiêm được để phép đo dựng route ngoài request (mặc định phiên đăng nhập thật).
 */
export async function DataFlowContent({
  window,
  nowMs,
  getUser = getSessionUser,
}: {
  window: FlowWindow;
  nowMs: number;
  getUser?: () => Promise<User | null>;
}) {
  // Hàm này không bao giờ ném: hỏng thì trả trạng thái lỗi cho riêng khối vòng phút.
  const dangDocVongPhut = docVongPhutAnToan(pool, nowMs);
  const [flow, roles, user] = await Promise.all([getDataFlow(window, { now: nowMs }), getSourceRoles(), getUser()]);
  // Bài gốc + tên nhóm (nội dung tin) chỉ cho vai ops trở lên (AGENTS.md luật 6): xoá TRƯỚC khi trao cho thành phần
  // client — dữ liệu không xuống trình duyệt, không chỉ ẩn trên màn hình.
  const xem = xemNoiDungTin(user);
  // HT95: ở máy thu, tên nguồn trong bài gốc và tên nhóm thành mã S0x, không đọc được sổ tên thì ném cho khối lỗi. Máy chủ không có sổ tên và
  // không có bài; tên nhóm trong bản tin đã qua bộ soát của máy thu.
  const so = flow.mode === "local" ? await docSoTenBatBuoc() : null;
  const records = flow.records.map((r) => ({
    ...r,
    postText: !xem ? null : so ? cheRoiCat(r.postText, DOAN_BAI, so) : r.postText,
    postGroup: !xem ? null : so ? cheChu(r.postGroup, so) : r.postGroup,
  }));
  const groups = so ? flow.groups.map((g) => ({ ...g, group: cheChu(g.group, so) ?? "" })) : flow.groups;
  // Ảnh tin chỉ cho admin ở máy thu (cùng luật Hàng duyệt; bảng ảnh không lên máy chủ — TV9): người khác nhận
  // `undefined`, không dữ liệu ảnh nào xuống trình duyệt.
  const media = flow.mode === "local" && isAdmin(user) ? await loadFlowMedia(flow.records, user) : undefined;
  return <DataFlowView flow={{ ...flow, records, groups }} roles={roles} nowMs={nowMs} media={media} xemBaiGoc={xem} vongPhut={await dangDocVongPhut} />;
}
