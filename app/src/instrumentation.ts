/** Next gọi một lần khi máy chủ khởi động, trước khi nạp React. Bản sản xuất không làm gì. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "development") {
    const { chanKenhGoLoi } = await import("./instrumentation-node")
    chanKenhGoLoi()
  }
}
