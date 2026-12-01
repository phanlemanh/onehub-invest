// deals-cloud-tai-cham.test.tsx — hồ sơ CG19 (_acceptance/deals-cloud-tai-cham). Chạy trên cụm PostGIS DÙNG MỘT LẦN dựng từ
// db/migrations của nhánh (db/db-thu.sh … --chay-trong), DATABASE_URL trỏ thẳng vào cụm đó — không chạm DB chung :5433.
// Tin dựng bằng fixture CG10/CG16 (bên ghi thật của sale_offer_records, field_assertions), hạng do chính xepHangGia ghi, căn qua
// property_offers. Khoá căn kỳ vọng tính bằng SQL viết riêng trong tệp này. Số là số bịa; không tên nguồn thật.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import pg from "pg";

const ngoai = (rel: string) => import(pathToFileURL(join(import.meta.dirname, rel)).href);
const nap = async () => ({
  fx: await ngoai("../../pipeline/scripts/gia-tot-du-an-fixture.itest.mjs"),
  fx16: await ngoai("../../pipeline/scripts/khoang-gia-suy-ra-fixture.itest.mjs"),
  xep: (await ngoai("../../pipeline/xep-hang-gia.mjs")).xepHangGia as (c: pg.Client, o?: object) => Promise<unknown>,
  deals: await import("../src/lib/deals"),
  pool: (await import("../src/lib/db")).pool,
});
let m: Awaited<ReturnType<typeof nap>>;
let c: pg.Client;
const M = 1_000_000;

let quaSau = 0;
let quaGoc: typeof m.pool.query | null = null;
async function qua<T>(fn: () => Promise<T>): Promise<T> {
  if (quaSau++ === 0) {
    quaGoc = m.pool.query;
    m.pool.query = ((...a: unknown[]) => (c.query as (...x: unknown[]) => unknown)(...a)) as typeof m.pool.query;
  }
  try { return await fn(); } finally { if (--quaSau === 0) m.pool.query = quaGoc!; }
}

/** Bản chép lib/deals.ts thay đúng một đoạn (đột biến); trả module của bản chép. */
async function banChep(tu: string, thanh: string) {
  const goc = readFileSync(join(import.meta.dirname, "../src/lib/deals.ts"), "utf8");
  assert.ok(goc.includes(tu), `đột biến không áp được: ${tu}`);
  const lib = join(import.meta.dirname, "../src/lib");
  const nha = mkdtempSync(join(tmpdir(), "cg19-dot-bien-"));
  const tep = join(nha, "deals.ts");
  writeFileSync(tep, goc.replaceAll(tu, thanh).replace(/from "\.\/([\w./-]+)"/g, (_m, ten: string) => `from "${pathToFileURL(join(lib, `${ten}.ts`)).href}"`));
  return { mod: (await import(pathToFileURL(tep).href)) as typeof m.deals, don: () => rmSync(nha, { recursive: true, force: true }) };
}

/** Câu con cũ (trước CG19), nguyên văn — đối chứng dương cho bộ dò SubPlan. */
const CAU_CON_CU = (a: string) => `coalesce((SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = ${a}.offer_id), ${a}.offer_id) AS can_key`;

type Nut = Record<string, unknown> & { Plans?: Nut[] };
/** Lỗi của một kế hoạch: nút SubPlan/InitPlan có đọc property_offers, hoặc property_offers không nằm dưới một nút Aggregate duy nhất. */
function loiKeHoach(goc: Nut): string[] {
  const loi: string[] = [];
  const doc = (n: Nut): boolean => n["Relation Name"] === "property_offers" || (n.Plans ?? []).some(doc);
  const lan: { trongGom: boolean }[] = [];
  const duyet = (n: Nut, trongGom: boolean) => {
    const rel = String(n["Parent Relationship"] ?? "");
    if ((rel === "SubPlan" || rel === "InitPlan" || n["Subplan Name"]) && doc(n)) loi.push("SubPlan property_offers");
    if (n["Relation Name"] === "property_offers") lan.push({ trongGom });
    for (const k of n.Plans ?? []) duyet(k, trongGom || n["Node Type"] === "Aggregate");
  };
  duyet(goc, false);
  if (lan.length !== 1) loi.push(`property_offers xuất hiện ${lan.length} lần`);
  else if (!lan[0].trongGom) loi.push("property_offers không nằm dưới nút Aggregate");
  return loi;
}
/**
 * Lược đồ giống cloud (pipeline/sync-cloud.mjs chép sale_offers, sellers thành BẢNG; không chỉ mục nào trên
 * property_offers(offer_id)): đổi hai view thành bảng chép, gỡ chỉ mục 027 và ràng buộc duy nhất 098. Chỉ trong giao dịch ROLLBACK.
 */
