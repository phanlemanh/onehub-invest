import { NextResponse } from "next/server"

import { pool } from "@/lib/db"
import { chapThuanLo, rutLo, traLo } from "@/lib/labels-batches"
import { kiemQuyen } from "@/lib/ops-access"

export const dynamic = "force-dynamic"

/**
 * POST /api/v1/ops/labels/batches/<mã lô> { action: "approve" | "return" | "withdraw" } — quyết một lô nhãn máy ở lớp chờ (NB2 xuat-xu-nhan-lop-cho).
 * Quyền `label.write` (vai ops, không bearer): máy không tự chấp thuận lô của mình. 200 kèm mã thẻ, 400 hành động lạ, 404 không có lô, 409 sai trạng thái.
 * Bảng chỉ ở máy thu: trên cloud (VERCEL=1) trả 503.
 */
const VIEC = { approve: chapThuanLo, return: traLo, withdraw: rutLo }

export async function POST(req: Request, { params }: { params: Promise<{ batchId: string }> }) {
  const q = await kiemQuyen(req, "label.write")
  if (!q.ok) return q.res
  if (process.env.VERCEL === "1") return NextResponse.json({ error: "Chỉ ở máy thu — nhãn không rời máy thu" }, { status: 503 })
  const body = (await req.json().catch(() => null)) as { action?: unknown } | null
  const viec = typeof body?.action === "string" && Object.hasOwn(VIEC, body.action) ? VIEC[body.action as keyof typeof VIEC] : null
  if (!viec) return NextResponse.json({ error: "action phải là approve, return hoặc withdraw" }, { status: 400 })
  const c = await pool.connect()
  try {
    const kq = await viec(c, q.nguoi!.id, (await params).batchId)
    return kq.ok ? NextResponse.json(kq) : NextResponse.json({ error: kq.error }, { status: kq.status })
  } finally {
    c.release()
  }
}
