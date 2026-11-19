// khoang-gia-m2-suy-ra.test.tsx — hồ sơ khoang-gia-m2-suy-ra (CG16): danh sách theo trang có tin «Giá tốt · suy ra» (AC-5), cloud thiếu
// bảng, bảng rỗng, nhãn tắt, lỗi đọc khác (AC-7), chữ của khoảng (AC-6, AC-8 phần chữ). DB thử trắng dựng từ db/migrations của nhánh;
// bảng hạng và bảng khoảng do chính bước chấm xepHangGia ghi — không chèn tay vào bảng mới. Kỳ vọng tính độc lập bằng SQL viết riêng.
// Ca chữ thuần (không DB) chạy không cần dựng DB: DB chỉ dựng khi ca đầu tiên cần.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type pg from "pg";

import {
  cauSuyRa, chuDaiSuyRa, chuKhoangGiaM2, chuNhanTat, NHAN_HANG, type ThamSoDeal,
} from "../src/lib/deals-chi-tiet";

const ngoai = (rel: string) => import(pathToFileURL(join(import.meta.dirname, rel)).href);
process.env.DATABASE_URL ??= "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_cg16_khong_dung";
const M = 1_000_000;
const TS = (p: Partial<ThamSoDeal> = {}): ThamSoDeal => ({ location: null, project: null, type: null, kind: "sale", tab: "all", page: 1, size: 15, ...p });

// ---------- chữ thuần ----------
test("CG16-AC-8 chữ: nhãn, khoảng, dải, câu chứng minh, nhãn tắt", () => {
  assert.equal(NHAN_HANG["gia-tot-suy-ra"], "Giá tốt · suy ra");
  assert.equal(chuKhoangGiaM2({ low: 45 * M, high: 60 * M }), "45–60 tr/m² · suy ra");
  assert.equal(chuKhoangGiaM2({ low: 187_500, high: 300_000 }), "188–300 nghìn/m² · suy ra");
  assert.equal(chuDaiSuyRa({ areaP10: 68.2, areaP90: 91.6, areaN: 40, bedrooms: 2 }), "≈ 68–92 m² · suy ra · dự án × 2 PN, 40 căn");
  assert.equal(cauSuyRa({ nhan: "gia-tot-suy-ra" }), "Kể cả khi căn rộng nhất trong dải, giá/m² vẫn trong 20% thấp nhất của dự án");
  assert.equal(cauSuyRa({ nhan: null }), null, "tin không nhãn không có câu chứng minh");
  assert.equal(chuNhanTat({ doDungPct: 87 }), "Nhãn suy ra đang tắt: kiểm ngược 87% < 90%");
  assert.equal(chuNhanTat({ doDungPct: 89.4 }), "Nhãn suy ra đang tắt: kiểm ngược 89,4% < 90%");
});

// ---------- DB: dựng một lần ----------
type Nap = {
  fx: Record<string, (...a: never[]) => Promise<unknown>> & { M: number };
  xep: (c: pg.Client, o?: object) => Promise<unknown>;
  deals: typeof import("../src/lib/deals");
  pool: typeof import("../src/lib/db").pool;
};
let m: Nap;
let c: pg.Client;
let P = 0;
let san: Promise<void> | null = null;
/** Căn mang nhãn suy ra (kỳ vọng viết tay): 8 tin, hai dải khác tỉ lệ p90/p10 để thứ tự theo đầu rẻ khác theo đầu đắt. */
const SUY_RA = ["s-a-0", "s-a-1", "s-a-2", "s-a-3", "s-b-0", "s-b-1", "s-b-2", "s-b-3"];
const KHONG_NHAN = ["s-x-0", "s-x-1", "s-x-2"];

