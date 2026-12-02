"use client"

import { CopyIcon } from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription } from "@/components/reui/alert"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

import { KHOA_MOT_LAN } from "./api-clients-text"

/** Hộp «Khoá mới»: khoá thô hiện đúng một lần (chỉ sống trong state của trang tới khi đóng). Không đưa khoá vào toast. Esc và bấm ra ngoài không đóng: lỡ tay là mất khoá. */
export function DialogKhoaMoi({ khoa, ten, onClose }: { khoa: string | null; ten: string; onClose: () => void }) {
  return (
    <Dialog open={khoa !== null} disablePointerDismissal onOpenChange={(o, d) => (o || d.reason === "escape-key" ? null : onClose())}>
      <DialogContent className="sm:max-w-lg" data-api-clients-khoa-moi="">
        <DialogHeader>
          <DialogTitle>Khoá mới cho {ten}</DialogTitle>
          <DialogDescription>{KHOA_MOT_LAN}</DialogDescription>
        </DialogHeader>
        <Alert variant="warning">
          <AlertDescription>
            <code className="font-mono text-sm break-all select-all" translate="no" data-khoa-moi="">{khoa}</code>
          </AlertDescription>
        </Alert>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() =>
              navigator.clipboard
                .writeText(khoa ?? "")
                .then(() => toast.success("Đã chép khoá"))
                .catch(() => toast.error("Không chép được — chọn khoá và chép tay"))
            }
          >
            <CopyIcon data-icon="inline-start" aria-hidden="true" />
            Chép khoá
          </Button>
          <Button onClick={onClose}>Đã chép, đóng</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
