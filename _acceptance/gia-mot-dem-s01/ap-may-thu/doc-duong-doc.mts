// doc-duong-doc.mts — HT76 E6: đọc giá qua ĐƯỜNG ĐỌC THẬT, không viết lại câu truy vấn: hàm `getKpis`, `getListingDetail` của app và
// route `/v1/listings/:listingKey` của data-api (app Hono dựng trong tiến trình, chế độ mở như test của data-api).
//   cd app && DATABASE_URL=… node --import tsx ../_acceptance/gia-mot-dem-s01/ap-may-thu/doc-duong-doc.mts <căn 2 đêm> <căn 1 đêm>
// In một dòng JSON: ADR hai thị trường, giá mỗi căn ở app và data-api, tần suất giá của data-api.
process.env.NODE_ENV = "test";
delete process.env.VERCEL;
delete process.env.DATA_API_KEYS;
delete process.env.DATA_API_AUTH;
delete process.env.LISTING_KEY_SECRET;

const [id2, id1] = process.argv.slice(2);
if (!id2 || !id1 || !process.env.DATABASE_URL) {
  console.error("dùng: DATABASE_URL=… doc-duong-doc.mts <căn 2 đêm> <căn 1 đêm>");
  process.exit(2);
}

const queries = await import("../../../app/src/lib/queries.ts");
const { pool: poolApp } = await import("../../../app/src/lib/db.ts");
const { default: api } = await import("../../../data-api/src/app.ts");
const { pool: poolApi } = await import("../../../data-api/src/db/client.ts");
const { listingKeySecret } = await import("../../../data-api/src/lib/listing-key.ts");

const kq: { thi_truong: Record<string, number | null>; can: Record<string, unknown> } = { thi_truong: {}, can: {} };
try {
  for (const m of ["vn-hanoi", "vn-hcmc"]) kq.thi_truong[m] = (await queries.getKpis(m)).adr;
  for (const id of [id2, id1]) {
    const chiTiet = await queries.getListingDetail(id);
    // khoá tin thuê ngắn hạn: cùng biểu thức KHOA_NGAN_HAN của route (HMAC 'S01|' || id, 16 ký tự hex đầu)
    const { rows } = await poolApi.query(
      "SELECT substr(encode(hmac('S01|' || $1::text, $2::text, 'sha256'), 'hex'), 1, 16) AS k",
      [id, listingKeySecret()],
    );
    const res = await api.request(`/v1/listings/${rows[0].k}`);
    const body = (await res.json()) as { data?: { leaseAmount?: number | null; leaseAmountFrequency?: string | null } };
    kq.can[id] = {
      app: chiTiet?.priceListed ?? null,
      api: body.data?.leaseAmount ?? null,
      tan_suat: body.data?.leaseAmountFrequency ?? null,
      trang_thai: res.status,
    };
  }
} finally {
  await poolApp.end();
  await poolApi.end();
}
console.log(JSON.stringify(kq));
