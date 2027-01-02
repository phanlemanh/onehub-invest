"use client"

import { useEffect, useState } from "react"

import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"

import { goiLo, loiChu } from "./lo-api"

/** Chữ bài gốc của một dòng. Không kèm giá trị của thẻ, để dòng cài lỗi không tự lộ. */
export function BaiGocSheet({ lo, n, onDong }: { lo: string; n: number | null; onDong: () => void }) {
  return (
    <Sheet open={n !== null} onOpenChange={(o) => !o && onDong()}>
      <SheetContent data-lo-bai-goc>
        <SheetHeader>
          <SheetTitle>Bài gốc</SheetTitle>
          <SheetDescription>Toàn văn bài. Không hiện giá trị đang xét.</SheetDescription>
        </SheetHeader>
        {n !== null && <Than key={`${lo}-${n}`} lo={lo} n={n} />}
      </SheetContent>
    </Sheet>
  )
}

function Than({ lo, n }: { lo: string; n: number }) {
  const [bai, setBai] = useState<string | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [lan, setLan] = useState(0)
  useEffect(() => {
    const huy = new AbortController()
    goiLo<{ text: string }>([lo, "rows", n, "post"], { signal: huy.signal }).then((b) => setBai(b.text), (e) => !huy.signal.aborted && setLoi(loiChu(e)))
    return () => huy.abort()
  }, [lo, n, lan])
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4">
      {loi ? (
        <Alert variant="destructive">
          <AlertTitle className="line-clamp-none">Không tải được bài</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-2">
            <span>{loi}</span>
            <Button size="sm" variant="outline" onClick={() => { setLoi(null); setLan(lan + 1) }}>Thử lại</Button>
          </AlertDescription>
        </Alert>
      ) : bai === null ? (
        <div className="flex flex-col gap-2" role="status" aria-label="Đang tải bài"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" /><Skeleton className="h-4 w-3/5" /></div>
      ) : (
        <p className="text-sm break-words whitespace-pre-line" translate="no">{bai || "Bài không có chữ."}</p>
      )}
    </div>
  )
}
