"use client"

import { useCallback, useEffect, useState } from "react"

import type { ChiTietLo } from "@/lib/ops/review-batches"

import { goiLo, loiChu, LoiLo } from "./lo-api"

export type Viec = "luu" | "chot" | "lai" | "duyet"
const bang = (a: ReadonlySet<number>, b: ReadonlySet<number>, ns: number[]) => ns.every((n) => a.has(n) === b.has(n))

/**
 * Trạng thái một lô đang soát. Dấu Sai giữ ở trình duyệt tới khi bấm «Soát xong trang này»; `daLuu` là dấu máy chủ đang có, gửi kèm để máy chủ biết có ai
 * khác vừa sửa. Lưu hỏng thì dấu còn nguyên.
 */
export function useSoatLo(id: string) {
  const [lo, setLo] = useState<ChiTietLo | null>(null)
  const [dau, setDau] = useState<ReadonlySet<number>>(new Set())
  const [daLuu, setDaLuu] = useState<ReadonlySet<number>>(new Set())
  const [trang, setTrang] = useState(1)
  const [dang, setDang] = useState<Viec | null>(null)
  const [loi, setLoi] = useState<{ chu: string; viec: Viec | "tai"; taiLai: boolean } | null>(null)
  const nhan = useCallback((l: ChiTietLo) => {
    const co = new Set(l.rows.filter((r) => r.flagged).map((r) => r.n))
    setLo(l); setDau(co); setDaLuu(co); setLoi(null)
    setTrang(Array.from({ length: l.pages }, (_, i) => i + 1).find((p) => !l.reviewedPages.includes(p)) ?? 1)
  }, [])
  const tai = useCallback((signal?: AbortSignal) => goiLo<ChiTietLo>([id], { signal }).then(nhan, (e) => {
    if (!signal?.aborted) setLoi({ chu: loiChu(e), viec: "tai", taiLai: true })
  }), [id, nhan])
  useEffect(() => {
    const huy = new AbortController()
    void tai(huy.signal)
    return () => huy.abort()
  }, [tai])

  const dongCua = (p: number) => (lo?.rows ?? []).filter((r) => r.page === p).map((r) => r.n)
  const conTrang = lo ? Array.from({ length: lo.pages }, (_, i) => i + 1).filter((p) => !lo.reviewedPages.includes(p) || !bang(dau, daLuu, dongCua(p))) : []
  /** Chạy một lời gọi; hỏng thì giữ nguyên màn, báo lỗi, 409 thì mời tải lại. */
  const lam = async <T,>(viec: Viec, goi: () => Promise<T>): Promise<T | undefined> => {
    setDang(viec); setLoi(null)
    try { return await goi() } catch (e) {
      setLoi({ chu: loiChu(e), viec, taiLai: e instanceof LoiLo && e.status === 409 && e.reason !== "thu-lai" })
    } finally { setDang(null) }
  }
  const xongTrang = () => lam("luu", async () => {
    if (!lo) return
    const ns = dongCua(trang)
    await goiLo([id, "pages", trang], { method: "PUT", than: { round: lo.round, flagged: ns.filter((n) => dau.has(n)), seen: ns.filter((n) => daLuu.has(n)) } })
    setDaLuu((s) => new Set([...[...s].filter((n) => !ns.includes(n)), ...ns.filter((n) => dau.has(n))]))
    setLo({ ...lo, reviewedPages: [...new Set([...lo.reviewedPages, trang])].sort((a, b) => a - b) })
    const con = conTrang.filter((p) => p !== trang)
    if (con.length) setTrang(con.find((p) => p > trang) ?? con[0])
    return true
  })
  const chot = () => lam("chot", async () => { await goiLo([id, "close"], { method: "POST", than: { round: lo?.round } }); await tai() })
  const soatLai = () => lam("lai", async () => { await goiLo([id, "recheck"], { method: "POST" }); await tai() })
  const duyet = () => lam("duyet", () => goiLo<{ written_fact: number; written_observed: number; skipped: unknown[] }>([id, "approve"], { method: "POST" }))
  const danh = useCallback((n: number) => setDau((s) => { const m = new Set(s); if (!m.delete(n)) m.add(n); return m }), [])
  return { lo, dau, trang, setTrang, conTrang, dang, loi, danh, tai: () => tai(), xongTrang, chot, soatLai, duyet }
}
export type SoatLoState = ReturnType<typeof useSoatLo>