async function khongChiMuc() {
  await c.query("ALTER VIEW sellers RENAME TO sellers_view_tam");
  await c.query("CREATE TABLE sellers AS SELECT * FROM sellers_view_tam");
  await c.query("ALTER VIEW sale_offers RENAME TO sale_offers_view_tam");
  await c.query("CREATE TABLE sale_offers AS SELECT * FROM sale_offers_view_tam");
  await c.query("ALTER TABLE property_offers DROP CONSTRAINT property_offers_offer_id_key");
  await c.query("DROP INDEX property_offers_offer_idx");
  const { rows } = await c.query(`SELECT indexdef FROM pg_indexes WHERE tablename = 'property_offers' AND indexdef ~ '\\(offer_id\\)'`);
  assert.deepEqual(rows, [], "đối chứng: còn chỉ mục bắt đầu bằng offer_id");
}
async function keHoach(sql: string, vals: unknown[]): Promise<Nut> {
  const { rows } = await c.query(`EXPLAIN (FORMAT JSON) ${sql}`, vals);
  return rows[0]["QUERY PLAN"][0].Plan;
}
/** Sáu câu dùng khoá căn, kèm tham số mặc định của trang — ma trận viết trước. */
function sauCau(d: typeof m.deals): [string, string, unknown[]][] {
  return [
    ["dealsNheSql", d.dealsNheSql({ cloud: true }), ["sale", 5, null, null, null]],
    ["dealsNheSql-suyRa", d.dealsNheSql({ suyRa: true }), ["sale", 5, null, null, null]],
    ["dealsCaySql", d.dealsCaySql({ cloud: true }), ["rent_lt", 5, null]],
    ["dealsSql-coBang", d.dealsSql({ cloud: true, coBang: true }), [5, 30]],
    ["khoaCanTinSql", d.khoaCanTinSql(), ["s-1"]],
    ["khoaCanTinSuyRaSql", d.khoaCanTinSuyRaSql(), ["sr-1"]],
  ];
}

/** Tập tin (trước gộp căn) của bước đọc nhẹ: rút CTE `tin` của câu, trả (offer_id, can_key). */
const tinCua = (ds: string) => `WITH tin AS (${ds.slice(ds.indexOf("WITH tin AS (") + 13, ds.indexOf("\n     ), dem AS ("))}) SELECT offer_id, can_key FROM tin`;
/** Khoá căn kỳ vọng, tính độc lập: căn có property_id nhỏ nhất, tin chưa gắn căn thì chính mã tin. */
async function khoaKyVong(): Promise<Map<string, string>> {
  const { rows } = await c.query(`SELECT o.offer_id, (SELECT min(property_id)::text FROM property_offers p WHERE p.offer_id = o.offer_id) AS pid FROM sale_offer_records o`);
  return new Map(rows.map((r) => [r.offer_id as string, (r.pid as string | null) ?? (r.offer_id as string)]));
}

