// api.mts — E6 (AC-5), chạy trong api.sh trên DB dùng một lần: gọi route thật /v1/properties/:upi/units/:unitKey trước và sau khi lệnh S16 thật rút số
// phòng ngủ giữ chỗ. DB route đọc là lược đồ chỉ có bảng chiếu, như cloud (data-api/test/ban-chieu-db.ts).
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const DA = join(import.meta.dirname, "../../../data-api");
const nap = (p: string) => import(pathToFileURL(join(DA, p)).href);
const pg = createRequire(join(DA, "package.json"))("pg");
delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";
const { datKhoaThu, dungDbBanChieu } = await nap("test/ban-chieu-db.ts");
const { CAN, TOA, cayBaCan, ghiS16 } = await nap("../pipeline/tests/giu-cho-cay.mjs");
const { BANG_PROPERTIES } = await nap("src/contract/ban-chieu.ts");
const URL_LENH = process.env.DATABASE_URL!;
datKhoaThu();
const urlGoc = process.env.DATABASE_URL!;

const c = new pg.Client({ connectionString: urlGoc });
await c.connect();
await cayBaCan(c);
ghiS16(URL_LENH, { truocVong: true });
const db = await dungDbBanChieu(BANG_PROPERTIES, urlGoc);
process.env.DATABASE_URL = db.url;
const { pool } = await nap("src/db/client.ts");
const { default: app } = await nap("src/app.ts");
const { xoaBoNhoProperty } = await nap("src/routes/properties.ts");

const NHA = { thap: TOA.thap, shop: TOA.cao, ho: TOA.cao };
async function doc() {
  xoaBoNhoProperty();
  const ra: Record<string, any> = {};
  for (const [k, toa] of Object.entries(NHA)) {
    const r = await app.request(`/v1/properties/${encodeURIComponent(`urn:vnre:upi:1:VN:VN-HN:${toa}`)}/units/${(CAN as any)[k]}`);
    const than: any = await r.json();
    assert.equal(r.status, 200, `${k}: ${JSON.stringify(than).slice(0, 200)}`);
    ra[k] = than.data;
  }
  return ra;
}
const pn = (x: Record<string, any>) => Object.fromEntries(Object.entries(x).map(([k, d]) => [k, d.bedroomsTotal]));
const khac = (x: Record<string, any>) => Object.fromEntries(Object.entries(x).map(([k, { bedroomsTotal: _, ...d }]) => [k, d]));
const chepLai = async () => { await c.query(`TRUNCATE ${db.schema}.registry_units; INSERT INTO ${db.schema}.registry_units SELECT * FROM public.v_chieu_units`); };
const MONG = { thap: null, shop: null, ho: 2 };
try {
  const truoc = await doc();
  assert.deepEqual(pn(truoc), { thap: 1, shop: 1, ho: 2 }, "tiền đề: API đang trả số giữ chỗ");
  assert.ok(Object.keys(khac(truoc).ho).length > 3, "phản hồi thiếu các trường khác để so");
  await chepLai();
  const chuaRut = pn(await doc());
  assert.throws(() => assert.deepEqual(chuaRut, MONG));
  assert.deepEqual(chuaRut, { thap: 1, shop: 1, ho: 2 }, "chiều đỏ lệch vì lý do khác số giữ chỗ còn sống");
  console.log(`chiều đỏ: chép lại bản chiếu mà không rút thì nhà thấp tầng vẫn ${chuaRut.thap}, phép so đỏ`);
  assert.equal(ghiS16(URL_LENH).giu_cho.tong.rut, 2);
  await chepLai();
  const sau = await doc();
  assert.deepEqual(pn(sau), MONG);
  assert.deepEqual(khac(sau), khac(truoc), "trường khác của căn đổi");
  console.log("api: bedroomsTotal nhà thấp tầng 1 → null, gian hàng 1 → null, căn hộ 2 → 2; mọi trường khác giữ nguyên");
} finally {
  await pool.end();
  await db.don();
  await c.end();
}