async function chuanBi() {
  san ??= (async () => {
    m = {
      fx: await ngoai("../../pipeline/scripts/gia-tot-du-an-fixture.itest.mjs"),
      xep: (await ngoai("../../pipeline/xep-hang-gia.mjs")).xepHangGia,
      deals: await import("../src/lib/deals"),
      pool: (await import("../src/lib/db")).pool,
    } as Nap;
    const fx = m.fx as unknown as Record<string, (...a: unknown[]) => Promise<unknown>> & { A: (w: string) => string };
    await fx.dungMau();
    c = (await fx.dbCa()) as pg.Client;
    const tin = (o: object) => fx.tin(c, o);
    P = (await fx.duAn(c, { ten: "Khu thử CG16" })) as number;
    const a2 = fx.A("a2");
    // Nhóm A (2PN, dải p10 = 60, p90 = 80): 31 tin 40 tr/m² (3 tin cũ 60 ngày — ngoài danh sách nhưng vẫn trong mẫu kiểm ngược),
    // 2 tin 25 tr/m² (58% dưới trung vị: có nhãn, ngoài trần 50%), 40 tin đệm 60 tr/m² (10 tin 80 m²) → cùng h-that 74 tin,
    // p20 = 40 (vị trí 14,6), trung vị 60 (vị trí 36,5).
    for (let i = 0; i < 31; i++) await tin({ id: `a-${String(i).padStart(2, "0")}`, duAn: P, m2: 60, pn: 2, perm2: 40 * M, cu: i < 3 });
    for (let i = 0; i < 2; i++) await tin({ id: `a-re-${i}`, duAn: P, m2: 60, pn: 2, perm2: 25 * M });
    for (let i = 0; i < 40; i++) await tin({ id: `a-f-${i}`, duAn: P, m2: i < 10 ? 80 : 60, pn: 2, perm2: 60 * M });
    // Nhóm B (3PN, dải p10 = 90, p90 = 180): 10 tin, 4 tin 40 tr/m² đều cũ (không lên danh sách).
    const m2B = [90, 90, 100, 110, 120, 130, 140, 150, 180, 180];
    for (let i = 0; i < 10; i++) await tin({ id: `b-${i}`, duAn: P, m2: m2B[i], pn: 3, perm2: (i < 4 ? 40 : 60) * M, cu: i < 4 });
    // Tin bán thiếu m² có nhãn: A đầu đắt 39,2/39,4/39,6/39,8 tr/m²; B 39,1/39,3/39,5/39,7 (một nửa ở phường a2).
    for (const [i, h] of [39.2, 39.4, 39.6, 39.8].entries()) await tin({ id: `s-a-${i}`, duAn: P, pn: 2, gia: Math.round(h * 60 * M), phuong: i % 2 ? a2 : undefined });
    for (const [i, h] of [39.1, 39.3, 39.5, 39.7].entries()) await tin({ id: `s-b-${i}`, duAn: P, pn: 3, gia: Math.round(h * 90 * M), phuong: i % 2 ? a2 : undefined });
    // Không nhãn: đầu đắt trên p20.
    await tin({ id: "s-x-0", duAn: P, pn: 2, gia: 41 * 60 * M });
    await tin({ id: "s-x-1", duAn: P, pn: 2, gia: 42 * 60 * M });
    await tin({ id: "s-x-2", duAn: P, pn: 3, gia: 41 * 90 * M });
    // Một căn hai tin: tin m² thật có hạng (thấy trước) và tin thiếu m² có nhãn (thấy sau) — căn đứng ở phần hạng thật.
    await tin({ id: "h-that", duAn: P, m2: 60, pn: 2, perm2: 40 * M });
    await tin({ id: "h-suy", duAn: P, pn: 2, gia: Math.round(39.9 * 60 * M) });
    await fx.can(c, ["h-that", "h-suy"]);
    // Đủ mục để tin hạng thật vào «Đủ để gọi»: SĐT, đường, ảnh, chữ bài.
    await c.query(`UPDATE sale_offer_records SET seller_phone = '+84900000016', street_raw = 'Đường thử', block_raw = 'Toà thử'`);
    await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('cg16-snap', 'vn', 'cg16-thu', '{}'::jsonb) ON CONFLICT DO NOTHING`);
    await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, group_name) SELECT p, 'cg16-snap', 'Chữ bài thử', 'Nhóm thử' FROM sale_offer_records r CROSS JOIN LATERAL unnest(r.post_ids) p`);
    await c.query(`INSERT INTO media (media_key, resource_record_key, originating_system_name, originating_system_resource_record_key, media_url, media_order)
      SELECT md5(offer_id), offer_id, 'S03', offer_id, 'https://anh.thu/' || offer_id, 1 FROM sale_offer_records`);
    await m.xep(c, { log: () => {} });
  })();
  await san;
}