let canMot: string;
before(async () => {
  m = await nap();
  c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  for (const bang of ["offer_inferred_price_range", "property_offers_offer_idx", "offer_project"]) {
    const { rows } = await c.query(`SELECT to_regclass($1) AS t`, [bang]);
    assert.ok(rows[0].t, `cụm không dựng từ migration của nhánh: thiếu ${bang}`);
  }
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ('cg10-tinh', NULL, 'market', 'Tỉnh thử', 'vn')`);
  for (const w of ["a1", "a2", "a3", "a4", "a5"]) await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, 'cg10-tinh', 'submarket', $1, 'vn')`, [`cg10-${w}`]);
  const d = await m.fx.duAn(c, { ten: "Khu thử CG19" });
  // Bán: 12 tin một dự án, giá/m² tăng dần — các tin rẻ có nhãn.
  for (let i = 0; i < 12; i++) await m.fx.tin(c, { id: `s-${i}`, duAn: d, m2: 60, pn: 2, perm2: (30 + 2 * i) * M });
  // Thuê: 12 tin cùng dự án.
  for (let i = 0; i < 12; i++) await m.fx.tin(c, { id: `r-${i}`, kind: "rent_lt", duAn: d, m2: 60, pn: 2, perm2: (150 + 10 * i) * 1000 });
  // Tin s-0 gắn một căn; gắn căn thứ hai phải bị lược đồ từ chối (UNIQUE (offer_id), migration 098) — ca «tin gắn hai căn» của
  // AC-2 không tồn tại được, khoá căn = property_id duy nhất của tin.
  canMot = String(await m.fx.can(c, ["s-0"]));
  await assert.rejects(m.fx.can(c, ["s-0"]), /property_offers_offer_id_key/, "lược đồ phải từ chối tin gắn hai căn (098)");
  // s-1, s-2 cùng một căn; r-0 một căn; mọi tin khác chưa gắn căn.
  await m.fx.can(c, ["s-1", "s-2"]);
  await m.fx.can(c, ["r-0"]);
  // «Giá tốt · suy ra» (CG16): mẫu kiểm ngược đủ để công tắc bật, cộng một tin bán thiếu m² đạt ngưỡng.
  const dk = await m.fx16.mauKiemNguoc(c, { gan: 30, dung: 30, ma: "cg19" });
  await m.fx16.tinSuyRaTrongMau(c, dk, "sr-1");
  await m.fx.can(c, ["sr-1"]);
  await m.xep(c, { log: () => {} });
  const { rows } = await c.query(`SELECT count(*)::int AS n FROM offer_inferred_price_range WHERE offer_id = 'sr-1' AND nhan = 'gia-tot-suy-ra'`);
  assert.equal(rows[0].n, 1, "đối chứng: fixture phải có tin sr-1 mang «Giá tốt · suy ra»");
});
after(async () => { await c?.end().catch(() => {}); await m?.pool.end().catch(() => {}); });

test("CG19-AC-1 khoá căn không quét property_offers theo từng tin (lược đồ không chỉ mục, giống cloud)", async () => {
  await c.query("BEGIN");
  try {
    await khongChiMuc();
    for (const [ten, sql, vals] of sauCau(m.deals)) {
      assert.deepEqual(loiKeHoach(await keHoach(sql, vals)), [], `CG19-AC-1 ${ten}: kế hoạch còn quét property_offers theo từng tin`);
    }
    // Đối chứng dương: câu con cũ dựng lại cho kế hoạch CÓ SubPlan đọc property_offers — bộ dò thấy được cái nó tìm.
    const cu = m.deals.dealsCaySql({ cloud: true }).replace(/WITH t0 AS \(([\s\S]*?)\n     \)\n     SELECT t0\.\*, coalesce\(pk\.pid, t0\.offer_id\) AS can_key\n     FROM t0\n     LEFT JOIN [\s\S]*?pk ON pk\.offer_id = t0\.offer_id/,
      (_x, trong: string) => trong.replace("kv.parent_id AS cha\n", `kv.parent_id AS cha,\n              ${CAU_CON_CU("o")}\n`));
    assert.ok(cu.includes("FROM property_offers po WHERE po.offer_id = o.offer_id"), "đối chứng: không dựng lại được câu con cũ");
    assert.ok(loiKeHoach(await keHoach(cu, ["rent_lt", 5, null])).includes("SubPlan property_offers"), "đối chứng dương: câu con cũ phải có SubPlan property_offers");
  } finally { await c.query("ROLLBACK"); }
});

test("CG19-AC-1 phá thử: chèn lại câu con ở một chỗ thì ca đỏ gọi tên câu", async () => {
  const { mod, don } = await banChep("${COT_KHOA_CAN('h')}", CAU_CON_CU("h"));
  try {
    await c.query("BEGIN");
    try {
      await khongChiMuc();
      const lech = [];
      for (const [ten, sql, vals] of sauCau(mod)) if (loiKeHoach(await keHoach(sql, vals)).some((x) => x === "SubPlan property_offers" || /xuất hiện 2 lần/.test(x))) lech.push(ten);
      assert.deepEqual(lech, ["khoaCanTinSql"], "phá thử: đúng câu khoaCanTinSql phải bị gọi tên");
    } finally { await c.query("ROLLBACK"); }
  } finally { don(); }
});

