// HT94: ở `next dev`, React theo dõi mọi promise của lượt dựng trang rồi gửi GIÁ TRỊ của chúng xuống trình duyệt qua kênh gỡ lỗi
// (WebSocket /_next/hmr), nên tên nguồn thật đọc từ DB đi theo dù màn chỉ hiện mã. React bật việc theo dõi bằng một lời gọi
// `async_hooks.createHook` lúc nạp; tệp này thay riêng lời gọi ấy bằng bản rỗng. Cái giá: React DevTools mất phần «trang này đang chờ gì».
// Nhận dạng dựa vào mã bên trong React của Next 16.4.6; nâng Next mà trượt thì ca HT94-AC-4 (tests/giau-ten-tho-dev.test.tsx) đỏ.
import asyncHooks from "node:async_hooks"

type Hook = { enable: () => Hook; disable: () => Hook }
type AsyncHooks = { createHook: (callbacks: { init?: unknown }) => Hook }

/** Tên bảng việc đang chờ trong hàm `init` của React; không thư viện nào khác của app dùng tên này. */
const DAU_REACT = "pendingOperations"

export function chanKenhGoLoi(
  hooks: AsyncHooks = asyncHooks as unknown as AsyncHooks,
  ghi: (dong: string) => void = (dong) => void process.stderr.write(dong),
) {
  const goc = hooks.createHook
  hooks.createHook = (callbacks) => {
    if (!String(callbacks?.init).includes(DAU_REACT)) return goc.call(hooks, callbacks)
    ghi("[ten-nguon] đã chặn kênh gỡ lỗi của React: kết quả câu đọc không xuống trình duyệt\n")
    const rong: Hook = { enable: () => rong, disable: () => rong }
    return rong
  }
}
