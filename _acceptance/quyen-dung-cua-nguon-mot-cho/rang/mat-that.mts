// mat-that.mts — BT11 E6: chạy mã của cây BT11_CAY trên bản chép dữ liệu thật, chỉ đọc. BT11_MAT chọn mặt: app | data-api | pipeline.
// Mọi kết nối của hai cây đứng trên CÙNG một ảnh chụp giao dịch (BT11_ANH) và cùng giờ (BT11_LUC thay now()), nên lệch chỉ có thể
// do mã. BT11_GIO=1: không ghim ảnh chụp, đo giờ câu của trang đầu, một lượt làm nóng rồi năm lượt.
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
const CAY = process.env.BT11_CAY!, MAT = process.env.BT11_MAT!, GIO = process.env.BT11_GIO === "1", LUC = process.env.BT11_LUC!;
process.env.MEDIA_PUBLIC_BASE_URL = "https://anh.bt11.test/thung/";
for (const k of ["DATA_API_KEYS", "LISTING_KEY_SECRET"]) delete process.env[k];
const nap = (p: string) => import(pathToFileURL(path.join(CAY, MAT, p)).href);
const GHIM = `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY; SET TRANSACTION SNAPSHOT '${process.env.BT11_ANH}'`;
const giu = (t: string) => t.replace(/\bnow\(\)/gi, `'${LUC}'::timestamptz`);
type Hoi = (t: string, v?: unknown[]) => Promise<{ rows: any[] }>;

async function doGio(ten: string, f: () => Promise<unknown>) {
  const so: number[] = [];
  for (let i = 0; i < 6; i++) { const t = performance.now(); await f(); if (i) so.push(performance.now() - t); }
  return { [ten]: so.sort((a, b) => a - b)[2] };
}
const lanh = (r: Response) => { if (r.status !== 200) throw new Error(`thoát ${r.status}`); return r.json(); };

let kq: unknown;
if (MAT === "app") {
  const { pool } = await nap("src/lib/db.ts");
  if (GIO) {
    const ds = await nap("src/app/api/v1/listings/route.ts");
    const goi = (kind: string) => async () => lanh(await ds.GET(new Request(`http://bt11.test/api/v1/listings?market=vn-hanoi&kind=${kind}`)));
    kq = { ...(await doGio("Bán", goi("sale"))), ...(await doGio("Cho thuê", goi("rent_lt"))) };
  } else {
    pool.on("connect", (c: { query: Hoi }) => { void c.query(GHIM); });
    const { VISIBLE } = await nap("src/lib/offers-public.ts");
    // Vế diện tích là mã giữ chỗ do truyVan thay lúc chạy; hai cây dùng cùng một chuỗi vì vòng này không đụng vế ấy.
    if (!VISIBLE.includes("__DIEN_TICH__")) throw new Error("VISIBLE không còn mã giữ chỗ diện tích");
    const dk = VISIBLE.replace("__DIEN_TICH__", "(o.area_m2 > 0 OR EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id = o.offer_id))");
    kq = { tin: (await pool.query(giu(`SELECT o.offer_id AS k, o.source AS s FROM sale_offers o WHERE ${dk} ORDER BY 1`))).rows.map((r: any) => [r.k, r.s]) };
  }
  await pool.end();
} else if (MAT === "data-api") {
  const { pool } = await nap("src/db/client.ts");
  const app = (await nap("src/app.ts")).default as { request: (d: string) => Promise<Response> };
  if (GIO) kq = await doGio("/v1/listings", async () => lanh(await app.request("/v1/listings")));
  else {
    pool.on("connect", (c: { query: Hoi }) => { void c.query(GHIM); });
    const goc: Hoi = pool.query.bind(pool);
    let trang = 0;
    // Route thật chạy trọn; chỉ hai chỗ đổi: trang đầu nới thành mọi dòng, và số lịch từng đêm (không thuộc phép so) trả rỗng.
    pool.query = ((t: string, v?: unknown[]) => {
      if (/FROM nights\b/.test(t)) return Promise.resolve({ rows: [] });
      if (/WITH t AS \(/.test(t)) { trang++; v = [...v!.slice(0, -2), 100_000_000, 0]; }
      return goc(giu(t), v);
    }) as Hoi;
    const { data } = (await lanh(await app.request("/v1/listings?limit=200"))) as { data: any[] };
    if (trang !== 1) throw new Error(`câu của trang chạy ${trang} lần, cần 1 — chỗ nới trang không khớp mã`);
    kq = { tin: data.map((x) => [x.listingKey, x.originatingSystemName, x.kind, x.media?.length ?? 0]) };
  }
  await pool.end();
} else {
  const pg = createRequire(path.join(CAY, "pipeline/package.json"))("pg");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  await c.query(GHIM);
  const goc: Hoi = c.query.bind(c);
  let tinAnh: any[] | null = null;
  c.query = ((t: string, v?: unknown[]) => {
    if (typeof t !== "string") return goc(t, v);
    // Câu chọn tin của lượt dựng: lấy kết quả rồi trả rỗng cho lượt, để nó không mở tệp ảnh, không gọi model, không ghi.
    if (/FROM sale_offers o\s+JOIN media m/.test(t)) return goc(giu(t), v).then((r) => { tinAnh = r.rows; return { ...r, rows: [] }; });
    return goc(giu(t), v);
  }) as Hoi;
  const { demMan } = await nap("lib/dien-tich-suy-ra.mjs");
  const { dungAnhCongKhai } = await nap("anh-cong-khai.mjs");
  const dem = await dungAnhCongKhai(c, { goc: CAY, model: "haiku", runId: "bt11", dich: { loai: "gia", day: async () => { throw new Error("không được đẩy"); } }, goiModel: async () => { throw new Error("không được gọi"); } });
  if (!tinAnh) throw new Error("lượt dựng không chạy câu chọn tin — chỗ chặn không khớp mã");
  kq = { dungAnh: [...new Map((tinAnh as any[]).map((r) => [r.offer_id, r.source]))], anh: (tinAnh as any[]).map((r) => [r.media_key, r.source]), demAnh: dem, dai: await demMan(c) };
  await c.end();
}
process.stdout.write(`KQ ${JSON.stringify(kq)}\n`);
