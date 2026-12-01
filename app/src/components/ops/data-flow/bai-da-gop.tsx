"use client"

import { useCallback, useEffect, useState } from "react"
import { CircleAlertIcon, RotateCwIcon } from "lucide-react"

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { layBaiDaGop } from "@/app/ops/data-flow/actions"
import type { KetQuaBaiDaGop } from "@/lib/ops/bai-da-gop"

import { BaiDaGopView } from "./bai-da-gop-view"

/** Mục «Bài đã gộp»: đọc khi mở ngăn (một tin), có trạng thái tải và lỗi tại chỗ kèm Thử lại. */
export function BaiDaGop({ offerId }: { offerId: string }) {
  const [lan, setLan] = useState(0)
  // Kết quả gắn khoá (tin · lượt thử): đổi tin hay bấm Thử lại thì khoá đổi và màn tự về trạng thái tải — không đặt state trong thân effect.
  const [ketQua, setKetQua] = useState<{ khoa: string; kq?: KetQuaBaiDaGop; loi?: string } | null>(null)
  const khoa = `${offerId}:${lan}`

  const thuLai = useCallback(() => setLan((n) => n + 1), [])

  useEffect(() => {
    let huy = false
    layBaiDaGop(offerId)
      .then((kq) => {
        if (!huy) setKetQua({ khoa, kq })
      })
      .catch((e: unknown) => {
        if (!huy) setKetQua({ khoa, loi: e instanceof Error ? e.message : String(e) })
      })
    return () => {
      huy = true
    }
  }, [offerId, khoa])

  const hien = ketQua?.khoa === khoa ? ketQua : null
  if (hien?.loi) {
    return (
      <Alert variant="destructive">
        <CircleAlertIcon aria-hidden="true" />
        <AlertTitle>Không tải được bài đã gộp</AlertTitle>
        <AlertDescription>{hien.loi}</AlertDescription>
        <AlertAction>
          <Button variant="outline" size="sm" onClick={thuLai}>
            <RotateCwIcon aria-hidden="true" />
            Thử lại
          </Button>
        </AlertAction>
      </Alert>
    )
  }
  if (!hien?.kq) {
    return (
      <div className="flex flex-col gap-2" aria-busy="true">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    )
  }
  return <BaiDaGopView kq={hien.kq} />
}