test("CG19-AC-2 khoá căn từng tin đúng căn nhỏ nhất hay chính mã tin", async () => {
  const ky = await khoaKyVong();
  assert.equal(ky.get("s-0"), canMot, "đối chứng dương: tin gắn căn có khoá là căn của nó");
  assert.equal(ky.get("s-3"), "s-3", "đối chứng dương: tin chưa gắn căn có khoá là chính mã tin");
  for (const [kind, ds] of [["sale", m.deals.dealsNheSql({ cloud: true })], ["sale", m.deals.dealsNheSql({ suyRa: true })], ["rent_lt", m.deals.dealsNheSql({ cloud: true })]] as const) {
    const { rows } = await c.query(ds, [kind, 5, null, null, null]);
    assert.ok(rows.length > 0, `đối chứng: đọc nhẹ ${kind} có dòng`);
    const { rows: thuong } = await c.query(tinCua(ds), [kind, 5, null]);
    assert.ok(thuong.length > 0, `đối chứng: tập tin ${kind} có dòng`);
    for (const r of thuong) assert.equal(r.can_key, ky.get(r.offer_id), `CG19-AC-2 tin ${r.offer_id}: khoá kỳ vọng ${ky.get(r.offer_id)}, nhận ${r.can_key}`);
    // Cây vị trí: tập khoá căn bằng tập khoá kỳ vọng của các tin trong tập.
    const { rows: cay } = await c.query(m.deals.dealsCaySql({ cloud: !ds.includes("UNION ALL"), suyRa: ds.includes("UNION ALL") }), [kind, 5, null]);
    assert.deepEqual([...new Set(cay.map((r) => r.can_key))].sort(), [...new Set(thuong.map((r) => ky.get(r.offer_id)))].sort(), `CG19-AC-2 cây vị trí ${kind}: tập căn lệch`);
  }
});

test("CG19-AC-2 danh sách, số tin của căn và crumb trang một căn đúng kỳ vọng viết trước", async () => {
  const ky = await khoaKyVong();
  const ban = await qua(() => m.deals.getDealsTrang({ location: null, project: null, type: null, kind: "sale", tab: "all", page: 1, size: 100 }));
  assert.ok(ban, "đối chứng: có bảng hạng");
  // Căn s-1 + s-2 là MỘT dòng, so_tin = 2 (khi cả hai đều có nhãn); tin s-0 đứng một căn riêng.
  const { rows: coNhan } = await c.query(`SELECT offer_id FROM offer_price_rank WHERE kind = 'sale' AND nhan IS NOT NULL AND duoi_trung_vi_pct BETWEEN 5 AND 50
    UNION SELECT offer_id FROM offer_inferred_price_range WHERE kind = 'sale' AND nhan = 'gia-tot-suy-ra' AND duoi_trung_vi_pct BETWEEN 5 AND 50`);
  const canKy = new Set(coNhan.map((r) => ky.get(r.offer_id)));
  assert.equal(ban!.trang.tong, canKy.size, `CG19-AC-2 số căn Bán: kỳ vọng ${canKy.size}, nhận ${ban!.trang.tong}`);
  const canCuaDong = ban!.rows.map((d) => ky.get(d.offerId));
  assert.equal(new Set(canCuaDong).size, canCuaDong.length, "CG19-AC-2 hai dòng cùng một căn");
  for (const id of ["s-0", "s-1", "sr-1"]) {
    if (!coNhan.some((r) => r.offer_id === id)) continue;
    const t = await qua(() => m.deals.trangCuaCan(id));
    assert.ok(t, `CG19-AC-2 crumb ${id}: không tìm thấy căn`);
    assert.equal(ky.get(t!.can), ky.get(id), `CG19-AC-2 crumb ${id}: về căn ${ky.get(t!.can)}, kỳ vọng ${ky.get(id)}`);
  }
});

test("CG19-AC-2 phá thử: bỏ nhánh «tin chưa gắn căn» thì ca đỏ, nêu mã tin và khoá nhận", async () => {
  const { mod, don } = await banChep("coalesce(pk.pid, t0.offer_id) AS can_key", "pk.pid AS can_key");
  try {
    const ky = await khoaKyVong();
    const { rows } = await c.query(tinCua(mod.dealsNheSql({ cloud: true })), ["sale", 5, null]);
    const sai = rows.filter((r) => r.can_key !== ky.get(r.offer_id));
    assert.ok(sai.length > 0, "phá thử: thước không thấy tin chưa gắn căn mất khoá");
    assert.throws(() => { for (const r of rows) assert.equal(r.can_key, ky.get(r.offer_id), `CG19-AC-2 tin ${r.offer_id}: khoá kỳ vọng ${ky.get(r.offer_id)}, nhận ${r.can_key}`); },
      /CG19-AC-2 tin s-\d+: khoá kỳ vọng s-\d+, nhận null/);
  } finally { don(); }
});
