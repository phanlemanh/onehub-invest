// jsdom-hinh.tsx — dựng thành phần có biểu đồ (Recharts) trong jsdom, cùng khuôn dong-chay-cloud.test.tsx: báo kích thước thật cho ResizeObserver để
// Recharts vẽ điểm, trục và nhãn. Nhập tệp này TRƯỚC mọi import động của app.
import type { ReactNode } from "react"
import { JSDOM } from "jsdom"

export const KHO = { width: 640, height: 200 }
const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://localhost:3461/ops/collections" })
const W = dom.window
Object.assign(globalThis, {
  window: W, self: W, document: W.document, HTMLElement: W.HTMLElement, SVGElement: W.SVGElement, Element: W.Element, Node: W.Node, IS_REACT_ACT_ENVIRONMENT: true,
  requestAnimationFrame: (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 0),
  cancelAnimationFrame: (id: number) => clearTimeout(id),
  getComputedStyle: W.getComputedStyle.bind(W),
  MutationObserver: W.MutationObserver,
  ResizeObserver: class {
    cb: ResizeObserverCallback
    constructor(cb: ResizeObserverCallback) { this.cb = cb }
    observe(el: Element) { this.cb([{ target: el, contentRect: KHO } as unknown as ResizeObserverEntry], this as unknown as ResizeObserver) }
    unobserve() {}
    disconnect() {}
  },
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
})
W.matchMedia = globalThis.matchMedia as typeof W.matchMedia
Object.defineProperty(globalThis, "navigator", { value: W.navigator, configurable: true })

let goc: { unmount: () => void } | null = null
/** Dựng lại từ đầu, trả gốc. */
export async function dung(node: ReactNode): Promise<HTMLElement> {
  const React = await import("react")
  Object.assign(globalThis, { React })
  const { createRoot } = await import("react-dom/client")
  const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime")
  const router = { refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} }
  await dongLai()
  document.body.innerHTML = "<div id=root></div>"
  const el = document.getElementById("root")!
  const root = createRoot(el)
  goc = root
  await React.act(async () => root.render(<AppRouterContext.Provider value={router as never}>{node}</AppRouterContext.Provider>))
  await lam(() => {})
  return el
}
export async function dongLai() {
  const React = await import("react")
  const r = goc
  goc = null
  if (r) await React.act(async () => r.unmount())
}
export async function lam(fn: () => void, choMs = 20) {
  const React = await import("react")
  await React.act(async () => { fn(); await new Promise((r) => setTimeout(r, choMs)) })
}
export const chu = (el: Element | null | undefined) => (el?.textContent ?? "").replace(/\s+/g, " ").trim()
