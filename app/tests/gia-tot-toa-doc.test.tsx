// gia-tot-toa-doc.test.tsx — hồ sơ gia-tot-cap-toa (CG11), ca xuyên lớp AC-6 (trang một căn: câu hạng cấp toà/phân khu) và AC-7
// (danh sách /ops/deals theo toà, phân khu, dải tầng). DB thử trắng dựng từ db/migrations của nhánh
// (pipeline/scripts/gia-tot-toa-fixture.itest.mjs), chấm bằng chính bước chấm (xepHangGia); hàm đọc của app đi qua `pool` → trong ca,
// pool.query trỏ vào client của DB thử. Chữ ghim nguyên văn theo hợp đồng CG11.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type pg from "pg";

import { cauChungMinh, cauHangToa, nhanThuoc, parseFloor } from "../src/lib/deals-chi-tiet";

const ngoai = (rel: string) => import(pathToFileURL(join(import.meta.dirname, rel)).href);
process.env.DATABASE_URL ??= process.env.CI ? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" : "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_cg11_doc_khong_dung";

const nap = async () => ({
  fx: await ngoai("../../pipeline/scripts/gia-tot-toa-fixture.itest.mjs"),
  xep: (await ngoai("../../pipeline/xep-hang-gia.mjs")).xepHangGia as (c: pg.Client, o?: object) => Promise<unknown>,
  deals: { ...(await import("../src/lib/deals")), ...(await import("../src/lib/deals-toa")) },
  pool: (await import("../src/lib/db")).pool,
});
let m: Awaited<ReturnType<typeof nap>>;
const M = 1_000_000;
const im = { log: () => {} };

async function quaClient<T>(c: pg.Client, fn: () => Promise<T>): Promise<T> {
  const goc = m.pool.query;
  m.pool.query = ((...a: unknown[]) => (c.query as (...x: unknown[]) => unknown)(...a)) as typeof m.pool.query;
  try { return await fn(); } finally { m.pool.query = goc; }
}
/**
 * Câu cấp dự án/phường (CG10) của một tin phải CÓ — thước đỏ khi tin không có hạng nào (review vòng 1: «khác toa» đúng cả với
 * undefined). Cấp hợp lệ là du_an hoặc phuong (tin fixture chung phường cg11-a1, nhóm ≥ 10); không bao giờ là toa.
 */
