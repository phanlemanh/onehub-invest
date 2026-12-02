/**
 * Gom tin S03 trên /ops/quality (GT7 `ngan-bai-da-gop` AC-7). Khối `gomTin` do 600_data_flow.sql tính sẵn (cờ flow_ban_chu của
 * refresh-data-flow.mjs); trang chỉ đọc. Máy thu đọc bảng tính sẵn, máy chủ đọc khối `dataFlow` của bản tin — cùng một định nghĩa số.
 * Tệp riêng, không import data-flow-queries.ts: khối chỉ mang số đếm và tên nhóm/người (tầng C), không đọc nội dung tin — trang
 * /ops/quality giữ «không đọc nội dung» trong bảng kiểm kê VT-AC-8.
 */
import { pool } from "@/lib/db"
import { readOpsFacts, type OpsFacts } from "@/lib/ops-facts"

export type GomTinDong = { ten: string | null; bai: number; tin: number; banChu: number }
export type GomTin = { ngay: { ngay: string; bai: number; tin: number; banChu: number }[]; nhom: GomTinDong[]; nguoi: GomTinDong[] }

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- cùng khuôn FlowQueryFn của data-flow-queries.ts (pg trả hàng không kiểu)
type TruyVan = (text: string, values?: unknown[]) => Promise<{ rows: any[] }>

function laGomTin(v: unknown): v is GomTin {
  const g = v as GomTin | null
  return !!g && Array.isArray(g.ngay) && Array.isArray(g.nhom) && Array.isArray(g.nguoi)
}

/** Khối «Gom tin S03» của cửa sổ 30 ngày, hoặc null khi chưa tính (khối vắng, bảng chưa có). */
export async function docGomTin(
  opts: { query?: TruyVan; mode?: "local" | "cloud"; readFacts?: (o: { now: Date }) => Promise<OpsFacts> } = {},
): Promise<GomTin | null> {
  const mode = opts.mode ?? (process.env.VERCEL === "1" ? "cloud" : "local")
  if (mode === "cloud") {
    const facts = await (opts.readFacts ?? readOpsFacts)({ now: new Date() })
    const w = (facts.blocks.dataFlow?.data?.windows ?? {}) as Partial<Record<"7d" | "30d" | "all", { gomTin?: unknown }>>
    const g = w["30d"]?.gomTin
    return laGomTin(g) ? g : null
  }
  const q: TruyVan = opts.query ?? ((text, values) => pool.query(text, values))
  try {
    const { rows } = await q(`SELECT facts -> 'gomTin' AS g FROM data_flow_snapshot WHERE time_window = '30d'`, [])
    const g = rows[0]?.g
    return laGomTin(g) ? g : null
  } catch (err) {
    if ((err as { code?: string }).code === "42P01") return null
    throw err
  }
}