async function qua<T>(fn: () => Promise<T>): Promise<T> {
  const goc = m.pool.query;
  m.pool.query = ((...a: unknown[]) => (c.query as (...x: unknown[]) => unknown)(...a)) as typeof m.pool.query;
  try { return await fn(); } finally { m.pool.query = goc; }
}
type Deals = typeof import("../src/lib/deals");
/** Chép lib/deals.ts, thay đúng một đoạn, nạp bản chép. */
async function banDotBien(tu: string, thanh: string): Promise<{ lib: Deals; don: () => void }> {
  const goc = readFileSync(join(import.meta.dirname, "../src/lib/deals.ts"), "utf8");
  assert.ok(goc.includes(tu), `đột biến không áp được: ${tu.slice(0, 80)}`);
  const lib = join(import.meta.dirname, "../src/lib");
  const nha = mkdtempSync(join(tmpdir(), "cg16-dot-bien-"));
  const tep = join(nha, "deals.ts");
  writeFileSync(tep, goc.replace(tu, thanh).replace(/from "\.\/([\w./-]+)"/g, (_m, ten: string) => `from "${pathToFileURL(join(lib, `${ten}.ts`)).href}"`));
  return { lib: await import(pathToFileURL(tep).href), don: () => rmSync(nha, { recursive: true, force: true }) };
}

/** Tập kỳ vọng tính độc lập: căn có hạng thật (đại diện thấy sau cùng) rồi căn chỉ có tin suy ra, mỗi căn một mã. */
async function tapKyVong(loc: { area?: string; project?: string } = {}) {
  const { rows } = await c.query(`
    WITH that AS (
      SELECT h.offer_id, false AS suy, o.area_id, h.nut, h.duoi_trung_vi_pct::float8 AS duoi, o.last_seen,
             coalesce((SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = o.offer_id), o.offer_id) AS can
        FROM offer_price_rank h JOIN sale_offers o ON o.offer_id = h.offer_id
       WHERE h.kind = 'sale' AND h.nhan IS NOT NULL AND h.duoi_trung_vi_pct BETWEEN 5 AND 50 AND o.last_seen >= now() - interval '45 days'
    ), suy AS (
      SELECT r.offer_id, true AS suy, o.area_id, r.project_node_id::text AS nut, r.duoi_trung_vi_pct::float8 AS duoi, o.last_seen,
             coalesce((SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = o.offer_id), o.offer_id) AS can
        FROM offer_inferred_price_range r JOIN sale_offers o ON o.offer_id = r.offer_id
       WHERE r.kind = 'sale' AND r.nhan = 'gia-tot-suy-ra' AND r.duoi_trung_vi_pct BETWEEN 5 AND 50 AND o.last_seen >= now() - interval '45 days'
    )
    SELECT * FROM that UNION ALL SELECT * FROM suy`);
  const loc2 = rows.filter((r) => (!loc.area || r.area_id === loc.area) && (!loc.project || r.nut === loc.project));
  const theoCan = new Map<string, (typeof rows)[number]>();
  for (const r of loc2.sort((a, b) => Number(b.suy) - Number(a.suy) || +a.last_seen - +b.last_seen)) theoCan.set(r.can, r);
  const v = [...theoCan.values()];
  return { that: v.filter((r) => !r.suy).map((r) => r.offer_id as string), suy: v.filter((r) => r.suy).sort((a, b) => b.duoi - a.duoi || (a.offer_id < b.offer_id ? -1 : 1)).map((r) => r.offer_id as string) };
}

