// tran-chung-db.ts — HT87: test nào để bộ gọi thật gửi tới máy chủ giả thì gọi hàm này trước. Bộ gọi xin tiền ở DB, nên DB của lượt phải có
// bảng ai_spend và chưa có tiền nào (bản chép DB máy thu mang theo tiền thật của ngày ấy).
import pg from "pg";
// @ts-expect-error — mô-đun .mjs của pipeline, không có kiểu
import { apNeuThieu183 } from "../../../pipeline/lib/ap-183-neu-thieu.mjs";

export async function chuanBiTran(url: string | undefined = process.env.DATABASE_URL): Promise<void> {
  const ten = url ? new URL(url).pathname.slice(1) : "";
  if (!/^oneinvest_suite_/.test(ten)) throw new Error(`chuanBiTran: cần DB của riêng lượt (chạy qua db/db-thu.sh --chay), DATABASE_URL trỏ «${ten || "trống"}»`);
  await apNeuThieu183(url);
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    await c.query("DELETE FROM ai_spend");
  } finally {
    await c.end();
  }
}
