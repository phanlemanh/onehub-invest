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
import { execFileSync } from "node:child_process";

import { boQuaTrongSuiteChung } from "./helpers/suite-chung";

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
async function banChep(tu: string, thanh: string, them: [string, string][] = []) {
  let goc = readFileSync(join(import.meta.dirname, "../src/lib/deals.ts"), "utf8");
  for (const [a, b] of them) { assert.ok(goc.includes(a), `đột biến không áp được: ${a}`); goc = goc.replaceAll(a, b); }
  assert.ok(goc.includes(tu), `đột biến không áp được: ${tu}`);
  const lib = join(import.meta.dirname, "../src/lib");
  const nha = mkdtempSync(join(tmpdir(), "cg19-dot-bien-"));
  const tep = join(nha, "deals.ts");
  writeFileSync(tep, goc.replaceAll(tu, thanh).replace(/from "\.\/([\w./-]+)"/g, (_m, ten: string) => `from "${pathToFileURL(join(lib, `${ten}.ts`)).href}"`));
  return { mod: (await import(pathToFileURL(tep).href)) as typeof m.deals, don: () => rmSync(nha, { recursive: true, force: true }) };
}

/** Điểm cắt nhánh của CG19 (merge-base với main lúc làm hàng) — GHIM, không tính lại: sau khi nhánh vào main thì merge-base
 *  mới đã chứa câu mới và phép so «như trước» sẽ so câu mới với chính nó (phát hiện S4 vòng 1). */
