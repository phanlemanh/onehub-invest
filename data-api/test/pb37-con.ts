/**
 * PB37 — tiến trình con của `khong-gian-upi.test.ts` (AC-4, E4): một bản chạy data-api trên đúng DB của `DATABASE_URL` (DB mẫu
 * dựng từ `db/schema.sql` + `seed.sql`), vì các route đọc pool mặc định của `src/db/client.ts` — một tiến trình chỉ trỏ một DB.
 *
 * Đầu vào: biến `PB37_CA` (JSON) — `duAn`: id mọi nút dự án của DB; `can`: danh sách `[mã nhà, khoá căn]` để gọi chi tiết căn.
 * Việc: với mỗi dự án đi trọn `GET /v1/properties?project=` (mọi trang — route bắt buộc lọc theo dự án), gọi chi tiết từng toà
 * danh sách trả về, rồi chi tiết từng căn được giao.
 * Đầu ra: một dòng `KQ <json>` — mỗi lời gọi `{ duong, status, than }`. Không tự chấm: bên cha quét bằng cùng bộ quét của ca chính.
 */
const ca = JSON.parse(process.env.PB37_CA ?? "{}") as { duAn?: number[]; can?: [string, string][] };

const { default: app } = await import("../src/app.js");
const { pool } = await import("../src/db/client.js");

const ra: { duong: string; status: number; than: any }[] = [];
async function goi(duong: string) {
  const res = await app.request(duong);
  const than = (await res.json()) as any;
  ra.push({ duong, status: res.status, than });
  return { status: res.status, than };
}

const toa: string[] = [];
for (const d of ca.duAn ?? []) {
  for (let offset = 0; offset < 10_000; offset += 50) {
    const r = await goi(`/v1/properties?project=${d}&limit=50&offset=${offset}`);
    for (const x of r.than.data ?? []) toa.push(String(x.universalPropertyId));
    if (r.status !== 200 || offset + 50 >= Number(r.than.meta?.total ?? 0)) break;
  }
}
for (const u of toa) await goi(`/v1/properties/${encodeURIComponent(u)}`);
for (const [u, k] of ca.can ?? []) await goi(`/v1/properties/${encodeURIComponent(u)}/units/${encodeURIComponent(k)}`);

await pool.end();
console.log(`KQ ${JSON.stringify(ra)}`);