/** Đi hết các trang của một tab; ném lỗi nêu trang và mã khi lệch. */
async function kiemTab(lib: Deals, t: ThamSoDeal, ky: { that: string[]; suy: string[] }) {
  const doc = (p: number) => qua(() => lib.getDealsTrang({ ...t, page: p })).then((r) => r!);
  const dau = await doc(1);
  const so = Math.max(1, Math.ceil(dau.trang.tong / t.size));
  const trang = [dau];
  for (let p = 2; p <= so; p++) trang.push(await doc(p));
  const ma = trang.flatMap((x) => x.rows.map((d) => d.offerId));
  const nhan = `tab ${t.tab}${t.location ? ` · phường ${t.location}` : ""}${t.project ? ` · dự án` : ""}`;
  const lap = ma.filter((x, i) => ma.indexOf(x) !== i);
  if (lap.length) throw new Error(`${nhan}: mã lặp giữa các trang ${lap.join(", ")}`);
  const kySuy = t.tab === "du" ? [] : ky.suy;
  const kyThat = t.tab === "thieu" ? [] : ky.that;
  const thieu = [...kyThat, ...kySuy].filter((x) => !ma.includes(x));
  if (thieu.length) throw new Error(`${nhan}: thiếu mã ${thieu.join(", ")} (đọc ${so} trang)`);
  if (ma.length !== kyThat.length + kySuy.length) throw new Error(`${nhan}: ${ma.length} căn ≠ ${kyThat.length + kySuy.length}: ${ma.filter((x) => !kyThat.includes(x) && !kySuy.includes(x)).join(", ")}`);
  if (so !== Math.max(1, Math.ceil(ma.length / t.size))) throw new Error(`${nhan}: ${so} trang ≠ ⌈${ma.length}/${t.size}⌉`);
  const viTri = kySuy.map((x) => ma.indexOf(x));
  if (kySuy.length && Math.min(...viTri) < kyThat.length) throw new Error(`${nhan}: tin suy ra ở vị trí ${Math.min(...viTri) + 1} trước căn có hạng thật cuối (${kyThat.length})`);
  const thuTu = ma.slice(kyThat.length);
  if (JSON.stringify(thuTu) !== JSON.stringify(kySuy)) throw new Error(`${nhan}: thứ tự tin suy ra lệch ở vị trí ${thuTu.findIndex((x, i) => x !== kySuy[i]) + 1 + kyThat.length}: ${thuTu.join(",")} ≠ ${kySuy.join(",")}`);
  return { dau, trang };
}

async function maTranAc5(lib: Deals) {
  const a2 = (m.fx as unknown as { A: (w: string) => string }).A("a2");
  for (const loc of [{}, { area: a2 }, { project: String(P) }]) {
    const ky = await tapKyVong(loc);
    for (const tab of ["all", "du", "thieu"] as const) {
      await kiemTab(lib, TS({ tab, location: loc.area ?? null, project: loc.project ?? null }), ky);
    }
  }
}

test("CG16-AC-5 danh sách theo trang cỡ 15 qua ranh giới", async () => {
  await chuanBi();
  const ky = await tapKyVong();
  assert.deepEqual([...ky.suy].sort(), [...SUY_RA].sort(), "CG16-AC-5 fixture: tập tin suy ra có nhãn lệch kỳ vọng viết tay");
  assert.ok(ky.that.includes("h-that") && !ky.suy.includes("h-suy"), "CG16-AC-5 căn hai tin phải đứng ở phần hạng thật");
  assert.ok(!KHONG_NHAN.some((x) => ky.suy.includes(x)), "CG16-AC-5 đối chứng: tin suy ra không nhãn không vào danh sách");
  const { dau } = await kiemTab(m.deals, TS(), ky);
  assert.ok(ky.that.length > 15 && ky.that.length < 30, `CG16-AC-5 fixture: ranh giới phải rơi giữa trang 2 (${ky.that.length} căn có hạng)`);
  assert.equal(dau.trang.dem.thieu, SUY_RA.length, "CG16-AC-5 tab «Còn thiếu» phải đúng các tin suy ra");
  await maTranAc5(m.deals);
  // dòng suy ra mang khoảng và mức ở đầu đắt
  const t3 = await qua(() => m.deals.getDealsTrang(TS({ tab: "thieu" }))).then((r) => r!);
  for (const d of t3.rows) {
    assert.equal(d.khoangSuyRa?.nhan, "gia-tot-suy-ra", `CG16-AC-5 ${d.offerId} thiếu khoangSuyRa`);
    assert.equal(d.discountPct, d.khoangSuyRa?.duoiPct, `CG16-AC-5 ${d.offerId} mức giảm không phải đầu đắt`);
  }
});

