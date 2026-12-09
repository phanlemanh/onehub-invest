import { pool } from "@/lib/db"
import { kiemTokenMay } from "@/lib/token-may"

/** Thân route dead-man (VH4 AC-2): đúng ba giá trị, không chép gì khác của bản tin. */
export type ThanDeadMan = { pushed_at: string | null; s03: { connected: boolean | null; down_since: string | null } }

export type DongHeartbeat = { pushed_at: Date | string | null; health: unknown }

const iso = (v: unknown): string | null => {
  if (v instanceof Date) return Number.isFinite(v.getTime()) ? v.toISOString() : null
  if (typeof v !== "string") return null
  const t = Date.parse(v)
  return Number.isFinite(t) ? new Date(t).toISOString() : null
}

/**
 * Chọn từng trường từ dòng ops_heartbeat. `connected` chỉ nhận boolean thật; `down_since` chỉ nhận chuỗi giờ parse được
 * (bản tin cũ chưa có `downSince` hay jsonb sai kiểu → null, không 500).
 */
export function chonTruong(row: DongHeartbeat | undefined): ThanDeadMan {
  const h = row?.health && typeof row.health === "object" ? (row.health as Record<string, unknown>) : {}
  return {
    pushed_at: iso(row?.pushed_at ?? null),
    s03: {
      connected: typeof h.connected === "boolean" ? h.connected : null,
      down_since: typeof h.downSince === "string" ? iso(h.downSince) : null,
    },
  }
}

/** Thân xử lý GET; `chon` tiêm được để ca đối chứng của test thay hàm chọn trường. */
export async function xuLyDeadMan(req: Request, chon: (row: DongHeartbeat | undefined) => unknown = chonTruong): Promise<Response> {
  const t = await kiemTokenMay(req, "ops:dead-man")
  if (!t.ok) return t.res
  const { rows } = await pool.query<DongHeartbeat>(
    `SELECT pushed_at, payload #> '{health}' AS health FROM ops_heartbeat WHERE id = 'primary'`,
  )
  return Response.json(chon(rows[0]), { headers: { "cache-control": "no-store" } })
}
