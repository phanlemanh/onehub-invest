// deals-so-can-cloud.test.tsx — hồ sơ huong-view-noi-that (CG12): hai câu đếm số căn cạnh lựa chọn không quét property_offers theo từng tin
// trên lược đồ giống cloud (không chỉ mục, sale_offers và sellers là bảng) — lỗi CG19 từng làm trang chờ 60–100 giây. Cụm PostGIS dùng
// một lần dựng từ migration của nhánh. Chiều đỏ: chép lại câu con cũ vào tập tin thì ca gọi tên câu. Số bịa, không tên nguồn thật.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import pg from "pg";

import { boQuaTrongSuiteChung } from "./helpers/suite-chung";

const ngoai = (rel: string) => import(pathToFileURL(join(import.meta.dirname, rel)).href);
const BO = { skip: (process.env.DATABASE_URL ? false : "không có DATABASE_URL — ca cần cụm DB của lượt (db/db-thu.sh --chay-trong)") || boQuaTrongSuiteChung("hvn_so_can") };
type D = typeof import("../src/lib/deals");
let c: pg.Client, deals: D, pool: typeof import("../src/lib/db").pool;
before(async () => {
  if (BO.skip) return;
  deals = await import("../src/lib/deals");
  pool = (await import("../src/lib/db")).pool;
  const fx = await ngoai("../../pipeline/scripts/gia-tot-du-an-fixture.itest.mjs");
  const xep = (await ngoai("../../pipeline/xep-hang-gia.mjs")).xepHangGia as (k: pg.Client, o?: object) => Promise<unknown>;
  c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ('vn-hvc-t', NULL, 'market', 'Tỉnh thử', 'vn'), ('vn-hvc-a', 'vn-hvc-t', 'submarket', 'a', 'vn')`);
  for (let i = 0; i < 40; i++) {
    await fx.tin(c, { id: `sc-${i}`, phuong: "vn-hvc-a", m2: 60, perm2: Math.round((40 + 0.3 * i) * 1e6) });
    await c.query(`UPDATE sale_offer_records SET direction_faces = 'east', "view" = ARRAY['lake','river'], furnished = 'noi_that_day_du', documents_available = 'so_hong_rieng' WHERE offer_id = $1`, [`sc-${i}`]);
  }
  for (let i = 0; i < 40; i += 2) await fx.can(c, [`sc-${i}`, `sc-${i + 1}`]);
  await xep(c, { log: () => {} });
});
after(async () => { await c?.end().catch(() => {}); await pool?.end().catch(() => {}); });

type Nut = Record<string, unknown> & { Plans?: Nut[] };
/**
 * Lỗi của một kế hoạch: SubPlan đọc property_offers, property_offers xuất hiện khác một lần, và khi `xetLap` thì bị quét hơn một lượt.
 * Lượt quét chỉ xét khi bảng đã có thống kê: bảng mới chép chưa ANALYZE thì bộ lập kế hoạch ước 1 dòng và lặp theo tin, kể cả câu danh
 * sách đã có trên main (đo 03/12: `dealsNheSql`, `dealsCaySql` cũng 8 lượt). Trên bản chép dữ liệu thật: 1 lượt, có hay không thống kê.
 */
function loiKeHoach(goc: Nut, xetLap: boolean): string[] {
  const loi: string[] = [];
  const co = (n: Nut): boolean => n["Relation Name"] === "property_offers" || (n.Plans ?? []).some(co);
  let lan = 0;
  const duyet = (n: Nut) => {
    const rel = String(n["Parent Relationship"] ?? "");
    // Bảng trung gian (CTE) hiện ở kế hoạch như InitPlan tên «CTE …», dựng một lần — không phải câu con theo từng tin. Câu con thật nằm
    // trong CTE vẫn bị thấy vì hàm đi tiếp xuống dưới; chiều đỏ ở dưới giữ điều đó.
    const laCte = rel === "InitPlan" && String(n["Subplan Name"] ?? "").startsWith("CTE ");
    if ((rel === "SubPlan" || rel === "InitPlan" || n["Subplan Name"]) && !laCte && co(n)) loi.push("SubPlan property_offers");
    if (n["Relation Name"] === "property_offers") { lan++; if (xetLap && Number(n["Actual Loops"] ?? 1) > 1) loi.push(`property_offers quét ${n["Actual Loops"]} lượt`); }
    (n.Plans ?? []).forEach(duyet);
  };
  duyet(goc);
  if (lan !== 1) loi.push(`property_offers xuất hiện ${lan} lần`);
  return loi;
}
/** Như cloud: sale_offers, sellers là bảng chép, property_offers không chỉ mục theo tin. Chỉ trong giao dịch ROLLBACK. */
async function giongCloud() {
  for (const t of ["sellers", "sale_offers"]) { await c.query(`ALTER VIEW ${t} RENAME TO ${t}_view_tam`); await c.query(`CREATE TABLE ${t} AS SELECT * FROM ${t}_view_tam`); }
  await c.query("ALTER TABLE property_offers DROP CONSTRAINT property_offers_offer_id_key");
  await c.query("DROP INDEX property_offers_offer_idx");
  const { rows } = await c.query(`SELECT 1 FROM pg_indexes WHERE tablename = 'property_offers' AND indexdef ~ '\\(offer_id\\)'`);
  assert.equal(rows.length, 0, "đối chứng: còn chỉ mục theo offer_id");
}
const THAM = ["sale", 5, null, null, null, null, null, null, null];
const CAU = (d: D): [string, string][] => [
  ["dealsSoCanSql", d.dealsSoCanSql({ cloud: true })], ["dealsSoCanSql-suyRa", d.dealsSoCanSql({ suyRa: true })],
  ["dealsSoCanTabSql", d.dealsSoCanTabSql({ cloud: true })], ["dealsSoCanTabSql-suyRa", d.dealsSoCanTabSql({ suyRa: true })],
];
async function loiCua(d: D): Promise<Record<string, string[]>> {
  const ra: Record<string, string[]> = {};
  await c.query("BEGIN");
  try {
    await giongCloud();
    for (const xetLap of [false, true]) {
      if (xetLap) await c.query("ANALYZE");
      for (const [ten, sql] of CAU(d)) {
        const { rows } = await c.query(`EXPLAIN (ANALYZE, FORMAT JSON) ${sql}`, THAM);
        const loi = loiKeHoach(rows[0]["QUERY PLAN"][0].Plan, xetLap);
        if (loi.length) ra[ten] = [...new Set([...(ra[ten] ?? []), ...loi])];
      }
    }
  } finally { await c.query("ROLLBACK"); }
  return ra;
}

test("HVN-SO-2 hai câu đếm số căn đọc property_offers đúng một lượt trên lược đồ giống cloud", BO, async () => {
  const { rows } = await c.query(deals.dealsSoCanSql({ cloud: true }), THAM);
  assert.ok(rows.length >= 4, `thước mù: chỉ ${rows.length} dòng số căn`);
  assert.deepEqual(await loiCua(deals), {}, "HVN-SO-2: câu quét property_offers theo từng tin");
});

test("HVN-SO-2 chiều đỏ: chép lại câu con cũ vào tập tin thì cả bốn câu bị gọi tên", BO, async () => {
  const goc = readFileSync(join(import.meta.dirname, "../src/lib/deals.ts"), "utf8");
  const tu = "SELECT t0.*, coalesce(pk.pid, t0.nhom, t0.offer_id) AS can_key";
  assert.ok(goc.includes(tu), `đột biến không áp được: ${tu}`);
  const cu = "SELECT t0.*, coalesce((SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = t0.offer_id), t0.offer_id) AS can_key";
  const lib = join(import.meta.dirname, "../src/lib"), nha = mkdtempSync(join(tmpdir(), "hvc-dot-bien-")), tep = join(nha, "deals.ts");
  writeFileSync(tep, goc.replace(tu, cu).replace(/from "\.\/([\w./-]+)"/g, (_m, t: string) => `from "${pathToFileURL(join(lib, `${t}.ts`)).href}"`));
  try {
    const loi = await loiCua(await import(pathToFileURL(tep).href));
    assert.deepEqual(Object.keys(loi), CAU(deals).map(([t]) => t), JSON.stringify(loi));
    for (const l of Object.values(loi)) assert.ok(l.includes("SubPlan property_offers"), JSON.stringify(loi));
  } finally { rmSync(nha, { recursive: true, force: true }); }
});
