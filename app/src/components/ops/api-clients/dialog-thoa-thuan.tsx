"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import type { KhachHang } from "@/lib/khach-api"

import { NHAN_LOP } from "./api-clients-text"

export type ThoaThuanMoi = { layers: string[]; dailyCallQuota: number; dailyContactQuota: number }
const LOP = ["L0", "L1", "L2", "L3"]

/** Hộp «Sửa thoả thuận» (owner): đóng thoả thuận đang hiệu lực, mở dòng mới. Lỗi ghi giữ chữ đã nhập. */
export function DialogThoaThuan({ khach, pending, onClose, onSubmit }: {
  khach: KhachHang | null
  pending: boolean
  onClose: () => void
  onSubmit: (v: ThoaThuanMoi) => void
}) {
  return (
    <Dialog open={khach !== null} onOpenChange={(o) => (o ? null : onClose())}>
      <DialogContent className="sm:max-w-md" data-api-clients-thoa-thuan="">
        {khach ? <Form key={khach.id} khach={khach} pending={pending} onClose={onClose} onSubmit={onSubmit} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function Form({ khach, pending, onClose, onSubmit }: { khach: KhachHang; pending: boolean; onClose: () => void; onSubmit: (v: ThoaThuanMoi) => void }) {
  const [lop, setLop] = useState<string[]>(khach.layers ?? [])
  const [goi, setGoi] = useState(String(khach.dailyCallQuota ?? ""))
  const [lienHe, setLienHe] = useState(String(khach.dailyContactQuota ?? ""))
  const g = Number(goi)
  const l = Number(lienHe)
  const hopLe = lop.length > 0 && Number.isInteger(g) && g > 0 && Number.isInteger(l) && l >= 0 && goi !== "" && lienHe !== ""
  return (
    <>
      <DialogHeader>
        <DialogTitle>Sửa thoả thuận</DialogTitle>
        <DialogDescription>{khach.orgName}: thoả thuận đang hiệu lực đóng lại, dòng mới có hiệu lực ngay; API dữ liệu áp dụng trong 30 giây.</DialogDescription>
      </DialogHeader>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (hopLe && !pending) onSubmit({ layers: LOP.filter((x) => lop.includes(x)), dailyCallQuota: g, dailyContactQuota: l })
        }}
      >
        <FieldGroup>
          <FieldSet>
            <FieldLegend variant="label">Lớp dữ liệu</FieldLegend>
            <div className="flex flex-col gap-2">
              {LOP.map((x) => (
                <div key={x} className="flex items-center gap-2">
                  <Checkbox
                    id={`tt-${x}`}
                    checked={lop.includes(x)}
                    onCheckedChange={(c) => setLop((s) => (c ? [...s, x] : s.filter((y) => y !== x)))}
                  />
                  <Label htmlFor={`tt-${x}`} className="text-sm font-normal">{NHAN_LOP[x]}</Label>
                </div>
              ))}
            </div>
            {lop.length === 0 ? <FieldDescription>Chọn ít nhất một lớp.</FieldDescription> : null}
          </FieldSet>
          <Field>
            <FieldLabel htmlFor="tt-goi">Lượt gọi mỗi ngày</FieldLabel>
            <Input id="tt-goi" inputMode="numeric" value={goi} onChange={(e) => setGoi(e.target.value.replace(/\D/g, ""))} />
          </Field>
          <Field>
            <FieldLabel htmlFor="tt-lh">Tin có liên hệ mỗi ngày</FieldLabel>
            <Input id="tt-lh" inputMode="numeric" value={lienHe} onChange={(e) => setLienHe(e.target.value.replace(/\D/g, ""))} />
            <FieldDescription>Số tin trả kèm tên, số người bán (lớp L3); 0 là không trả.</FieldDescription>
          </Field>
        </FieldGroup>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Huỷ</Button>
          <Button type="submit" disabled={!hopLe || pending}>
            {pending ? <Spinner data-icon="inline-start" aria-hidden="true" /> : null}
            Lưu thoả thuận
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}
