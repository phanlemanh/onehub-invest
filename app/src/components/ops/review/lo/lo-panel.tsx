"use client"

import { useCallback, useContext, useEffect, useRef, useState } from "react"
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime"
import { toast } from "sonner"

import { CacLo } from "./cac-lo"
import { SoatLo } from "./soat-lo"

/** Ghi tham số vào URL không tải lại trang; rỗng thì bỏ tham số. */
export function ghiThamSo(ts: Record<string, string | null>) {
  if (typeof window === "undefined") return
  const url = new URL(window.location.href)
  for (const [k, v] of Object.entries(ts)) if (v === null) url.searchParams.delete(k); else url.searchParams.set(k, v)
  window.history.replaceState(window.history.state, "", url)
}

/** Tab «Theo lô» (NB5): danh sách lô hoặc màn soát một lô; lô đang soát nằm ở `?batch=`, tải lại trang vẫn ở đúng lô. */
export function LoPanel({ batch = null, onTungThe, onSo }: { batch?: string | null; onTungThe: () => void; onSo: (tong: number, trongLo: number) => void }) {
  const [id, setId] = useState(batch)
  const router = useContext(AppRouterContext)
  const khungRef = useRef<HTMLDivElement>(null), idTruoc = useRef(batch)
  // Mở lô hay trở về danh sách đổi hẳn nội dung: đưa đầu khung về tầm mắt, nếu không người dùng điện thoại đứng giữa bảng cũ.
  useEffect(() => {
    if (idTruoc.current !== id) khungRef.current?.scrollIntoView({ block: "start" })
    idTruoc.current = id
  }, [id])
  const chon = useCallback((x: string | null) => { setId(x); ghiThamSo({ batch: x }) }, [])
  // Ghi hay rút lô đổi số thẻ chờ ở đầu trang và ở hộp hạng mục: làm mới phần máy chủ vẽ.
  const doi = (chu: string) => { toast.success(chu); router?.refresh() }
  return (
    <div ref={khungRef} className="min-w-0 scroll-mt-20" data-lo-khung="">
      {id ? <SoatLo key={id} id={id} onVe={() => chon(null)} onDuyet={(chu) => { chon(null); doi(chu) }} /> : <CacLo onMo={chon} onTungThe={onTungThe} onSo={onSo} onDoi={doi} />}
    </div>
  )
}
