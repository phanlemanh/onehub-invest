import type { User } from "@/lib/auth";
import { getSessionUser } from "@/lib/auth";
import {
  cheDinhDanhThu,
  getCloudFlowDays,
  getFlowDays,
  getFactsPushedAt,
  readGateFunnel,
  readRotationPreview,
  readSchedulerStatus,
  readZaloAllowlist,
  readZaloHealth,
  getZaloGroups,
} from "@/lib/collections-queries";
import { vaiHieuLuc, xemDinhDanhThu } from "@/lib/ops-access";
import { freshnessLocalOnly, getSourceFeedHealth, getLockdownStatus } from "@/lib/ops-queries";
import { getCloudOpsView, withLockdownGates } from "@/lib/ops-cloud";
import { getSourceRoles } from "@/lib/source-roles";
import { pool } from "@/lib/db";
import { docNguonKhoAnToan } from "@/lib/nguon-kho";
import { docSoThuAnToan } from "@/lib/so-thu-theo-ngay";

import { LuotChayVung } from "@/components/ops/collections/luot-chay-vung";
import { CollectionsView, type CollectionsData } from "@/components/ops/collections/collections-view";

/** Dữ liệu trang Thu thập ở máy thu hoặc trên cloud (ON3, ADR-0014) — tách khỏi page.tsx để ca thử tiêm nguồn. */
export async function docTrangThuThap(nowMs: number): Promise<CollectionsData> {
  // Cloud (bảng tầng A vắng): chỉ tải phần đọc bản tin máy local (ON3, ADR-0014) — các vùng đo trực tiếp trên máy thu
  // (luồng 7 ngày, ống S03, xoay vòng, nhóm S03, lockdown) không dựng trên cloud nên không truy vấn bảng thô.
  if (await freshnessLocalOnly()) {
    // NK2: khối «Nguồn kho» đọc dq_check_results đã đồng bộ — cùng câu với máy thu.
    const [cloud, funnel, factsPushedAt, roles, nguonKho, soThu] = await Promise.all([getCloudOpsView(), readGateFunnel(), getFactsPushedAt(), getSourceRoles(), docNguonKhoAnToan(pool), docSoThuAnToan(pool, nowMs, "khac-s02")]);
    // Lưới job đọc khối job của bản tin; chưa có bản tin thì không đọc (nhánh dò launchd chỉ có nghĩa trên máy thu).
    // Cổng nhận tin cùng trạng thái với khối khoá an toàn (ON23).
    const jobs = cloud.state === "none" ? [] : withLockdownGates(await readSchedulerStatus(), cloud.lockdown);
    // «Luồng 7 ngày» (ON5): hai cột S03 từ khối luong7, listing tươi từ bảng đã đồng bộ; chưa có bản tin thì không dựng.
    const cloudDays = cloud.state === "none" ? [] : await getCloudFlowDays(cloud.luong7, { now: nowMs });
    return { ...CLOUD_EMPTY, funnel, jobs, factsPushedAt, feedHealth: cloud.feeds ?? [], nowMs, cloud, cloudDays, roles, nguonKho, soThu };
  }
  const [days, funnel, jobs, rotation, zaloGroups, zaloAllowlist, zaloHealth, factsPushedAt, feedHealth, lockdown, roles, nguonKho, soThu] = await Promise.all([
    getFlowDays(7),
    readGateFunnel(),
    readSchedulerStatus(),
    readRotationPreview(),
    getZaloGroups(),
    readZaloAllowlist(),
    readZaloHealth(),
    getFactsPushedAt(),
    getSourceFeedHealth(),
    getLockdownStatus(),
    getSourceRoles(),
    docNguonKhoAnToan(pool),
    docSoThuAnToan(pool, nowMs, "khac-s02"),
  ]);
  return { days, funnel, jobs, rotation, zaloGroups, zaloAllowlist, zaloHealth, factsPushedAt, feedHealth, lockdown, nowMs, roles, nguonKho, soThu, luotChay: <LuotChayVung nowMs={nowMs} roles={roles} /> };
}

/**
 * Thân /ops/collections. Người xem dưới vai ops nhận bản đã che định danh tài khoản thu và mã nhóm TRƯỚC khi trao cho
 * thành phần client (hồ sơ dinh-danh-tai-khoan-thu-theo-vai, Hỏi-2 = A) — dữ liệu không xuống trình duyệt.
 * `getUser`, `doc` tiêm được để ca thử dựng ngoài request.
 */
/** Phiên đăng nhập của request; ngoài request Next (ca thử dựng trang trực tiếp) không có cookies → null, tức bị che. */
async function nguoiPhien(): Promise<User | null> {
  try {
    return await getSessionUser();
  } catch {
    return null;
  }
}

export async function CollectionsContent({
  nowMs,
  getUser = nguoiPhien,
  doc = docTrangThuThap,
}: {
  nowMs: number;
  getUser?: () => Promise<User | null>;
  doc?: (nowMs: number) => Promise<CollectionsData>;
}) {
  const [data, user] = await Promise.all([doc(nowMs), getUser()]);
  // TV4b: vai và actor của phiên cho cột Thao tác, nút Duyệt — route vẫn kiểm quyền lại ở mỗi lời gọi.
  const phien = { vai: vaiHieuLuc(user), actor: user ? `user:${user.id}` : "" };
  return <CollectionsView {...(xemDinhDanhThu(user) ? data : cheDinhDanhThu(data))} {...phien} />;
}

/** Props của các vùng không dựng trên cloud — giữ kiểu CollectionsData, không mang số nào. */
const CLOUD_EMPTY = {
  days: [],
  jobs: [],
  rotation: { updatedAt: null, cursor: 0, total: 0, next: [] },
  zaloGroups: [],
  zaloAllowlist: [],
  zaloHealth: { connected: null, uptime24h: null, heartbeatAgeMin: null, lastHeartbeatAt: null, lastPostAt: null, silentAlert24h: false, driftAlert24h: false },
  lockdown: { layers: [], lastWatchdogAt: null, agentTurnsToday: null, openClawUp: false, collectorUp: false },
} satisfies Partial<CollectionsData>;