test("CG16-AC-5 đột biến: bỏ phép hợp, cắt trang trước khi nối, xếp theo đầu rẻ — đỏ", async () => {
  await chuanBi();
  const DOT: [string, string, string, RegExp][] = [
    ["bỏ phép hợp", "${tinNheSql({ suyRa: coSuyRa })}", "${tinNheSql({ suyRa: false })}", /thiếu mã s-/],
    ["cắt trang trước khi nối", "const cua = chon.slice((page - 1) * thamSo.size, page * thamSo.size);",
      `const cua = [...chon.filter((r) => r.thuoc !== "gia-m2-suy-ra").slice((page - 1) * thamSo.size, page * thamSo.size), ...(page === 1 ? chon.filter((r) => r.thuoc === "gia-m2-suy-ra") : [])];`,
      /tab \w+.*: (mã lặp|thiếu mã|\d+ căn ≠|\d+ trang ≠|tin suy ra ở vị trí)/],
    ["xếp theo đầu rẻ", "NULL::numeric AS hang_pct, r.duoi_trung_vi_pct AS discount_pct",
      "NULL::numeric AS hang_pct, round((1 - r.price_perm2_low / r.trung_vi) * 100, 1) AS discount_pct", /thứ tự tin suy ra lệch ở vị trí \d+/],
  ];
  for (const [ten, tu, thanh, thongDiep] of DOT) {
    const { lib, don } = await banDotBien(tu, thanh);
    try {
      await assert.rejects(() => maTranAc5(lib), thongDiep, `CG16-AC-5 đột biến «${ten}» không đỏ đúng thông điệp`);
    } finally { don(); }
  }
});

