// trang-that.ts — mở layout rồi trang Ops THẬT ngoài máy chủ Next, với cookie phiên thật: getSessionUser đọc cookies() của Next và tra
// phiên trong DB như lúc chạy. Không thay getSessionUser, không chép trang.
// Next đòi globalThis.AsyncLocalStorage lúc nạp (máy chủ Next tự đặt) → đặt trước rồi mới nạp Next, không import tĩnh.
import { AsyncLocalStorage } from "node:async_hooks"

;(globalThis as { AsyncLocalStorage?: unknown }).AsyncLocalStorage ??= AsyncLocalStorage

/** 200 trang trả về cây · 404 notFound() · «đăng nhập» redirect sang /login · lỗi khác thì ném. */
export async function moTrang(duong: string, cookie: string | undefined, dung: (() => Promise<unknown>)[]): Promise<200 | 404 | "đăng nhập"> {
  const { workAsyncStorage } = await import("next/dist/server/app-render/work-async-storage.external")
  const { workUnitAsyncStorage } = await import("next/dist/server/app-render/work-unit-async-storage.external")
  const { RequestCookies } = await import("next/dist/server/web/spec-extension/cookies")
  const cookies = new RequestCookies(new Headers(cookie ? { cookie } : {}))
  const viec = { route: duong, page: duong, forceStatic: false, dynamicShouldError: false } as never
  const yeuCau = { type: "request", phase: "render", cookies, mutableCookies: cookies, headers: new Headers(), url: { pathname: duong, search: "" } } as never
  try {
    await workAsyncStorage.run(viec, () => workUnitAsyncStorage.run(yeuCau, async () => { for (const f of dung) await f() }))
    return 200
  } catch (e) {
    const d = String((e as { digest?: string }).digest ?? "")
    if (d.startsWith("NEXT_HTTP_ERROR_FALLBACK;404")) return 404
    if (d.startsWith("NEXT_REDIRECT") && d.includes("/login")) return "đăng nhập"
    throw e
  }
}