const GOC_CG19 = "a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51";
/** Module lib/deals.ts ở điểm cắt nhánh — bản «trước» để so danh sách, so_tin, thứ tự, crumb. */
async function banTruoc() {
  const goc = execFileSync("git", ["show", `${GOC_CG19}:app/src/lib/deals.ts`], { cwd: import.meta.dirname, encoding: "utf8" });
  assert.ok(goc.includes("FROM property_offers po WHERE po.offer_id ="), "bản trước phải còn câu con cũ — sai sha gốc");
  const lib = join(import.meta.dirname, "../src/lib");
  const nha = mkdtempSync(join(tmpdir(), "cg19-truoc-"));
  const tep = join(nha, "deals.ts");
  writeFileSync(tep, goc.replace(/from "\.\/([\w./-]+)"/g, (_m, ten: string) => `from "${pathToFileURL(join(lib, `${ten}.ts`)).href}"`));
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
/**
 * Khoá căn kỳ vọng, tính độc lập bằng SQL viết riêng: căn có property_id nhỏ nhất, rồi mã nhóm tin cùng căn (GT19, cột 189), rồi chính mã
 * tin. Mã nhóm chỉ tính khi tin có nhãn trong bảng hạng: tin chỉ có «Giá tốt · suy ra» không mang nhóm nên vẫn là chính nó.
 */
async function khoaKyVong(): Promise<Map<string, string>> {
  const { rows } = await c.query(`SELECT o.offer_id, (SELECT min(property_id)::text FROM property_offers p WHERE p.offer_id = o.offer_id) AS pid,
      (SELECT h.same_home_group FROM offer_price_rank h WHERE h.offer_id = o.offer_id AND h.nhan IS NOT NULL) AS nhom
    FROM sale_offer_records o`);
  return new Map(rows.map((r) => [r.offer_id as string, (r.pid as string | null) ?? (r.nhom as string | null) ?? (r.offer_id as string)]));
}
/** So khoá căn của mọi tin trong ba tập (bán, bán kèm suy ra, thuê) và tập căn của cây vị trí với `ky`; lệch thì ném, nêu mã tin và hai khoá. */
async function kiemKhoa(d: typeof m.deals, ky: Map<string, string>) {
  for (const [kind, suyRa] of [["sale", false], ["sale", true], ["rent_lt", false]] as const) {
    const ds = d.dealsNheSql(suyRa ? { suyRa } : { cloud: true });
    const { rows } = await c.query(ds, [kind, 5, null, null, null]);
    assert.ok(rows.length > 0, `đối chứng: đọc nhẹ ${kind} có dòng`);
    const { rows: thuong } = await c.query(tinCua(ds), [kind, 5, null]);
    assert.ok(thuong.length > 0, `đối chứng: tập tin ${kind} có dòng`);
    for (const r of thuong) assert.equal(r.can_key, ky.get(r.offer_id), `CG19-AC-2 tin ${r.offer_id}: khoá kỳ vọng ${ky.get(r.offer_id)}, nhận ${r.can_key}`);
    // Cây vị trí: tập khoá căn bằng tập khoá kỳ vọng của các tin trong tập.
    const { rows: cay } = await c.query(d.dealsCaySql({ cloud: !suyRa, suyRa }), [kind, 5, null]);
    assert.deepEqual([...new Set(cay.map((r) => r.can_key))].sort(), [...new Set(thuong.map((r) => ky.get(r.offer_id)))].sort(), `CG19-AC-2 cây vị trí ${kind}: tập căn lệch`);
  }
}

// Job app của CI không có Postgres và không đặt DATABASE_URL (db-thu --chay chạy thẳng lệnh): bốn ca cần cụm DB bỏ qua có lý do.
// Lượt chấm và suite chạy qua db-thu (--chay-trong hay --chay) luôn có DATABASE_URL nên các ca vẫn chạy thật ở đó.
const KHONG_DB = process.env.DATABASE_URL ? false : "không có DATABASE_URL — ca cần cụm DB của lượt (db/db-thu.sh --chay-trong)";
const CO_DB = { skip: KHONG_DB };

let canMot: string;
before(async () => {
  if (KHONG_DB) return;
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

test("CG19-AC-1 khoá căn không quét property_offers theo từng tin (lược đồ không chỉ mục, giống cloud)", CO_DB, async () => {
  await c.query("BEGIN");
  try {
    await khongChiMuc();
    for (const [ten, sql, vals] of sauCau(m.deals)) {
      assert.deepEqual(loiKeHoach(await keHoach(sql, vals)), [], `CG19-AC-1 ${ten}: kế hoạch còn quét property_offers theo từng tin`);
    }
    // Đối chứng dương: câu con cũ dựng lại cho kế hoạch CÓ SubPlan đọc property_offers — bộ dò thấy được cái nó tìm.
    const cu = m.deals.dealsCaySql({ cloud: true }).replace(/WITH t0 AS \(([\s\S]*?)\n     \)\n     SELECT t0\.\*, coalesce\(pk\.pid, t0\.nhom, t0\.offer_id\) AS can_key\n     FROM t0\n     LEFT JOIN [\s\S]*?pk ON pk\.offer_id = t0\.offer_id/,
      (_x, trong: string) => trong.replace("kv.parent_id AS cha,\n", `kv.parent_id AS cha,\n              ${CAU_CON_CU("o")},\n`));
    assert.ok(cu.includes("FROM property_offers po WHERE po.offer_id = o.offer_id"), "đối chứng: không dựng lại được câu con cũ");
    assert.ok(loiKeHoach(await keHoach(cu, ["rent_lt", 5, null])).includes("SubPlan property_offers"), "đối chứng dương: câu con cũ phải có SubPlan property_offers");
  } finally { await c.query("ROLLBACK"); }
});

test("CG19-AC-1 phá thử: chèn lại câu con ở một chỗ thì ca đỏ gọi tên câu", CO_DB, async () => {
  const { mod, don } = await banChep("${COT_KHOA_CAN('h', 'h')}", CAU_CON_CU("h"));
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

test("CG19-AC-2 khoá căn từng tin đúng căn nhỏ nhất, mã nhóm cùng căn hay chính mã tin", CO_DB, async () => {
  const ky = await khoaKyVong();
  assert.equal(ky.get("s-0"), canMot, "đối chứng dương: tin gắn căn có khoá là căn của nó");
  assert.equal(ky.get("s-3"), "s-3", "đối chứng dương: tin chưa gắn căn có khoá là chính mã tin");
  await kiemKhoa(m.deals, ky);
});

test("CG19-AC-2 nhóm tin cùng căn (GT19): hai tin chung mã nhóm chung một khoá, tin suy ra vẫn là chính nó; ba chiều phá đỏ", CO_DB, async () => {
  await c.query("BEGIN");
  try {
    // s-2, s-3 có nhãn (ca crumb dưới cũng đòi), gỡ s-2 khỏi căn rồi cấy chung mã nhóm; sr-1 gỡ khỏi căn để thành tin suy ra đứng một mình.
    const [a, b] = ["s-2", "s-3"];
    await c.query(`DELETE FROM property_offers WHERE offer_id = ANY($1)`, [[a, "sr-1"]]);
    const { rowCount } = await c.query(`UPDATE offer_price_rank SET same_home_group = $1 WHERE offer_id = ANY($2) AND nhan IS NOT NULL`, [a, [a, b]]);
    assert.equal(rowCount, 2, "đối chứng: hai tin có nhãn và nhận mã nhóm");
    const ky = await khoaKyVong();
    assert.deepEqual([ky.get(a), ky.get(b), ky.get("sr-1")], [a, a, "sr-1"], "đối chứng: kỳ vọng viết trước của ba tin");
    await kiemKhoa(m.deals, ky);
    const { rows: ds } = await c.query(m.deals.dealsNheSql({ cloud: true }), ["sale", 5, null, null, null]);
    assert.deepEqual(ds.filter((r) => r.can_key === a).map((r) => Number(r.so_tin)), [2], "CG19-AC-2 nhóm hai tin: phải đúng một dòng, so_tin = 2");
    for (const id of [a, b]) assert.equal((await c.query(m.deals.khoaCanTinSql(), [id])).rows[0]?.can_key, a, `CG19-AC-2 crumb tin ${id}: khoá kỳ vọng ${a}`);
    // Phá 1: kỳ vọng hai nấc như trước GT19 → chính thước cũ phải lệch ở tin b, kể cả khi DB chỉ có fixture.
    await assert.rejects(kiemKhoa(m.deals, new Map(ky).set(b, b)), new RegExp(`CG19-AC-2 tin ${b}: khoá kỳ vọng ${b}, nhận ${a}`));
    // Phá 2: sản phẩm bỏ mã nhóm khỏi khoá. Phá 3: sản phẩm gán nhóm cho tin suy ra.
    for (const [tu, thanh, mong] of [
      ["coalesce(pk.pid, t0.nhom, t0.offer_id) AS can_key", "coalesce(pk.pid, t0.offer_id) AS can_key", "tin ([^ ]+): khoá kỳ vọng (?!\\1,)[^ ]+, nhận \\1"],
      ["NULL::text AS nhom", `'${a}'::text AS nhom`, `tin [^ ]+: khoá kỳ vọng [^ ]+, nhận ${a}`],
    ] as const) {
      const { mod, don } = await banChep(tu, thanh);
      try { await assert.rejects(kiemKhoa(mod, ky), new RegExp(`CG19-AC-2 ${mong}`)); } finally { don(); }
    }
  } finally { await c.query("ROLLBACK"); }
});

// Hai ca dưới giả định DB của lượt CHỈ có fixture (cụm dùng một lần, executor cg19_ac2). Bộ chung `npm test` chạy trên bản chép
// dữ liệu thật — số căn, thứ tự, mã tin lạ chen vào — nên bỏ qua ở đó và chạy riêng qua executor (hồ sơ app-test-chap-chon-e4b-sap).
const RIENG = { skip: KHONG_DB || boQuaTrongSuiteChung("cg19_ac2") };

test("CG19-AC-2 danh sách, số tin của căn và crumb trang một căn giống hệt bản trước và kỳ vọng viết trước", RIENG, async () => {
  const ky = await khoaKyVong();
  const { mod: truoc, don } = await banTruoc();
  try {
    for (const [kind, kindDb] of [["sale", "sale"], ["rent", "rent_lt"]] as const) {
      const tham: Parameters<typeof m.deals.getDealsTrang>[0] = { location: null, project: null, type: null, kind, tab: "all", page: 1, size: 100 };
      const moi = await qua(() => m.deals.getDealsTrang(tham));
      const cu = await qua(() => truoc.getDealsTrang(tham));
      assert.ok(moi && cu, `đối chứng: có bảng hạng ${kind}`);
      assert.ok(moi!.rows.length > 0, `đối chứng: danh sách ${kind} có dòng`);
      // Như trước: số căn, từng dòng (mã đại diện, so_tin, mọi trường) và thứ tự.
      assert.equal(moi!.trang.tong, cu!.trang.tong, `CG19-AC-2 số căn ${kind}: trước ${cu!.trang.tong}, nhận ${moi!.trang.tong}`);
      assert.deepEqual(moi!.rows.map((d) => [d.offerId, d.soTin]), cu!.rows.map((d) => [d.offerId, d.soTin]), `CG19-AC-2 thứ tự, mã đại diện, so_tin ${kind} lệch bản trước`);
      assert.deepEqual(moi!.rows, cu!.rows, `CG19-AC-2 dòng ${kind} lệch bản trước`);
      // Kỳ vọng viết trước: mỗi căn một dòng; số căn = số khoá căn của tin có nhãn trong khoảng.
      const canCuaDong = moi!.rows.map((d) => ky.get(d.offerId));
      assert.equal(new Set(canCuaDong).size, canCuaDong.length, `CG19-AC-2 ${kind}: hai dòng cùng một căn`);
      const { rows: coNhan } = await c.query(`SELECT offer_id FROM offer_price_rank WHERE kind = $1 AND nhan IS NOT NULL AND duoi_trung_vi_pct BETWEEN 5 AND 50
        UNION SELECT offer_id FROM offer_inferred_price_range WHERE kind = $1 AND nhan = 'gia-tot-suy-ra' AND duoi_trung_vi_pct BETWEEN 5 AND 50`, [kindDb]);
      assert.equal(moi!.trang.tong, new Set(coNhan.map((r) => ky.get(r.offer_id))).size, `CG19-AC-2 số căn ${kind} lệch số khoá căn của tin có nhãn`);
    }
    // Viết trước: s-1 và s-2 cùng MỘT căn → một dòng so_tin = 2; s-0 một căn riêng; s-3 chưa gắn căn → căn của chính nó.
    const ban = (await qua(() => m.deals.getDealsTrang({ location: null, project: null, type: null, kind: "sale", tab: "all", page: 1, size: 100 })))!;
    const dongCan = (id: string) => ban.rows.filter((d) => ky.get(d.offerId) === ky.get(id));
    assert.equal(dongCan("s-1").length, 1, "CG19-AC-2 căn s-1+s-2: phải đúng một dòng");
    assert.equal(dongCan("s-1")[0].soTin, 2, "CG19-AC-2 căn s-1+s-2: so_tin phải là 2");
    assert.equal(dongCan("s-0")[0]?.soTin, 1, "CG19-AC-2 căn của s-0: so_tin phải là 1");
    assert.equal(ky.get("s-3"), "s-3", "CG19-AC-2 s-3 chưa gắn căn: khoá là chính mã tin");
    // Crumb: mọi tin ca hứa đều có nhãn (không bỏ qua lặng) và trangCuaCan ra đúng {kind, page, can} như bản trước.
    const cheo = ["s-0", "s-1", "s-2", "s-3", "sr-1", "r-0", "r-1"];
    for (const id of cheo) {
      const tMoi = await qua(() => m.deals.trangCuaCan(id));
      const tCu = await qua(() => truoc.trangCuaCan(id));
      assert.ok(tMoi, `CG19-AC-2 crumb ${id}: tin không có nhãn hay không tìm thấy căn — fixture phải cho tin này có nhãn`);
      assert.deepEqual(tMoi, tCu, `CG19-AC-2 crumb ${id}: {kind, page, can} lệch bản trước`);
      assert.equal(ky.get(tMoi!.can), ky.get(id), `CG19-AC-2 crumb ${id}: về căn ${ky.get(tMoi!.can)}, kỳ vọng ${ky.get(id)}`);
      assert.equal(tMoi!.kind, id.startsWith("r-") ? "rent" : "sale", `CG19-AC-2 crumb ${id}: kind`);
    }
  } finally { don(); }
});

test("CG19-AC-2 tin gắn hai căn (lược đồ giống cloud, không ràng buộc 098): khoá là căn nhỏ nhất; đột biến min→max đỏ", CO_DB, async () => {
  // Cả hai lối gom khoá căn: NOI_KHOA_CAN (theo bảng) và NOI_KHOA_CAN_TAP (theo tập tin của đọc nhẹ).
  const MIN = "min(property_id)::text AS pid FROM property_offers GROUP BY offer_id";
  const MIN_TAP = "min(po.property_id)::text AS pid FROM property_offers po";
  const { mod: dotBien, don } = await banChep(MIN, MIN.replace("min(", "max("), [[MIN_TAP, MIN_TAP.replace("min(", "max(")]]);
  await c.query("BEGIN");
  try {
    await khongChiMuc(); // gỡ cả UNIQUE (offer_id) của 098 — cloud chép bảng không mang ràng buộc này
    const { rows: tap } = await c.query(tinCua(m.deals.dealsNheSql({ cloud: true })), ["sale", 5, null]);
    const tin = tap.find((r) => r.can_key === r.offer_id && /^s-\d+$/.test(r.offer_id))?.offer_id as string | undefined;
    assert.ok(tin, "đối chứng: fixture có tin bán có nhãn chưa gắn căn");
    const p1 = String(await m.fx.can(c, [tin]));
    const p2 = String(await m.fx.can(c, [tin]));
    assert.notEqual(p1, p2, "đối chứng: hai căn khác nhau");
    const ky = (await khoaKyVong()).get(tin)!;
    assert.equal(ky, String(Math.min(Number(p1), Number(p2))), "đối chứng: SQL viết riêng lấy căn nhỏ nhất (bigserial, so số)");
    const khoaCua = async (d: typeof m.deals) =>
      (await c.query(tinCua(d.dealsNheSql({ cloud: true })), ["sale", 5, null])).rows.find((r) => r.offer_id === tin)?.can_key;
    assert.equal(await khoaCua(m.deals), ky, `CG19-AC-2 tin ${tin} gắn hai căn: khoá kỳ vọng ${ky}`);
    const { rows: mot } = await c.query(m.deals.khoaCanTinSql(), [tin]);
    assert.equal(mot[0]?.can_key, ky, `CG19-AC-2 crumb tin ${tin} gắn hai căn: khoá kỳ vọng ${ky}`);
    // Chiều đỏ: đột biến lấy căn lớn nhất → thước thấy lệch.
    const sai = await khoaCua(dotBien);
    assert.notEqual(sai, ky, "phá thử: đột biến min→max phải làm khoá lệch");
    assert.throws(() => assert.equal(sai, ky, `CG19-AC-2 tin ${tin}: khoá kỳ vọng ${ky}, nhận ${sai}`), /CG19-AC-2 tin s-\d+: khoá kỳ vọng \d+, nhận \d+/);
  } finally { await c.query("ROLLBACK"); don(); }
});

test("CG19-AC-2 phá thử: bỏ nhánh «tin chưa gắn căn» thì ca đỏ, nêu mã tin và khoá nhận", RIENG, async () => {
  const { mod, don } = await banChep("coalesce(pk.pid, t0.nhom, t0.offer_id) AS can_key", "pk.pid AS can_key");
  try {
    const ky = await khoaKyVong();
    const { rows } = await c.query(tinCua(mod.dealsNheSql({ cloud: true })), ["sale", 5, null]);
    const sai = rows.filter((r) => r.can_key !== ky.get(r.offer_id));
    assert.ok(sai.length > 0, "phá thử: thước không thấy tin chưa gắn căn mất khoá");
    assert.throws(() => { for (const r of rows) assert.equal(r.can_key, ky.get(r.offer_id), `CG19-AC-2 tin ${r.offer_id}: khoá kỳ vọng ${ky.get(r.offer_id)}, nhận ${r.can_key}`); },
      /CG19-AC-2 tin s-\d+: khoá kỳ vọng s-\d+, nhận null/);
  } finally { don(); }
});
