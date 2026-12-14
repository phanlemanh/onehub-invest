/**
 * PB38 — tiến trình con của `ban-mau.test.ts`. Nạp app mặc định của `src/app.ts`, đúng thứ lối vào Vercel `api/[...route].ts`
 * bọc bằng `hono/vercel` — không qua rào khởi động của `src/index.ts` (trên Vercel không có rào ấy).
 *
 * `PB38_CHE_DO=phuc-vu`: nghe HTTP ở `PORT` (đóng vai bản chạy trên Vercel), in `Listening`.
 * `PB38_CHE_DO=dem`: `PB38_GOI` = JSON `{ p, khoa }[]`; bọc pool của `src/db/client.ts` TRƯỚC khi nạp app, gọi `app.fetch` từng
 *   đường, in một dòng `KQ <json>` — mỗi lời gọi `{ status, ma, soCauDuLieu }`, `soCauDuLieu` = số câu có tên một bảng dữ liệu.
 */
import { serve } from "@hono/node-server";

const BANG_DU_LIEU = /\b(areas|listings|sale_offers|properties|market_metrics)\b/;
const cheDo = process.env.PB38_CHE_DO;

if (cheDo === "phuc-vu") {
  const { default: app } = await import("../src/app.js");
  serve({ fetch: app.fetch, port: Number(process.env.PORT), hostname: "127.0.0.1" }, (info) => {
    console.log(`Listening on http://127.0.0.1:${info.port}`);
  });
} else if (cheDo === "dem") {
  const { pool } = await import("../src/db/client.js");
  let soCau = 0;
  const queryGoc = pool.query.bind(pool);
  const connectGoc = pool.connect.bind(pool);
  const demCau = (q: unknown) => {
    const s = typeof q === "string" ? q : String((q as { text?: string })?.text ?? "");
    if (BANG_DU_LIEU.test(s)) soCau += 1;
  };
  (pool as any).query = (...a: unknown[]) => {
    demCau(a[0]);
    return (queryGoc as any)(...a);
  };
  // Câu đi qua client mượn từ pool cũng phải đếm: bọc query của client trả về.
  (pool as any).connect = async (...a: unknown[]) => {
    const c = await (connectGoc as any)(...a);
    if (c && !c.__pb38) {
      const q = c.query.bind(c);
      c.query = (...b: unknown[]) => {
        demCau(b[0]);
        return q(...b);
      };
      c.__pb38 = true;
    }
    return c;
  };
  const { default: app } = await import("../src/app.js");
  const goi = JSON.parse(process.env.PB38_GOI ?? "[]") as { p: string; khoa: string }[];
  const kq: { status: number; ma: string | null; soCauDuLieu: number }[] = [];
  for (const g of goi) {
    const c0 = soCau;
    const r = await app.fetch(new Request(`http://ban-mau${g.p}`, { headers: { authorization: `Bearer ${g.khoa}` } }));
    let ma: string | null = null;
    try {
      ma = ((await r.json()) as { error?: { code?: string } })?.error?.code ?? null;
    } catch {
      ma = null;
    }
    kq.push({ status: r.status, ma, soCauDuLieu: soCau - c0 });
  }
  console.log(`KQ ${JSON.stringify(kq)}`);
  await pool.end();
  process.exit(0);
} else {
  console.error("PB38 ban-mau-con: PB38_CHE_DO phải là phuc-vu hoặc dem");
  process.exit(2);
}
