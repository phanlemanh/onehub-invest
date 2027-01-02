"use client"

import { useState } from "react"

import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"

import { goiLo, loiChu } from "./lo-api"

type Loai = "wrong" | "other"
const LOAI: { v: Loai; ten: string; mo: string }[] = [
  { v: "wrong", ten: "Giá trị sai", mo: "Ô này đóng cho tới khi có số đo mới." },
  { v: "other", ten: "Lý do khác", mo: "Ô này vẫn mở lô được." },
]

/** Hỏi lý do rồi rút cả lô. Đang gửi thì không đóng được; lỗi thì giữ nguyên chữ đã gõ. */
export function RutLoDialog({ lo, ten, onDong, onXong }: { lo: string | null; ten: string; onDong: () => void; onXong: (kq: { restored: number; kept: unknown[] }) => void }) {
  const [loai, setLoai] = useState<Loai | null>(null)
  const [note, setNote] = useState("")
  const [gui, setGui] = useState(false)
  const [loi, setLoi] = useState<string | null>(null)
  const rut = async () => {
    setGui(true); setLoi(null)
    try {
      const kq = await goiLo<{ restored: number; kept: unknown[] }>([lo!, "withdraw"], { method: "POST", than: { kind: loai, note: note.trim() } })
      setLoai(null); setNote("")
      onXong(kq)
    } catch (e) {
      setLoi(loiChu(e))
    } finally {
      setGui(false)
    }
  }
  return (
    <AlertDialog open={lo !== null} onOpenChange={(o) => !o && !gui && onDong()}>
      <AlertDialogContent data-lo-rut>
        <AlertDialogHeader>
          <AlertDialogTitle>Rút cả lô {ten}?</AlertDialogTitle>
          <AlertDialogDescription>Các giá trị lô đã ghi được gỡ, thẻ về Hàng duyệt. Dòng đã có người sửa sau đó thì giữ nguyên.</AlertDialogDescription>
        </AlertDialogHeader>
        <FieldGroup>
          <RadioGroup value={loai} onValueChange={(v) => setLoai(v as Loai)} aria-label="Vì sao rút">
            {LOAI.map((x) => (
              <Field key={x.v} orientation="horizontal">
                <RadioGroupItem value={x.v} id={`rut-${x.v}`} />
                <FieldContent>
                  <FieldLabel htmlFor={`rut-${x.v}`}>{x.ten}</FieldLabel>
                  <FieldDescription>{x.mo}</FieldDescription>
                </FieldContent>
              </Field>
            ))}
          </RadioGroup>
          <Field>
            <FieldLabel htmlFor="rut-note">Lý do</FieldLabel>
            <Textarea id="rut-note" value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
            {loi && <FieldError>{loi}</FieldError>}
          </Field>
        </FieldGroup>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={gui}>Không rút</AlertDialogCancel>
          <Button variant="destructive" disabled={gui || loai === null || !note.trim()} onClick={() => void rut()}>{gui ? "Đang rút…" : "Rút cả lô"}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
