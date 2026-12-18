"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"

const O_LOAI = [
  { value: "internal", label: "Nội bộ — 50.000 lượt, 20.000 tin có liên hệ mỗi ngày" },
  { value: "partner", label: "Đối tác — 5.000 lượt, 2.000 tin có liên hệ mỗi ngày" },
]
export type KhachMoi = { orgName: string; kind: "internal" | "partner"; contactName: string; contactEmail: string }

const TRONG: KhachMoi = { orgName: "", kind: "internal", contactName: "", contactEmail: "" }

/**
 * Hộp «Thêm khách» (owner): tên tổ chức, loại, người liên hệ. Tạo khách kèm thoả thuận mặc định theo loại (L0–L3) và một khoá.
 * Lỗi ghi: hộp vẫn mở, chữ đã nhập giữ nguyên (state sống trong hộp, không reset khi lỗi).
 */
export function DialogThemKhach({ open, pending, onClose, onSubmit }: {
  open: boolean
  pending: boolean
  onClose: () => void
  onSubmit: (v: KhachMoi) => void
}) {
  const [v, setV] = useState<KhachMoi>(TRONG)
  // Mở lại thì form trắng — còn chữ cũ là bấm một cái ra khách trùng. Lỗi ghi không đóng hộp nên không mất chữ.
  const [truoc, setTruoc] = useState(open)
  if (open !== truoc) {
    setTruoc(open)
    if (open) setV(TRONG)
  }
  const hopLe = v.orgName.trim().length > 0 && v.orgName.trim().length <= 200
  return (
    <Dialog open={open} onOpenChange={(o) => (o ? null : onClose())}>
      <DialogContent className="sm:max-w-md" data-api-clients-them="">
        <DialogHeader>
          <DialogTitle>Thêm khách</DialogTitle>
          <DialogDescription>Tạo khách kèm thoả thuận mặc định (lớp L0–L3) và cấp khoá đầu tiên.</DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (hopLe && !pending) onSubmit(v)
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="ac-org">Tên tổ chức</FieldLabel>
              <Input id="ac-org" value={v.orgName} maxLength={200} required onChange={(e) => setV({ ...v, orgName: e.target.value })} />
            </Field>
            <Field>
              <FieldLabel htmlFor="ac-kind">Loại khách</FieldLabel>
              <Select value={v.kind} items={O_LOAI} onValueChange={(x) => setV({ ...v, kind: x === "partner" ? "partner" : "internal" })}>
                <SelectTrigger id="ac-kind" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent align="start" alignItemWithTrigger={false}>
                  <SelectGroup>
                    {O_LOAI.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldDescription>Hạn mức chỉnh được sau ở «Sửa thoả thuận».</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="ac-ten">Người liên hệ</FieldLabel>
              <Input id="ac-ten" value={v.contactName} onChange={(e) => setV({ ...v, contactName: e.target.value })} />
            </Field>
            <Field>
              <FieldLabel htmlFor="ac-email">Thư điện tử liên hệ</FieldLabel>
              <Input id="ac-email" type="email" value={v.contactEmail} onChange={(e) => setV({ ...v, contactEmail: e.target.value })} />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Huỷ</Button>
            <Button type="submit" disabled={!hopLe || pending}>
              {pending ? <Spinner data-icon="inline-start" aria-hidden="true" /> : null}
              Tạo và cấp khoá
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
