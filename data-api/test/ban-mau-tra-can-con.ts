/**
 * DN4 — tiến trình con của `ban-mau-tra-can.test.ts`: một bản chạy data-api trên đúng DB của `DATABASE_URL` (DB mẫu dựng từ
 * `db/schema.sql` + `seed.sql`, KHÔNG đặt GUC khoá), gọi `/v1/properties/lookup` cho từng bộ ba trong `DN4_TRA` (JSON
 * `[project, building, unitNumber][]`). Đầu ra một dòng `KQ <json>` — mỗi lời gọi `{ status, total, code }`. Không tự chấm.
 */
const tra = JSON.parse(process.env.DN4_TRA ?? "[]") as [string, string, string][];
const { default: app } = await import("../src/app.js");
const { pool } = await import("../src/db/client.js");
const ra: { status: number; total: number | null; code: string | null }[] = [];
for (const [p, b, u] of tra) {
  const res = await app.request(`/v1/properties/lookup?${new URLSearchParams({ project: p, building: b, unitNumber: u })}`);
  const than = (await res.json()) as any;
  ra.push({ status: res.status, total: than.meta?.total ?? null, code: than.error?.code ?? null });
}
await pool.end();
console.log(`KQ ${JSON.stringify(ra)}`);
