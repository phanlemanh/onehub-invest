import { NextResponse } from "next/server";

import { kiemQuyen } from "@/lib/ops-access";
import { datTieuDe, docLichSuTieuDe } from "@/lib/so-nhom-tieu-de";

export const dynamic = "force-dynamic";

/**
 * /api/v1/ops/source-groups/title — tiêu đề chuẩn hoá và mô tả đặc trưng của một đơn vị trong sổ (ON19
 * `so-nhom-tieu-de-mo-ta`, migration 142). Tách khỏi route source-groups vì POST ở đó là quản trị (admin), còn sửa tiêu đề
 * là việc của người vận hành (Hỏi-1). Quyền `unit.title_edit`: vai ops, không bearer — một người thật, actor `user:<id>`.
 * POST { unitCode, title?, description?, expectedVersion } — sổ, lịch sử và ops_audit cùng giao dịch (lib/so-nhom-tieu-de.ts).
 * GET  ?history=<unitCode> — mọi phiên bản mới trước cũ; không có đơn vị → 404 (mảng rỗng = có đơn vị, chưa ai sửa).
 */
export async function GET(req: Request) {
  const q = await kiemQuyen(req, "unit.title_edit");
  if (!q.ok) return q.res;
  const ma = new URL(req.url).searchParams.get("history");
  if (!ma) return NextResponse.json({ error: "cần ?history=<mã đơn vị>" }, { status: 400 });
  const r = await docLichSuTieuDe(ma);
  if (!r) return NextResponse.json({ error: "không có đơn vị này" }, { status: 404 });
  return NextResponse.json({ history: r });
}

export async function POST(req: Request) {
  const q = await kiemQuyen(req, "unit.title_edit");
  if (!q.ok) return q.res;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return NextResponse.json({ error: "cần thân JSON" }, { status: 400 });
  const r = await datTieuDe(b, async () => q.nguoi);
  return NextResponse.json(r.body, { status: r.status });
}
