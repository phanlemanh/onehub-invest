import { NextResponse } from "next/server";

import { coKhoKhach, ghiKhachApi, LoiVao } from "@/lib/khach-api";
import { kiemQuyen } from "@/lib/ops-access";

export const dynamic = "force-dynamic";


/**
 * POST /api/v1/ops/api-clients — khách API (PB16 ops-khach-api): { action, … } với action ∈ create · issue_key · rotate_key ·
 * revoke_key · agreement · disable · enable. Quyền theo `api_client.<action>` (thu hồi, tắt từ admin; còn lại chỉ owner; không
 * bearer). Ghi và dòng ops_audit cùng một giao dịch ở lib/khach-api.ts. Khoá thô chỉ có trong thân trả về của create,
 * issue_key, rotate_key — không log, không audit. Nơi chưa có bốn bảng của 141 (cloud) → 503 API_CLIENTS_NOT_SET_UP.
 */
export async function POST(req: Request) {
  /** Cổng quyền của từng action — gọi `kiemQuyen` với tên hành động viết thẳng để sổ bề mặt API (check-api-surface) đọc được. */
  const CONG: Record<string, (req: Request) => ReturnType<typeof kiemQuyen>> = {
    create: (req: Request) => kiemQuyen(req, "api_client.create"),
    issue_key: (req: Request) => kiemQuyen(req, "api_client.issue_key"),
    rotate_key: (req: Request) => kiemQuyen(req, "api_client.rotate_key"),
    revoke_key: (req: Request) => kiemQuyen(req, "api_client.revoke_key"),
    agreement: (req: Request) => kiemQuyen(req, "api_client.agreement"),
    disable: (req: Request) => kiemQuyen(req, "api_client.disable"),
    enable: (req: Request) => kiemQuyen(req, "api_client.enable"),
  };
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b || typeof b.action !== "string") return NextResponse.json({ error: "BAD_REQUEST", message: "Cần thân JSON có action." }, { status: 400 });
  const cong = Object.prototype.hasOwnProperty.call(CONG, b.action) ? CONG[b.action] : undefined;
  if (!cong) return NextResponse.json({ error: "UNKNOWN_ACTION", message: "Thao tác không có." }, { status: 400 });
  const q = await cong(req);
  if (!q.ok) return q.res;
  if (!q.nguoi) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (!(await coKhoKhach())) {
    return NextResponse.json({ error: "API_CLIENTS_NOT_SET_UP", message: "Kho khách API chưa dựng ở đây." }, { status: 503 });
  }
  try {
    const kq = await ghiKhachApi(b.action, b, q.actor, q.nguoi.email);
    return NextResponse.json({ ok: true, ...kq });
  } catch (e) {
    if (e instanceof LoiVao) {
      const status = e.code === "CLIENT_NOT_FOUND" || e.code === "KEY_NOT_FOUND" ? 404 : e.code === "KEY_ALREADY_REVOKED" || e.code === "STATUS_UNCHANGED" ? 409 : 400;
      return NextResponse.json({ error: e.code, message: e.message }, { status });
    }
    console.error("[api-clients]", b.action, (e as { code?: string }).code ?? "loi");
    return NextResponse.json({ error: "INTERNAL_ERROR", message: "Lỗi máy chủ" }, { status: 500 });
  }
}
