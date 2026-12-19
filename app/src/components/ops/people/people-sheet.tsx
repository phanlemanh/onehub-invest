"use client"

import type { ReactNode } from "react"
import { ChevronDownIcon, ChevronUpIcon, ExternalLinkIcon, XIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { RegionError } from "@/components/states/region-error"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"

/**
 * Sheet xem nhanh một người của danh sách môi giới (NG3), khuôn DealSheet: đầu ghim tên, thân cuộn là hồ sơ người (`children`
 * — PersonBody máy chủ dựng), chân «Mở hồ sơ». Mở theo URL `?person=`, nên đóng, j, k đều là đổi URL; `truoc`/`sau` null ở
 * biên trang thì phím đứng yên. Thân bọc RegionError riêng: hồ sơ lỗi chỉ thay thân sheet, bảng phía sau còn nguyên.
 */
export function PeopleSheet({
  partyKey,
  ten,
  source,
  viTri,
  tong,
  truoc,
  sau,
  dong,
  children,
}: {
  partyKey: string
  ten: string | null
  /** `null` khi chưa đọc được hồ sơ (thân sheet là lỗi tại chỗ). */
  source: string | null
  /** Vị trí trong trang đang thấy; −1 khi người mở bằng link không nằm trong trang. */
  viTri: number
  tong: number
  truoc: string | null
  sau: string | null
  dong: string
  children: ReactNode
}) {
  const router = useRouter()
  const di = (href: string | null) => {
    if (href) router.push(href, { scroll: false })
  }
  return (
    <Sheet open onOpenChange={(mo) => !mo && di(dong)}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
        data-people-sheet={partyKey}
        onKeyDown={(e) => {
          if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.("input, textarea, [contenteditable]")) return
          if (e.key === "j") di(sau)
          if (e.key === "k") di(truoc)
        }}
      >
        <SheetHeader className="border-b">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <SheetTitle translate="no">{ten ?? partyKey}</SheetTitle>
              <SheetDescription className="font-mono text-xs">
                {source ? `${source} · ${partyKey}` : partyKey}
              </SheetDescription>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {viTri >= 0 && (
                <span className="text-muted-foreground px-1 text-xs tabular-nums">
                  {viTri + 1}/{tong}
                </span>
              )}
              <Button variant="ghost" size="icon-sm" aria-label="Người trước (phím K)" disabled={!truoc} onClick={() => di(truoc)}>
                <ChevronUpIcon aria-hidden />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label="Người kế (phím J)" disabled={!sau} onClick={() => di(sau)}>
                <ChevronDownIcon aria-hidden />
              </Button>
              <SheetClose render={<Button variant="ghost" size="icon-sm" aria-label="Đóng" />}>
                <XIcon aria-hidden />
              </SheetClose>
            </div>
          </div>
        </SheetHeader>
        {/* key theo người: đổi người thì về đầu thân cuộn và trả lại ranh lỗi. */}
        <ScrollArea key={partyKey} className="min-h-0 flex-1">
          <div className="p-4">
            <RegionError what="hồ sơ người">{children}</RegionError>
          </div>
        </ScrollArea>
        <SheetFooter className="flex-row justify-end border-t">
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link prefetch={false} href={`/ops/people/${partyKey}`} data-people-mo-ho-so />}
          >
            <ExternalLinkIcon aria-hidden />
            Mở hồ sơ
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
