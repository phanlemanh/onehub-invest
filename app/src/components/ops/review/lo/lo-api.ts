/** Gọi chín đường `/api/v1/ops/review/batches/**` và chữ dùng chung của màn lô (NB5). */
import type { LoField, NgoaiLo } from "@/lib/ops/review-batches"
import { ENRICH_FIELD as O } from "@/lib/vocab.generated"

export const TEN_O: Record<LoField, string> = {
  [O.bathrooms]: "Số WC", [O.bedrooms]: "Số phòng ngủ", [O.property_type]: "Loại hình", [O.block_raw]: "Toà", [O.street_raw]: "Đường",
}
/** Tên ô giữa câu: «số WC», «loại hình». */
export const tenGiuaCau = (f: LoField) => TEN_O[f].charAt(0).toLowerCase() + TEN_O[f].slice(1)
/** «2» → «2 WC», «3» → «3 phòng ngủ». */
export const giaTriChu = (field: LoField, v: string) => (field === O.bathrooms ? `${v} WC` : field === O.bedrooms ? `${v} phòng ngủ` : v)

export class LoiLo extends Error {
  constructor(message: string, public readonly status: number, public readonly reason?: string) { super(message) }
}
const MAT_MANG = "Không nối được máy chủ. Chưa có gì được gửi."

export async function goiLo<T>(duong: (string | number)[] = [], o: { method?: "GET" | "POST" | "PUT"; than?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(["/api/v1/ops/review/batches", ...duong.map((d) => encodeURIComponent(d))].join("/"), {
      method: o.method ?? "GET", cache: "no-store", signal: o.signal,
      ...(o.than !== undefined && { headers: { "content-type": "application/json" }, body: JSON.stringify(o.than) }),
    })
  } catch (e) {
    if (o.signal?.aborted) throw e
    throw new LoiLo(MAT_MANG, 0)
  }
  if (res.status === 204) return undefined as T
  const than = (await res.json().catch(() => null)) as (T & { error?: string; reason?: string }) | null
  if (!res.ok || than === null) throw new LoiLo(than?.error ?? "Máy chủ không trả lời đúng. Thử lại.", res.status, than?.reason)
  return than
}
export const loiChu = (e: unknown) => (e instanceof Error ? e.message : "Không thực hiện được. Thử lại.")

const DI_DAU: Record<string, string> = {
  "chua-doc": "Chờ lượt đọc kế", "bai-doi-chu": "Chờ lượt đọc kế", "chua-do": "Chờ số đo", "do-khong-dat": "Chờ số đo", "khac-phien-ban": "Chờ số đo",
}
export type DongNgoai = { khoa: string; label: string; o: string; count: number; di: string }
/** Bảng «Ngoài lô»: một dòng mỗi lý do. Ô chưa được duyệt theo lô gộp một dòng mỗi ô, vì lý do của chúng chưa nói lên việc gì làm được. */
export function gomNgoai(ds: readonly NgoaiLo[]): DongNgoai[] {
  const gom = new Map<string, DongNgoai>()
  for (const x of ds) {
    const so = x.field === O.bathrooms || x.field === O.bedrooms, khoa = so ? x.reason : x.field
    const cu = gom.get(khoa)
    if (!cu) gom.set(khoa, { khoa, label: so ? x.label : `Ô ${tenGiuaCau(x.field)} chưa duyệt theo lô`, o: so ? TEN_O[x.field] : "", count: x.count, di: so ? (DI_DAU[x.reason] ?? "Duyệt từng thẻ") : "Duyệt từng thẻ" })
    else { cu.count += x.count; if (so && !cu.o.toLowerCase().includes(TEN_O[x.field].toLowerCase())) cu.o += `, ${tenGiuaCau(x.field)}` }
  }
  return [...gom.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "vi"))
}
