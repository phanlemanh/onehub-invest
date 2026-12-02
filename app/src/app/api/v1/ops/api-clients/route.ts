import { NextResponse } from "next/server";

import { coKhoKhach, ghiKhachApi, HANH_DONG, LoiVao } from "@/lib/khach-api";
import { kiemQuyen } from "@/lib/ops-access";

export const dynamic = "force-dynamic";

/**
 * POST /api/v1/ops/api-clients — khách API (PB16 ops-khach-api): { action, … } với action ∈ create · issue_key · rotate_key ·
 * revoke_key · agreement · disable · enable. Quyền theo `api_client.<action>` (thu hồi, tắt từ admin; còn lại chỉ owner; không
 * bearer). Ghi và dòng ops_audit cùng một giao dịch ở lib/khach-api.ts. Khoá thô chỉ có trong thân trả về của create,
 * issue_key, rotate_key — không log, không audit. Nơi chưa có bốn bảng của 141 (cloud) → 503 API_CLIENTS_NOT_SET_UP.
 */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b || typeof b.action !== "string") return NextResponse.json({ error: "BAD_REQUEST", message: "Cần thân JSON có action." }, { status: 400 });
  const hd = HANH_DONG[b.action];
  if (!hd) return NextResponse.json({ error: "UNKNOWN_ACTION", message: "Thao tác không có." }, { status: 400 });
  const q = await kiemQuyen(req, hd);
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
