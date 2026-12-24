/**
 * PB43-AC-4 (so-nha-khong-ra-ngoai) — bốn đường của /v1/listings trả `streetName` đã bỏ số nhà, số ngõ; khoá khác không đổi.
 * Chạy trên DB thử có lược đồ thật:
 *   bash db/db-thu.sh oneinvest_suite_pb43_api --chay sh -c 'cd data-api && node --import tsx --test test/ten-duong-route.test.ts'
 * Thông điệp ghim: «PB43 API lộ số ở <đường>: tin <nhãn>».
 */
import assert from "node:assert/strict";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { after, before, test } from "node:test";

const tenDb = (process.env.DATABASE_URL ?? "").split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) throw new Error(`PB43 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
delete process.env.DATA_API_KEYS;
delete process.env.LISTING_KEY_SECRET;
process.env.NODE_ENV = "test";
const { pool } = await import("../src/db/client.js");
const { taoListingsRoute } = await import("../src/routes/listings.js");
const { SOURCE_HIDDEN } = await import("../src/contract/vocab.generated.js");
const { default: app } = await import("../src/app.js");

const HAT = String(process.pid).padStart(5, "0").slice(-5);
const TT = `vn-pb43${HAT}`, PH = `${TT}-phuong-1`;
/** Nhãn tin → [ô đường gốc, streetName viết trước]. Số 9745 không trùng số nào khác trong phần tử. */
const TIN: Record<string, [string, string | null]> = {
  "số nhà đầu ô": ["9745 Phan Thử", "Phan Thử"], "số nhà sau chữ": ["Số 9745 Đường Phan Thử", "Đường Phan Thử"],
  "cụm hẻm": ["Hẻm 9745 Phan Thử", "Hẻm Phan Thử"], "chỉ có số": ["9745", null], "3 Tháng 2": ["3 Tháng 2", "3 Tháng 2"],
};
const NHAN = Object.keys(TIN);
const ma = (n: string) => `pb43-${HAT}-${NHAN.indexOf(n)}`;
let nut = "";
const sql = (q: string, p: unknown[] = []) => pool.query(q, p) as Promise<{ rows: Record<string, any>[] }>;

before(async () => {
  await sql(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', 'PB43 Thị trường', 'vn'), ($2, $1, 'submarket', 'PB43 Phường', 'vn')`, [TT, PH]);
  nut = String((await sql(`INSERT INTO asset_nodes (node_type, name, slug) VALUES ('project', 'Dự án Thử PB43', $1) RETURNING id`, [`pb43-${HAT}`])).rows[0].id);
  for (const n of NHAN) {
    await sql(
      `INSERT INTO sale_offer_records (offer_id, kind, area_id, price_vnd, area_m2, price_perm2, bedrooms, bathrooms, confidence, first_seen, last_seen, n_reposts, source, property_type, offer_status, street_raw)
       VALUES ($1, 'sale', $2, 5000000000, 70, 71428571, 2, 2, 'high', '2026-12-01T00:00:00Z', now() - interval '1 day', 1, 'S06', 'apartment', 'active', $3)`, [ma(n), PH, TIN[n][0]]);
    await sql(
      `INSERT INTO offer_price_rank (offer_id, kind, property_type, thuoc, cap, nut, n, trung_vi, p20, hang_pct, duoi_trung_vi_pct, nhan, can_xac_minh, ly_do, run_id)
       VALUES ($1, 'sale', 'apartment', 'gia-m2', 'du_an', $2, 12, 80000000, 72000000, 10.0, 10.7, 'gia-tot', false, NULL, 'pb43-test')`, [ma(n), nut]);
  }
});
after(async () => {
  const ds = NHAN.map(ma);
  await sql(`DELETE FROM offer_price_rank WHERE offer_id = ANY($1)`, [ds]);
  await sql(`DELETE FROM sale_offer_records WHERE offer_id = ANY($1)`, [ds]);
  await sql(`DELETE FROM asset_nodes WHERE id::text = $1`, [nut]);
  await sql(`DELETE FROM areas WHERE id = ANY($1)`, [[PH, TT]]);
  await pool.end();
});

type Goi = (duong: string) => Promise<Response> | Response;
/** Năm tin qua bốn đường → «đường · tin» → phần tử. */
async function docBonDuong(goi: Goi): Promise<Map<string, Record<string, unknown>>> {
  const ra = new Map<string, Record<string, unknown>>();
  const than = async (duong: string) => {
    const res = await goi(duong);
    assert.equal(res.status, 200, `PB43 ${duong} trả ${res.status}`);
    return (await res.json()) as { data: any };
  };
  for (const [ten, qs] of [["danh sách", `?kind=sale&market=${TT}&limit=200`], ["căn giá tốt", `?minBelowMedianPct=0&market=${TT}&limit=200`], ["theo dự án", `?minBelowMedianPct=0&project=${nut}&limit=200`]]) {
    const { data } = await than(qs);
    for (const n of NHAN) ra.set(`${ten}: tin ${n}`, data.find((d: any) => d.listingKey === ma(n)));
  }
  for (const n of NHAN) ra.set(`chi tiết: tin ${n}`, (await than(`/${ma(n)}`)).data);
  return ra;
}
function soat(o: Map<string, Record<string, unknown>>): string[] {
  const loi: string[] = [];
  for (const [k, d] of o) {
    assert.ok(d, `PB43 thiếu phần tử ở ${k}`);
    if (!Object.is(d.streetName, TIN[k.split(": tin ")[1]][1])) loi.push(`PB43 API lộ số ở ${k}`);
  }
  return loi;
}

test("PB43-AC-4 streetName ở bốn đường của /v1/listings", async () => {
  const that = await docBonDuong((d) => app.request(`/v1/listings${d}`));
  assert.equal(that.size, 20);
  assert.deepEqual(soat(that), []);

  // Chiều đỏ và đối chứng khoá khác: route bản chép trả nguyên ô.
  const thuMuc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/routes");
  const goc = readFileSync(path.join(thuMuc, "listings.ts"), "utf8");
  const sua = goc.replace("tenDuong(r.duong as string | null)", "(r.duong as string | null) ?? null");
  assert.notEqual(sua, goc, "đột biến không áp được");
  const tep = path.join(thuMuc, `.pb43-mut-${process.pid}.ts`);
  writeFileSync(tep, sua);
  let nguyen: Map<string, Record<string, unknown>>;
  try {
    const r = (await import(pathToFileURL(tep).href)) as { taoListingsRoute: typeof taoListingsRoute };
    const con = r.taoListingsRoute(SOURCE_HIDDEN);
    nguyen = await docBonDuong((d) => con.request(d.startsWith("?") ? `/${d}` : d));
  } finally {
    unlinkSync(tep);
  }
  const loi = soat(nguyen);
  assert.equal(loi.length, 16, `bản trả nguyên ô phải đỏ ở bốn tin × bốn đường: ${loi.join("; ")}`);
  assert.ok(loi.includes("PB43 API lộ số ở danh sách: tin cụm hẻm"));
  for (const [k, d] of that) assert.deepEqual({ ...d, streetName: null }, { ...nguyen.get(k), streetName: null }, `PB43 khoá khác đổi ở ${k}`);
});
