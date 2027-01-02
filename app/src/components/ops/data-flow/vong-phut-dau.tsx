// BT37 dấu nhỏ của chú giải vòng phút: hình khác nhau chứ không chỉ khác màu, nên đọc được cả khi bỏ màu.
import { swatchOf } from "@/components/charts/palette"
import { cn } from "@/lib/utils"

/** Đủ ảnh là vạch liền dày, chữ hiện là vạch mảnh. */
export function DauNhoDuong({ duong }: { duong: "anh" | "chu" }) {
  return <span aria-hidden="true" className={cn("w-4 shrink-0 rounded-full", duong === "anh" ? "h-1" : "h-0.5", swatchOf(duong === "anh" ? "vongPhutAnh" : "vongPhutChu"))} />
}
export function DauNhoNet({ loai }: { loai: "dich" | "tam" | "chua-dat" | "chua-toi" }) {
  if (loai === "chua-dat")
    return <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 shrink-0"><path d="M2 2l8 8m0 -8l-8 8" className="stroke-destructive" strokeWidth={2.4} strokeLinecap="round" /></svg>
  if (loai === "chua-toi")
    return <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 shrink-0"><path d="M1 10l5 -8l5 8Z" className="fill-muted-foreground" /></svg>
  return (
    <svg aria-hidden="true" viewBox="0 0 18 10" className="h-2.5 w-4.5 shrink-0">
      <path d="M0 5H18" className={loai === "dich" ? "stroke-foreground" : "stroke-muted-foreground"} strokeWidth={loai === "dich" ? 1.6 : 2.2} strokeDasharray={loai === "dich" ? "5 3" : "4 3"} />
    </svg>
  )
}
