"use client"

import { usePathname, useRouter } from "next/navigation"

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

// Cùng kiểu nút bấm với «Dài hạn | Ngắn hạn» của trang Cho thuê.
const TOGGLE_ITEM = "text-muted-foreground data-pressed:bg-card dark:data-pressed:bg-muted data-pressed:text-foreground"

export type ProjectOfferKind = "sale" | "rent"

/** Bán | Cho thuê của vùng tin trên trang dự án; đổi loại về trang 1 (`?kind=`, bỏ `page`). */
export function ProjectKindToggle({ kind, counts }: { kind: ProjectOfferKind; counts: Record<ProjectOfferKind, number> }) {
  const router = useRouter()
  const pathname = usePathname()
  return (
    <ToggleGroup
      multiple={false}
      value={[kind]}
      onValueChange={(value) => {
        const next = value[0] as ProjectOfferKind | undefined
        if (next && next !== kind) router.push(next === "sale" ? `${pathname}#tin` : `${pathname}?kind=rent#tin`, { scroll: false })
      }}
      variant="outline"
      spacing={0}
      aria-label="Loại tin"
    >
      <ToggleGroupItem value="sale" className={TOGGLE_ITEM}>
        Bán <span className="tabular-nums">({counts.sale})</span>
      </ToggleGroupItem>
      <ToggleGroupItem value="rent" className={TOGGLE_ITEM}>
        Cho thuê <span className="tabular-nums">({counts.rent})</span>
      </ToggleGroupItem>
    </ToggleGroup>
  )
}