type RankDuAn = { level?: string | null; n?: number | null } | null | undefined;
function kiemCapDuAn<R extends RankDuAn>(rank: R, id: string): asserts rank is NonNullable<R> {
  assert.ok(rank, `${id}: không có hạng cấp dự án/phường — câu CG10 biến mất`);
  assert.ok(rank.level === "du_an" || rank.level === "phuong", `${id}: cấp hạng «${rank.level}» không phải du_an/phuong`);
  assert.ok((rank.n ?? 0) >= 5, `${id}: nhóm so sánh ${rank.n} < 5`);
}
const tenToa = (c: pg.Client, bk: string, ten: string) =>
  c.query(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, 'ten', $2, 'S08', now())`, [bk, ten]);

let c: pg.Client;
let T: { bk: string; upi: string }, T0: { bk: string; upi: string }, K: number;
before(async () => {
  m = await nap();
  await m.fx.dungMau();
  c = await m.fx.dbCa();
  const pj = await m.fx.nut(c, { loai: "project", ten: "Dự án Sáu" });
  K = await m.fx.nut(c, { loai: "subzone", cha: pj, ten: "Phân khu Sáu" });
  const K3 = await m.fx.nut(c, { loai: "subzone", cha: pj, ten: "Phân khu Ba" });
  T = await m.fx.toa(c, K);
  const T2 = await m.fx.toa(c, K), T3 = await m.fx.toa(c, K3);
  T0 = await m.fx.toa(c, K);
  await tenToa(c, T.bk, "S1.05");
  await tenToa(c, T0.bk, "S1.09");
  // Toà T: 13 căn bán 2PN (một căn hai tin) — tầng 5, 12, 20 ghi trên ba tin; 10 căn thuê 2PN thiếu m².
  const tang: Record<number, string> = { 3: "5", 6: "12", 9: "20" };
  for (let i = 0; i < 13; i++) await m.fx.tin(c, { id: `T-${i}`, toa: T, m2: 70, perm2: (40 + i) * M, pn: 2, floorRaw: tang[i] });
  await m.fx.tin(c, { id: "T-4b", toa: T, m2: 70, perm2: 44 * M, pn: 2 });
  await m.fx.can(c, ["T-4", "T-4b"]);
  await m.fx.tin(c, { id: "T-13", toa: T, m2: 70, perm2: 60 * M, pn: 2 });
  for (let i = 0; i < 10; i++) await m.fx.tin(c, { id: `TR-${i}`, kind: "rent_lt", toa: T, pn: 2, gia: (10 + i) * M });
  for (let i = 0; i < 3; i++) await m.fx.tin(c, { id: `T2-${i}`, toa: T2, m2: 70, perm2: (41 + i) * M, pn: 2 });
  for (let i = 0; i < 2; i++) await m.fx.tin(c, { id: `T3-${i}`, toa: T3, m2: 70, perm2: (50 + i) * M, pn: 2 });
  await m.fx.tin(c, { id: "X-0", m2: 70, perm2: 45 * M, pn: 2 });
  await m.xep(c, im);
});
after(async () => { await c?.end().catch(() => {}); await m?.fx.donHet(); });

test("CG11-AC-6 câu hạng cấp toà/phân khu trên trang một căn: năm tin, cặp dương/âm, câu dự án CG10 không đổi", async () => {
  await quaClient(c, async () => {
    const hang = async (id: string) => m.deals.getHangToa(id);
    const h0 = await hang("T-0");
    assert.ok(h0);
    assert.equal(cauHangToa(h0, { propertyType: "apartment" }), "So với 14 căn cùng toà S1.05 (Dự án Sáu), cùng loại (căn hộ), cùng 2PN");
    assert.equal(h0.nhan, "gia-tot", "T-0 rẻ nhất toà: «Giá tốt»");
    assert.equal((await hang("T-13"))?.nhan ?? null, null, "đối chứng âm: căn đắt nhất toà không có «Giá tốt»");
    const hr = await hang("TR-0");
    assert.ok(hr);
    assert.equal(cauHangToa(hr, { propertyType: "apartment" }), "So với 10 căn cùng toà S1.05 (Dự án Sáu), cùng loại (căn hộ), cùng 2PN, theo giá thuê tháng");
    const h2 = await hang("T2-0");
    assert.ok(h2);
    assert.equal(cauHangToa(h2, { propertyType: "apartment" }), "Toà chưa đủ 10 căn — so với 17 căn cùng phân khu Phân khu Sáu");
    const h3 = await hang("T3-0");
    assert.ok(h3);
    assert.equal(cauHangToa(h3, { propertyType: "apartment" }), "Toà và phân khu chưa đủ 10 căn — xem hạng cấp dự án");
    assert.equal(await hang("X-0"), null, "tin không có dòng toà → không có khối toà");
    const duAn = (await m.deals.getDeal("T-0")).deal?.rank;
    kiemCapDuAn(duAn, "T-0");
  });
  await m.xep(c, { ...im, tenViewToa: "khong_co_view" });
  const truoc = await quaClient(c, async () => (await m.deals.getDeal("T-0")).deal?.rank);
  kiemCapDuAn(truoc, "T-0 (không bước 424)");
  await m.xep(c, im);
  const sau = await quaClient(c, async () => (await m.deals.getDeal("T-0")).deal?.rank);
  kiemCapDuAn(sau, "T-0 (có bước 424)");
  assert.deepEqual(sau, truoc, "câu cấp dự án CG10 của cùng tin không đổi khi có bước 424");
});

test("CG11-AC-6 đột biến: tin mất hạng cấp dự án thì ca so cấp dự án đỏ", async () => {
  await c.query("BEGIN");
  try {
    const { rowCount } = await c.query(`DELETE FROM offer_price_rank WHERE offer_id = 'T-0'`);
    assert.equal(rowCount, 1, "fixture phải có đúng một dòng hạng dự án/phường cho T-0");
    const mat = await quaClient(c, async () => (await m.deals.getDeal("T-0")).deal?.rank);
    assert.throws(() => kiemCapDuAn(mat, "T-0 (đột biến)"), /không có hạng cấp dự án/, "thước phải đỏ khi tin không có hạng");
    assert.throws(() => kiemCapDuAn({ level: "toa", n: 14 }, "T-0 (đột biến cấp)"), /không phải du_an\/phuong/);
  } finally {
    await c.query("ROLLBACK");
  }
});

test("CG11-AC-7 danh sách theo toà, phân khu, dải tầng: mỗi căn một dòng, đếm căn ẩn, khoá lạ, toà chưa có hạng; đột biến lọc tầng đỏ", async () => {
  await quaClient(c, async () => {
    const toa = await m.deals.getDealsToa({ building: T.bk });
    assert.equal(toa.ten, "S1.05");
    assert.equal(toa.tenDuAn, "Dự án Sáu");
    assert.equal(toa.rows.length, 14 + 10, "13 căn bán + căn hai tin + 10 căn thuê, mỗi căn một dòng");
    assert.ok(toa.rows.every((r) => r.rank?.level === "toa" && r.rank?.node === T.bk), "chỉ dòng cap = toa của toà ấy");
    assert.equal(toa.rows.find((r) => r.offerId === "T-4" || r.offerId === "T-4b")?.soTin, 2, "căn hai tin ra soTin = 2");
    // AC-6 trên danh sách: câu và nhãn thước của hàng cấp toà nêu toà, không nêu phường (S4 r2 M5 chấm-1).
    const cauToa = toa.rows.map((r) => cauChungMinh(r) ?? "");
    assert.ok(cauToa.every((x) => x.startsWith("So với ") && x.includes("căn cùng toà S1.05")), "hàng cấp toà: «So với N căn cùng toà S1.05»");
    assert.ok(cauToa.every((x) => !x.includes("cùng phường")), "hàng cấp toà không còn «cùng phường»");
    assert.ok(toa.rows.every((r) => nhanThuoc(r) === "Thước toà"), "hàng cấp toà: nhãn «Thước toà», không «Thước phường»");
    const pct = toa.rows.map((r) => r.rank?.pct ?? 0);
    assert.deepEqual(pct, [...pct].sort((a, b) => a - b), "xếp theo hạng phần trăm tăng dần");
    const tang = await m.deals.getDealsToa({ building: T.bk, floor: { tu: 10, den: 20 } });
    assert.deepEqual(tang.rows.map((r) => r.offerId).sort(), ["T-6", "T-9"], "dải 10–20: đúng căn tầng 12 và 20");
    assert.equal(tang.anVi, 24 - 3, "số căn ẩn vì chưa rõ tầng");
    const pk = await m.deals.getDealsToa({ subzone: String(K) });
    assert.equal(pk.ten, "Phân khu Sáu");
    assert.deepEqual(pk.rows.map((r) => r.offerId).sort(), ["T2-0", "T2-1", "T2-2"], "chỉ dòng cap = phan_khu của phân khu");
    assert.ok(pk.rows.every((r) => (cauChungMinh(r) ?? "").includes("căn cùng phân khu Phân khu Sáu")), "hàng cấp phân khu: «cùng phân khu <tên>»");
    assert.ok(pk.rows.every((r) => nhanThuoc(r) === "Thước phân khu"), "hàng cấp phân khu: nhãn «Thước phân khu»");
    const chuaCo = await m.deals.getDealsToa({ building: T0.bk });
    assert.equal(chuaCo.ten, "S1.09");
    assert.equal(chuaCo.rows.length, 0, "toà có thật chưa có hạng → rỗng mang tên toà");
    const la = await m.deals.getDealsToa({ building: `bld_${"Z".repeat(26)}` });
    assert.equal(la.ten, null, "khoá lạ → không tên");
    assert.equal(la.rows.length, 0);
  });
  const sqlLoi = m.deals.dealsToaSql().replace("WHERE $3::int IS NULL OR g.tang BETWEEN", "WHERE $3::int IS NULL OR g.tang IS NULL OR g.tang BETWEEN");
  assert.notEqual(sqlLoi, m.deals.dealsToaSql(), "khuôn đột biến không khớp dealsToaSql");
  const { rows } = await c.query(sqlLoi, ["toa", T.bk, 10, 20, 300]);
  assert.ok(rows.length > 2, "đột biến lọc tầng giữ tin chưa rõ tầng phải làm đổi kết quả (thước đỏ)");
  await c.query(`ALTER TABLE offer_price_rank_toa RENAME TO offer_price_rank_toa_an`);
  try {
    await quaClient(c, async () => {
      assert.equal(await m.deals.getHangToa("T-0"), null, "không bảng 147 → không hạng toà, không ném");
      assert.equal((await m.deals.getDealsToa({ building: T.bk })).rows.length, 0, "không bảng 147 → rỗng, không ném");
    });
  } finally {
    await c.query(`ALTER TABLE offer_price_rank_toa_an RENAME TO offer_price_rank_toa`);
  }
});

test("CG11-AC-7 dải tầng từ URL: «a-b», «a», rỗng, sai dạng («abc», «20-10», «-1», «100»)", () => {
  assert.deepEqual(parseFloor("10-20"), { tu: 10, den: 20 });
  assert.deepEqual(parseFloor("7"), { tu: 7, den: 7 });
  assert.equal(parseFloor(undefined), null);
  assert.equal(parseFloor(""), null);
  for (const v of ["abc", "20-10", "-1", "100"]) assert.equal(parseFloor(v), "sai", `«${v}» phải là sai dạng`);
});