// ---------- AC-7 ----------
test("CG16-AC-7 cloud, bảng rỗng, nhãn tắt, lỗi khác", async () => {
  await chuanBi();
  // (1) lược đồ cloud: không có bảng mới
  await c.query("BEGIN");
  try {
    await c.query("ALTER TABLE offer_inferred_price_range RENAME TO offer_inferred_price_range_tam");
    await c.query("ALTER TABLE inferred_label_backtest RENAME TO inferred_label_backtest_tam");
    const r = await qua(() => m.deals.getDealsTrang(TS())).then((x) => x!);
    assert.ok(!r.rows.some((d) => d.khoangSuyRa) && r.trang.dem.thieu === 0 && !r.trang.suyRa, "CG16-AC-7 cloud: vẫn có khoảng hay nhãn suy ra");
    const g = await qua(() => m.deals.getDeal("s-a-0"));
    assert.ok(g.deal && !g.deal.khoangSuyRa, "CG16-AC-7 cloud: trang một căn có khoảng");
  } finally { await c.query("ROLLBACK"); }
  // (2) bảng rỗng
  await c.query("BEGIN");
  try {
    await c.query("DELETE FROM offer_inferred_price_range");
    const r = await qua(() => m.deals.getDealsTrang(TS())).then((x) => x!);
    assert.ok(!r.rows.some((d) => d.khoangSuyRa) && r.trang.dem.thieu === 0, "CG16-AC-7 bảng rỗng: vẫn có dòng suy ra");
  } finally { await c.query("ROLLBACK"); }
  // (3) lượt nhãn tắt: dòng sổ mới nhất bat = false, 87%
  await c.query("BEGIN");
  try {
    await c.query(`INSERT INTO inferred_label_backtest (run_id, at, n_mau, n_gan, n_dung, do_dung_pct, bat) VALUES ('cg16-tat', now() + interval '1 hour', 200, 100, 87, 87.0, false)`);
    const t = await qua(() => m.deals.trangThaiSuyRa());
    assert.deepEqual(t && { bat: t.bat, pct: t.doDungPct }, { bat: false, pct: 87 }, "CG16-AC-7 nhãn tắt: trạng thái lệch");
    assert.equal(chuNhanTat(t!), "Nhãn suy ra đang tắt: kiểm ngược 87% < 90%");
    const r = await qua(() => m.deals.getDealsTrang(TS())).then((x) => x!);
    assert.equal(r.trang.suyRa?.bat, false, "CG16-AC-7 nhãn tắt: trang không mang trạng thái tắt");
  } finally { await c.query("ROLLBACK"); }
  // đối chứng dương: máy thu có bảng thì có dòng suy ra
  const co = await qua(() => m.deals.getDealsTrang(TS({ tab: "thieu" }))).then((x) => x!);
  assert.ok(co.rows.some((d) => d.khoangSuyRa), "CG16-AC-7 đối chứng: máy thu có bảng mà không có dòng suy ra");
  // (4) lỗi 40001 khi đọc bảng mới ném lên (khối lỗi có «Thử lại»)
  const loi40001 = (lib: Deals) => {
    const goc = c.query.bind(c);
    (c as unknown as { query: unknown }).query = (q: unknown, ...a: unknown[]) => {
      if (typeof q === "string" && q.includes("FROM offer_inferred_price_range WHERE offer_id")) {
        return Promise.reject(Object.assign(new Error("could not serialize access"), { code: "40001" }));
      }
      return (goc as (...x: unknown[]) => unknown)(q, ...a);
    };
    return qua(() => lib.getDealsTrang(TS({ tab: "thieu" }))).finally(() => { (c as unknown as { query: unknown }).query = goc; });
  };
  await assert.rejects(() => loi40001(m.deals), (e: { code?: string }) => e.code === "40001", "CG16-AC-7 lỗi 40001 bị nuốt");
  const { lib, don } = await banDotBien(`    if ((e as { code?: string }).code === "42P01") return {};
    throw e;`, `    return {};`);
  try {
    await assert.rejects(() => assert.rejects(() => loi40001(lib)), /Missing expected rejection/, "CG16-AC-7 đột biến nuốt mọi lỗi không đỏ (mã 40001)");
  } finally { don(); }
});

// ---------- AC-6 (phần dữ liệu trang một căn) ----------
test("CG16-AC-6 trang một căn: tin có nhãn, không đạt, thuê có dải, m² thật", async () => {
  await chuanBi();
  const co = (await qua(() => m.deals.getDeal("s-a-0"))).deal!;
  assert.equal(co.khoangSuyRa?.nhan, "gia-tot-suy-ra");
  assert.equal(co.roiDanhSach, null, "CG16-AC-6 tin có nhãn bị coi là rời danh sách");
  assert.equal(chuKhoangGiaM2(co.khoangSuyRa!), `${Math.round(39.2 * 60 / 80)}–39 tr/m² · suy ra`);
  // mức ở đầu đắt: (1 − 39,2/60) = 34,7%; đầu rẻ sẽ là (1 − 29,4/60) = 51,0%
  assert.equal(co.discountPct, 34.7, `CG16-AC-6 mức hiện ${co.discountPct}, mong đợi 34.7 (đầu đắt)`);
  const khong = (await qua(() => m.deals.getDeal("s-x-0"))).deal!;
  assert.ok(khong.khoangSuyRa && khong.khoangSuyRa.nhan === null && khong.roiDanhSach, "CG16-AC-6 tin không đạt: phải có khoảng, không nhãn, rời danh sách");
  const that = (await qua(() => m.deals.getDeal("a-10"))).deal!;
  assert.equal(that.khoangSuyRa ?? null, null, "CG16-AC-6 tin m² thật có khoảng suy ra");
});
