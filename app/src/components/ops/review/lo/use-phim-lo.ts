"use client"

import { useEffect, useRef } from "react"

/**
 * Phím của màn soát lô: J, K (hay mũi tên) đổi dòng, S đánh Sai dòng đang đứng, Enter xong trang. Đứng trên nút hay liên kết thì Enter là của nút ấy. Không bắt
 * phím khi có hộp thoại, khi đang gõ chữ, hay khi kèm ⌘/Ctrl/Alt.
 */
export function usePhimLo(bat: boolean, h: { danh: (n: number) => void; xongTrang: () => void; khoaTrang: number }) {
  const ref = useRef(h)
  useEffect(() => { ref.current = h })
  useEffect(() => {
    if (!bat) return
    const cac = () => [...document.querySelectorAll<HTMLElement>("[data-lo-soat] [data-lo-dong]")]
    const dung = () => cac().find((x) => x.closest("tr")?.contains(document.activeElement)) ?? null
    const nghe = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || document.querySelector("[role=dialog], [role=alertdialog]")) return
      const t = e.target instanceof HTMLElement ? e.target : null
      if (t?.isContentEditable || (t && ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return
      const phim = e.key.toLowerCase(), ds = cac(), i = ds.indexOf(dung()!)
      if (phim === "j" || e.key === "ArrowDown" || phim === "k" || e.key === "ArrowUp") {
        e.preventDefault()
        const ke = phim === "j" || e.key === "ArrowDown" ? Math.min(i + 1, ds.length - 1) : Math.max(i - 1, 0)
        ds[ke]?.focus()
        ds[ke]?.scrollIntoView({ block: "nearest" })
      } else if (phim === "s" && !e.repeat && i >= 0) {
        e.preventDefault()
        ref.current.danh(Number(ds[i].dataset.loDong))
      } else if (e.key === "Enter" && !e.repeat && !t?.closest("button, a")) {
        e.preventDefault()
        ref.current.xongTrang()
      }
    }
    window.addEventListener("keydown", nghe)
    return () => window.removeEventListener("keydown", nghe)
  }, [bat])
}
