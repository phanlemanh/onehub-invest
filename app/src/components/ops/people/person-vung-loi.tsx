"use client"

import { CircleAlertIcon, RotateCwIcon } from "lucide-react"

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Button } from "@/components/ui/button"

/**
 * Lỗi tại chỗ của một vùng hồ sơ (cùng chữ với RegionError). Vùng tự bắt lỗi đọc phía máy chủ nên không có `retry()` của
 * ranh lỗi; Thử lại tải lại trang, các vùng lành đọc lại cùng lúc.
 */
export function VungLoi({ what }: { what: string }) {
  return (
    <Alert variant="destructive" data-ho-so-loi="">
      <CircleAlertIcon aria-hidden="true" />
      <AlertTitle>Không tải được {what}</AlertTitle>
      <AlertDescription>
        <p>Thử lại sau giây lát; nếu vẫn lỗi, báo cho đội vận hành.</p>
      </AlertDescription>
      <AlertAction>
        <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
          <RotateCwIcon data-icon="inline-start" aria-hidden="true" />
          Thử lại
        </Button>
      </AlertAction>
    </Alert>
  )
}
