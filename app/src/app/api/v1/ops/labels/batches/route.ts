import { NextResponse } from "next/server"

import { pool } from "@/lib/db"
import { nopLo, type LoVao } from "@/lib/labels-batches"
import { kiemTokenMay } from "@/lib/token-may"

export const dynamic = "force-dynamic"

/**
 * POST /api/v1/ops/labels/batches — trợ lý nộp một lô nhãn vào lớp chờ (NB6 danh-tinh-rieng-tro-ly-gan-nhan). Chỉ nhận khoá máy có phạm vi nộp lô
 * (scripts/cap-token-may.mjs cấp); phiên người và mật khẩu chung của máy đều bị từ chối. Sổ kiểm toán ghi tên khoá. Lô thành nhãn khi người chấp thuận ở
 * `batches/<mã lô>`. 200 { ok, added, status }, 400 { ok: false, errors }, 401 và 403 theo cổng khoá máy. Bảng chỉ ở máy thu: trên cloud (VERCEL=1) trả 503.
 */
export async function POST(req: Request) {
  const t = await kiemTokenMay(req, "labels:submit")
  if (!t.ok) return t.res
  if (process.env.VERCEL === "1") return NextResponse.json({ error: "Chỉ ở máy thu — nhãn không rời máy thu" }, { status: 503 })
  const lo: unknown = await req.json().catch(() => null)
  if (typeof lo !== "object" || lo === null || Array.isArray(lo)) return NextResponse.json({ ok: false, errors: ["Thân lời gọi không phải một lô"] }, { status: 400 })
  const c = await pool.connect()
  try {
    const kq = await nopLo(c, lo as LoVao, t.ten)
    return NextResponse.json(kq, { status: kq.ok ? 200 : 400 })
  } finally {
    c.release()
  }
}
