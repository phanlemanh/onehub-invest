// Trình duyệt giả cho màn «Theo lô» (NB5): cài jsdom vào globalThis, vẽ cây React thật, thay `fetch`. `go()` trả globalThis về như cũ, nên ca DB cùng tệp
// không thấy `window`. Khuôn: ops-duyet-phim-va-loi-ghi.test.tsx.
import assert from "node:assert/strict"
import type { ReactNode } from "react"
import { JSDOM } from "jsdom"

export type TraLoi = { ma: number; than?: unknown }
export type Goi1 = { method: string; duong: string[]; than: unknown }
const GOC = "/api/v1/ops/review/batches"

export async function dungDom(tra: (g: Goi1) => Promise<TraLoi> | TraLoi) {
  const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://localhost:3463/ops/review?category=fill&view=batches", pretendToBeVisual: true })
  const w = dom.window as unknown as Record<string, unknown> & typeof dom.window
  const G = globalThis as unknown as Record<string, unknown>
  const cu = new Map<string, PropertyDescriptor | undefined>()
  const dat = (k: string, v: unknown) => {
    if (!cu.has(k)) cu.set(k, Object.getOwnPropertyDescriptor(G, k))
    Object.defineProperty(G, k, { value: v, configurable: true, writable: true })
  }
  const goi: Goi1[] = []
  const ra = { refresh: 0, cuonKhung: 0 }
  for (const [k, v] of Object.entries({
    window: w, self: w, document: w.document, navigator: w.navigator, HTMLElement: w.HTMLElement, Element: w.Element, Node: w.Node, MutationObserver: w.MutationObserver,
    IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 0), cancelAnimationFrame: (i: number) => clearTimeout(i),
    getComputedStyle: w.getComputedStyle.bind(w), ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
  })) dat(k, v)
  for (const k of Object.getOwnPropertyNames(w)) if (/^(HTML|SVG)\w*Element$|^(KeyboardEvent|MouseEvent|PointerEvent|FocusEvent)$/.test(k) && !(k in G)) dat(k, w[k])
  Object.assign(w, { matchMedia: G.matchMedia, requestAnimationFrame: G.requestAnimationFrame, cancelAnimationFrame: G.cancelAnimationFrame })
  w.HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) { if (this.dataset.loKhung !== undefined) ra.cuonKhung++ }
  ;(w.Element.prototype as unknown as { getAnimations: () => unknown[] }).getAnimations = () => []
  const imCu = console.error
  console.error = (...a: unknown[]) => void (/not wrapped in act|Not implemented|suspended resource/.test(String(a[0])) || imCu(...a))
  dat("fetch", async (url: string, init?: RequestInit) => {
    assert.ok(String(url).startsWith(GOC), `màn gọi đường lạ: ${url}`)
    const g = { method: init?.method ?? "GET", duong: String(url).slice(GOC.length).split("/").filter(Boolean).map(decodeURIComponent), than: init?.body ? JSON.parse(String(init.body)) : undefined }
    goi.push(g)
    const r = await tra(g)
    return { ok: r.ma < 400, status: r.ma, json: async () => r.than }
  })
  const React = await import("react")
  dat("React", React)
  const { createRoot } = await import("react-dom/client")
  const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime")
  const ROUTER = { refresh: () => void ra.refresh++, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} }
  let root: ReturnType<typeof createRoot> | null = null
  const act = (fn: () => unknown = () => {}) => React.act(async () => { await fn(); await new Promise((r) => setTimeout(r, 20)) })
  /** Chờ tới khi điều kiện đúng (màn gọi DB thật nên mất nhiều nhịp). */
  const cho = async (dk: () => unknown, ten: string) => {
    for (let i = 0; i < 400; i++) { if (dk()) return; await act() }
    assert.fail(`chờ quá lâu: ${ten}\n${document.body.textContent?.slice(0, 600)}`)
  }
  const q = (s: string) => document.querySelector<HTMLElement>(s)
  const nut = (chu: string) => [...document.querySelectorAll<HTMLElement>("button, [role=tab]")].findLast((b) => b.textContent?.trim() === chu) ?? null
  const bam = async (x: HTMLElement | string | null) => {
    const el = typeof x === "string" ? nut(x) : x
    assert.ok(el, `không thấy nút ${typeof x === "string" ? x : ""}\n${document.body.textContent?.slice(0, 400)}`)
    await act(() => el.click())
  }
  const phim = (key: string) => act(() => (document.activeElement ?? document.body).dispatchEvent(new w.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })))
  const go1 = async () => { if (root) { const r = root; root = null; await React.act(async () => r.unmount()) } }
  return {
    goi, ra, act, cho, q, nut, bam, phim,
    chu: () => document.body.textContent ?? "",
    ve: async (cay: ReactNode) => {
      await go1()
      document.body.innerHTML = "<div id=root></div>"
      root = createRoot(document.getElementById("root")!)
      await act(() => root!.render(<AppRouterContext.Provider value={ROUTER as never}>{cay}</AppRouterContext.Provider>))
    },
    go: async () => {
      await go1()
      await new Promise((r) => setTimeout(r, 30))
      console.error = imCu
      for (const [k, d] of cu) if (d) Object.defineProperty(G, k, d); else delete G[k]
      dom.window.close()
    },
  }
}
export type Dom = Awaited<ReturnType<typeof dungDom>>
