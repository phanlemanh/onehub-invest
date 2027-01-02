// DOM giả (jsdom) cho ca thử bấm trên trang thật. Phải là import ĐẦU TIÊN của tệp thử: react-dom và Base UI xem có `window`
// hay không ngay lúc nạp, đặt sau thì ô nhập không báo đổi và hộp thoại không mở.
import { JSDOM } from "jsdom"

export const dom = new JSDOM("<!doctype html><body></body>", { url: "http://localhost:3460/ops/sources" })
const w = dom.window

class Rong {
  observe() {}
  unobserve() {}
  disconnect() {}
}
const toanCuc: Record<string, unknown> = {
  window: w,
  self: w,
  getComputedStyle: w.getComputedStyle.bind(w),
  // setImmediate, không phải setTimeout: ca thử đặt đồng hồ giả cho setTimeout.
  requestAnimationFrame: (cb: FrameRequestCallback) => {
    setImmediate(() => cb(0))
    return 0
  },
  cancelAnimationFrame: () => {},
  ResizeObserver: Rong,
}
for (const k of ["document", "navigator", "HTMLElement", "Element", "Node", "MutationObserver", "NodeFilter", "ShadowRoot"] as const) toanCuc[k] = w[k]
for (const [k, value] of Object.entries(toanCuc)) Object.defineProperty(globalThis, k, { value, configurable: true, writable: true })

w.HTMLElement.prototype.scrollIntoView = () => {}
;(w.Element.prototype as unknown as { getAnimations: () => unknown[] }).getAnimations = () => []
Object.defineProperty(w, "matchMedia", {
  value: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
})
