"use client"

// BT34 dải trạng thái theo ngày: danh mục ReUI chưa có dải nào như vậy. Mỗi kết luận một HÌNH riêng, màu chỉ đi kèm, nên phân biệt được cả khi in đen trắng.
import type { KetLuan } from "@/lib/so-thu-theo-ngay"

/** Dấu của một kết luận, tâm (x, y), bán kính r. `data-dau` để ca thử so tên hình, không so màu. */
export function Dau({ v, x, y, r = 3 }: { v: KetLuan; x: number; y: number; r?: number }) {
  if (v === "dat") return <circle data-dau="dat" cx={x} cy={y} r={r * 0.85} className="fill-success" />
  if (v === "lech")
    return <path data-dau="lech" d={`M${x - r} ${y - r}l${2 * r} ${2 * r}M${x + r} ${y - r}l${-2 * r} ${2 * r}`} className="stroke-destructive" strokeWidth={2} strokeLinecap="round" fill="none" />
  if (v === "khong-do-duoc") return <circle data-dau="khong-do-duoc" cx={x} cy={y} r={r * 0.9} className="stroke-muted-foreground fill-none" strokeWidth={1.3} />
  return <path data-dau="chua-khai" d={`M${x - r} ${y}h${2 * r}`} className="stroke-muted-foreground" strokeWidth={1.6} fill="none" />
}

/** Dấu trong chú giải. */
export function DauNho({ v }: { v: KetLuan }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 10 10" className="size-2.5 shrink-0">
      <Dau v={v} x={5} y={5} r={3.4} />
    </svg>
  )
}
