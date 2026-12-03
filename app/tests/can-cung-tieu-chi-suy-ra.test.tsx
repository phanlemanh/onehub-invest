// can-cung-tieu-chi-suy-ra.test.tsx — hồ sơ can-cung-tieu-chi-gom-tin-suy-ra (CG22): tab «Căn cùng tiêu chí» đọc đúng tập của số trên
// dòng, kể cả tin «Giá tốt · suy ra» (AC-1..AC-5). DB thử trắng dựng từ db/migrations của nhánh, tập viết tay của CG16 (cùng fixture
// pipeline/scripts/gia-tot-du-an-fixture.itest.mjs); bảng hạng và bảng khoảng do chính bước chấm xepHangGia ghi. Kỳ vọng tính độc lập
// bằng SQL viết riêng và luật tiêu chí viết lại trong tệp — không gọi locCungTieuChi. «Bản trước hàng» là bản chép deals.ts đảo đúng
// phần sửa của CG22. Số là số bịa; không tên nguồn thật.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type pg from "pg";

import type { ThamSoDeal } from "../src/lib/deals-chi-tiet";

const ngoai = (rel: string) => import(pathToFileURL(join(import.meta.dirname, rel)).href);
process.env.DATABASE_URL ??= "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_cg22_khong_dung";
const M = 1_000_000;
const TS = (p: Partial<ThamSoDeal> = {}): ThamSoDeal => ({ location: null, project: null, type: null, kind: "sale", tab: "all", page: 1, size: 15, ...p });
const SUY_RA = new Set(["s-a-0", "s-a-1", "s-a-2", "s-a-3", "s-b-0", "s-b-1", "s-b-2", "s-b-3"]);

// ---------- DB: dựng một lần (tập viết tay của CG16) ----------
type Deals = typeof import("../src/lib/deals");
type Nap = {
  fx: Record<string, (...a: unknown[]) => Promise<unknown>> & { A: (w: string) => string; donHet: () => Promise<void> };
  xep: (c: pg.Client, o?: object) => Promise<unknown>;
  deals: Deals;
  pool: typeof import("../src/lib/db").pool;
};
let m: Nap;
let c: pg.Client;
let san: Promise<void> | null = null;

async function chuanBi() {
  san ??= (async () => {
    m = {
      fx: await ngoai("../../pipeline/scripts/gia-tot-du-an-fixture.itest.mjs"),
      xep: (await ngoai("../../pipeline/xep-hang-gia.mjs")).xepHangGia,
      deals: await import("../src/lib/deals"),
      pool: (await import("../src/lib/db")).pool,
    } as Nap;
    const fx = m.fx;
    await fx.dungMau();
    c = (await fx.dbCa()) as pg.Client;
    const tin = (o: object) => fx.tin(c, o);
    const P = (await fx.duAn(c, { ten: "Khu thử CG22" })) as number;
    const a2 = fx.A("a2");
    // Nhóm A (2PN, dải 60–80 m²): 31 tin 40 tr/m² (3 tin cũ), 2 tin 25 tr/m², 40 tin đệm 60 tr/m² — như CG16. Phường a1 vì thế có hơn
    // 20 căn cùng tiêu chí (trần 20 dòng của tab có ca).
    for (let i = 0; i < 31; i++) await tin({ id: `a-${String(i).padStart(2, "0")}`, duAn: P, m2: 60, pn: 2, perm2: 40 * M, cu: i < 3 });
    for (let i = 0; i < 2; i++) await tin({ id: `a-re-${i}`, duAn: P, m2: 60, pn: 2, perm2: 25 * M });
    for (let i = 0; i < 40; i++) await tin({ id: `a-f-${i}`, duAn: P, m2: i < 10 ? 80 : 60, pn: 2, perm2: 60 * M });
    const m2B = [90, 90, 100, 110, 120, 130, 140, 150, 180, 180];
    for (let i = 0; i < 10; i++) await tin({ id: `b-${i}`, duAn: P, m2: m2B[i], pn: 3, perm2: (i < 4 ? 40 : 60) * M, cu: i < 4 });
    // Tin bán thiếu m² có nhãn suy ra: nửa ở a1, nửa ở a2.
    for (const [i, h] of [39.2, 39.4, 39.6, 39.8].entries()) await tin({ id: `s-a-${i}`, duAn: P, pn: 2, gia: Math.round(h * 60 * M), phuong: i % 2 ? a2 : undefined });
    for (const [i, h] of [39.1, 39.3, 39.5, 39.7].entries()) await tin({ id: `s-b-${i}`, duAn: P, pn: 3, gia: Math.round(h * 90 * M), phuong: i % 2 ? a2 : undefined });
    await tin({ id: "s-x-0", duAn: P, pn: 2, gia: 41 * 60 * M });
    await tin({ id: "s-x-1", duAn: P, pn: 2, gia: 42 * 60 * M });
    await tin({ id: "s-x-2", duAn: P, pn: 3, gia: 41 * 90 * M });
    // Căn hai tin: tin m² thật (đại diện) và tin thiếu m² có nhãn.
    await tin({ id: "h-that", duAn: P, m2: 60, pn: 2, perm2: 40 * M });
    await tin({ id: "h-suy", duAn: P, pn: 2, gia: Math.round(39.9 * 60 * M) });
    await fx.can(c, ["h-that", "h-suy"]);
    // Căn có m² thật ở a2: cùng phường với s-a-1, s-a-3, s-b-1, s-b-3 — chế độ «chỉ phường» của nó có căn suy ra.
    await tin({ id: "q-0", duAn: P, m2: 60, pn: 2, perm2: 40 * M, phuong: a2 });
    await c.query(`UPDATE sale_offer_records SET seller_phone = '+84900000022', street_raw = 'Đường thử', block_raw = 'Toà thử'`);
    await m.xep(c, { log: () => {} });
  })();
  await san;
}

after(async () => {
  if (!san) return;
  await san.catch(() => {});
  await m?.fx?.donHet?.();
  await m?.pool?.end().catch(() => {});
});

// S4 vòng 3 (E3, M5): kiemAc3 gọi hai `qua` song song (Promise.all). Bản cũ mỗi lời tự chụp/trả `pool.query` — lời xong trước trả
// query thật về khi lời kia còn chạy, loadOfferMedia rơi vào pool thật (DB «khong_dung» của doc.sh) → 3D000, tuỳ thời điểm.
// Nay đếm lớp: chỉ lớp đầu chụp bản gốc, chỉ lớp cuối thoát mới trả lại.
let quaLop = 0;
let quaGoc: typeof m.pool.query | null = null;
async function qua<T>(fn: () => Promise<T>): Promise<T> {
  if (quaLop++ === 0) {
    quaGoc = m.pool.query;
    m.pool.query = ((...a: unknown[]) => (c.query as (...x: unknown[]) => unknown)(...a)) as typeof m.pool.query;
  }
  try { return await fn(); } finally { if (--quaLop === 0) { m.pool.query = quaGoc!; quaGoc = null; } }
}

/** Phần sửa của CG22 trong getCanCungTieuChi — đảo hai đoạn này là bản trước hàng. */
const SUA_TAP: [string, string] = [
  `  const suyRa = await coBangSuyRa();
  const { rows: nhe, mayThu } = await truyVan((o) => dealsNheSql({ ...o, suyRa }), [...dieuKienTap(thamSo, minPct), thamSo.location, thamSo.project]);`,
  `  const { rows: nhe, mayThu } = await truyVan(dealsNheSql, [...dieuKienTap(thamSo, minPct), thamSo.location, thamSo.project]);`];
const SUA_KHOANG: [string, string] = [
  `  const xong = await hoanTat(await ganKhoangSuyRa(await ganMatBang(rows)), mayThu);
  return { moTa, bo, tong: can.length, rows: xong.rows, mayThu: xong.mayThu };`,
  `  const xong = await hoanTat(await ganMatBang(rows), mayThu);
  return { moTa, bo, tong: can.length, rows: xong.rows, mayThu: xong.mayThu };`];

const chepDa: (() => void)[] = [];
after(() => { for (const d of chepDa.splice(0)) d(); });
/** Chép lib/deals.ts (và lib/deals-chi-tiet.ts khi có `thayChiTiet`), thay các đoạn đã cho (mỗi đoạn có đúng một chỗ), nạp bản chép. */
async function banChep(thay: [string, string][], thayChiTiet: [string, string][] = []): Promise<Deals> {
  const lib = join(import.meta.dirname, "../src/lib");
  const doc = (tenTep: string, ds: [string, string][]) => {
    let goc = readFileSync(join(lib, tenTep), "utf8");
    for (const [tu, thanh] of ds) {
      assert.equal(goc.split(tu).length, 2, `bản chép không áp được (phải đúng một chỗ): ${tu.slice(0, 80)}`);
      goc = goc.replace(tu, thanh);
    }
    return goc;
  };
  const nha = mkdtempSync(join(tmpdir(), "cg22-ban-chep-"));
  const tep = join(nha, "deals.ts");
  const troTuyetDoi = (ma: string) => ma.replace(/from "\.\/([\w./-]+)"/g, (_m, ten: string) =>
    `from "${pathToFileURL(join(thayChiTiet.length && ten === "deals-chi-tiet" ? nha : lib, `${ten}.ts`)).href}"`);
  if (thayChiTiet.length) writeFileSync(join(nha, "deals-chi-tiet.ts"), troTuyetDoi(doc("deals-chi-tiet.ts", thayChiTiet)));
  writeFileSync(tep, troTuyetDoi(doc("deals.ts", thay)));
  chepDa.push(() => rmSync(nha, { recursive: true, force: true }));
  return import(pathToFileURL(tep).href);
}
let truocHang: Deals | null = null;
const banTruoc = async () => (truocHang ??= await banChep([SUA_TAP, SUA_KHOANG]));

// ---------- kỳ vọng độc lập ----------
type Can = { offer: string; can: string; area: string | null; loai: string | null; m2: number | null; suspect: boolean; duoi: number; suy: boolean };
/** Tập của danh sách bán không lọc: mỗi căn một đại diện (tin hạng thật trước tin suy ra, rồi thấy sau cùng). SQL viết riêng. */
async function tapDocLap(): Promise<Can[]> {
  const { rows } = await c.query(`
    WITH tin AS (
      SELECT h.offer_id, false AS suy, o.area_id, o.property_type, o.area_m2::float8 AS m2, coalesce(h.can_xac_minh, false) AS suspect,
             h.duoi_trung_vi_pct::float8 AS duoi, o.last_seen,
             coalesce((SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = o.offer_id), o.offer_id) AS can
        FROM offer_price_rank h JOIN sale_offers o ON o.offer_id = h.offer_id
       WHERE h.kind = 'sale' AND h.nhan IS NOT NULL AND h.duoi_trung_vi_pct BETWEEN 5 AND 50 AND o.last_seen >= now() - interval '45 days'
      UNION ALL
      SELECT r.offer_id, true, o.area_id, o.property_type, o.area_m2::float8, r.can_xac_minh, r.duoi_trung_vi_pct::float8, o.last_seen,
             coalesce((SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = o.offer_id), o.offer_id)
        FROM offer_inferred_price_range r JOIN sale_offers o ON o.offer_id = r.offer_id
       WHERE r.kind = 'sale' AND r.nhan = 'gia-tot-suy-ra' AND r.duoi_trung_vi_pct BETWEEN 5 AND 50 AND o.last_seen >= now() - interval '45 days'
    )
    SELECT DISTINCT ON (can) * FROM tin ORDER BY can, suy, last_seen DESC, offer_id`);
  return rows.map((r) => ({ offer: r.offer_id, can: r.can, area: r.area_id, loai: r.property_type, m2: r.m2, suspect: r.suspect === true, duoi: r.duoi, suy: r.suy }));
}
/** Luật tiêu chí viết lại (CG17): cùng mã phường; không «chỉ phường» thì cùng loại hình và m² ±25% khi căn xem có trường ấy. */
function cungDocLap(goc: Can, tap: Can[], chiPhuong: boolean): Can[] {
  if (!goc.area) return [];
  return tap
    .filter((r) => r.can !== goc.can && r.area === goc.area)
    .filter((r) => chiPhuong || !goc.loai || r.loai === goc.loai)
    .filter((r) => chiPhuong || goc.m2 === null || (r.m2 !== null && r.m2 >= goc.m2 * 0.75 && r.m2 <= goc.m2 * 1.25))
    .sort((a, b) => Number(a.suspect) - Number(b.suspect) || b.duoi - a.duoi || (a.can < b.can ? -1 : a.can > b.can ? 1 : 0));
}
const CHE_DO = [false, true] as const;
const ten = (chiPhuong: boolean) => (chiPhuong ? "chỉ phường" : "cùng tiêu chí");

/** Mọi căn của danh sách bán, đi hết các trang cỡ 15, kèm số «Căn cùng tiêu chí» trên dòng. */
async function cacDong(lib: Deals) {
  const dau = (await qua(() => lib.getDealsTrang(TS())))!;
  const so = Math.max(1, Math.ceil(dau.trang.tong / 15));
  const ra: { offerId: string; cung: { tieuChi: number; phuong: number } }[] = [];
  for (let p = 1; p <= so; p++) {
    const t = p === 1 ? dau : (await qua(() => lib.getDealsTrang(TS({ page: p }))))!;
    for (const d of t.rows) ra.push({ offerId: d.offerId, cung: t.trang.cungTieuChi![d.offerId] });
  }
  return ra;
}

/** AC-1: với mọi căn và hai chế độ, số trên dòng = tong = kỳ vọng; số dòng = min(tong, 20); dãy mã = kỳ vọng. Ném lỗi có tên khi lệch. */
async function kiemAc1(lib: Deals) {
  const tap = await tapDocLap();
  const theoMa = new Map(tap.map((r) => [r.offer, r]));
  const phu = { suyRa: false, hThat: false, tren20: false, thuongCoSuy: false };
  const daXet = new Map<string, number>(); // mã căn → số chế độ đã xét
  for (const { offerId, cung } of await cacDong(lib)) {
    const goc = theoMa.get(offerId);
    if (!goc) throw new Error(`CG22-AC-1 ${offerId}: căn trên danh sách mà không có trong tập độc lập`);
    for (const chiPhuong of CHE_DO) {
      daXet.set(offerId, (daXet.get(offerId) ?? 0) + 1);
      const ky = cungDocLap(goc, tap, chiPhuong);
      const so = chiPhuong ? cung.phuong : cung.tieuChi;
      const kq = (await qua(() => lib.getCanCungTieuChi(offerId, TS(), chiPhuong)))!;
      const nhan = `CG22-AC-1 ${offerId} ${ten(chiPhuong)}`;
      if (so !== kq.tong) throw new Error(`${nhan}: tab ${so} ≠ tong ${kq.tong}`);
      if (kq.tong !== ky.length) throw new Error(`${nhan}: tong ${kq.tong} ≠ kỳ vọng ${ky.length}`);
      if (kq.rows.length !== Math.min(kq.tong, 20)) throw new Error(`${nhan}: tab ${so} ≠ số dòng ${kq.rows.length}`);
      const ma = kq.rows.map((d) => d.offerId), kyMa = ky.slice(0, 20).map((r) => r.offer);
      if (JSON.stringify(ma) !== JSON.stringify(kyMa)) throw new Error(`${nhan}: dãy mã ${ma.join(",")} ≠ ${kyMa.join(",")}`);
      if (goc.suy) phu.suyRa = true;
      if (offerId === "h-that") phu.hThat = true;
      if (kq.tong > 20) phu.tren20 = true;
      if (!goc.suy && ky.some((r) => r.suy)) phu.thuongCoSuy = true;
    }
  }
  // Đã xét đủ mọi căn chưa (S4 vòng 4): đúng tập độc lập, mỗi căn đúng hai chế độ — danh sách sót hay lặp căn thì đỏ.
  const sot = tap.filter((r) => !daXet.has(r.offer)).map((r) => r.offer);
  if (sot.length) throw new Error(`CG22-AC-1 sót ${sot.length}/${tap.length} căn chưa xét: ${sot.slice(0, 5).join(", ")}`);
  const thua = [...daXet].filter(([, n]) => n !== CHE_DO.length).map(([ma]) => ma);
  if (thua.length) throw new Error(`CG22-AC-1 căn xét không đúng hai chế độ: ${thua.slice(0, 5).join(", ")}`);
  assert.ok(tap.length > 0, "CG22-AC-1 phép đo mù: tập độc lập rỗng");
  assert.deepEqual(phu, { suyRa: true, hThat: true, tren20: true, thuongCoSuy: true }, "CG22-AC-1 ma trận thiếu ô phủ");
}

test("CG22-AC-1 số trên dòng = tong = số dòng (trần 20) = tập viết tay, mọi căn, hai chế độ", async () => {
  await chuanBi();
  const tap = await tapDocLap();
  assert.deepEqual(tap.filter((r) => r.suy).map((r) => r.offer).sort(), [...SUY_RA].sort(), "CG22 fixture: tập tin suy ra lệch tập viết tay");
  await kiemAc1(m.deals);
});

// Tập đổi giữa lượt đọc trang và lượt mở tab (E6 trên M5 01/12: tin qua mốc 45 ngày trong lượt 3 giờ): tab tự nhất quán với số trên
// dòng đọc lại — dạng (a) tin cùng tiêu chí rời tập, dạng (b) chính căn rời tập. Số trên dòng cũ là số cũ, không phải lỗi của hàm.
test("CG22-AC-1 tập đổi giữa lượt: tab khớp số trên dòng đọc lại — (a) tin cùng tiêu chí rời, (b) chính căn rời", async () => {
  await chuanBi();
  const cu = await cacDong(m.deals);
  const moi = async () => new Map((await cacDong(m.deals)).map((d) => [d.offerId, d.cung]));
  const roi = (ma: string) => c.query(`UPDATE sale_offer_records SET last_seen = now() - interval '46 days' WHERE offer_id = $1`, [ma]);
  // Dạng (a): căn có 2–20 căn chỉ phường; cho tin đầu danh sách của nó qua mốc 45 ngày.
  // Căn một tin (không phải h-that: căn hai tin rời một tin thì h-suy thay làm đại diện, căn không rời tập).
  const goc = cu.find((d) => d.offerId !== "h-that" && d.cung.phuong >= 2 && d.cung.phuong <= 20);
  assert.ok(goc, "CG22-AC-1 tập đổi: fixture thiếu căn có 2–20 căn chỉ phường");
  const truocRoi = (await qua(() => m.deals.getCanCungTieuChi(goc.offerId, TS(), true)))!;
  const lang = truocRoi.rows.find((d) => d.offerId !== "h-that")!.offerId;
  await c.query("BEGIN");
  try {
    await roi(lang);
    const kq = (await qua(() => m.deals.getCanCungTieuChi(goc.offerId, TS(), true)))!;
    const soMoi = (await qua(moi)).get(goc.offerId)!.phuong;
    assert.equal(kq.tong, goc.cung.phuong - 1, `CG22-AC-1 (a) ${goc.offerId}: tong ${kq.tong} ≠ số cũ ${goc.cung.phuong} − 1`);
    assert.equal(soMoi, kq.tong, `CG22-AC-1 (a) ${goc.offerId}: số trên dòng đọc lại ${soMoi} ≠ tong ${kq.tong}`);
    assert.equal(kq.rows.length, Math.min(kq.tong, 20), `CG22-AC-1 (a) ${goc.offerId}: tab ${kq.tong} ≠ số dòng ${kq.rows.length}`);
    assert.ok(!kq.rows.some((d) => d.offerId === lang), `CG22-AC-1 (a): tin rời tập ${lang} vẫn trong danh sách`);
    // Dạng (b): chính căn đang xem qua mốc — tab trả tong 0, 0 dòng ở cả hai chế độ, căn không còn trên danh sách.
    await roi(goc.offerId);
    for (const chiPhuong of CHE_DO) {
      const ket: { tong: number; rows: unknown[] } = (await qua(() => m.deals.getCanCungTieuChi(goc.offerId, TS(), chiPhuong)))!;
      assert.deepEqual({ tong: ket.tong, dong: ket.rows.length }, { tong: 0, dong: 0 }, `CG22-AC-1 (b) ${goc.offerId} ${ten(chiPhuong)}`);
    }
    assert.equal((await qua(moi)).has(goc.offerId), false, `CG22-AC-1 (b): ${goc.offerId} rời tập mà còn trên danh sách`);
  } finally { await c.query("ROLLBACK"); }
});

test("CG22-AC-1 đột biến danh sách bỏ một căn, và lặp một căn — phép đếm đủ căn đỏ", async () => {
  await chuanBi();
  const doi = (sua: (rows: unknown[], trang: number) => unknown[]): Deals => ({ ...m.deals,
    getDealsTrang: (async (ts: Parameters<Deals["getDealsTrang"]>[0]) => {
      const t = await m.deals.getDealsTrang(ts);
      return t && { ...t, rows: sua(t.rows, ts.page) };
    }) as Deals["getDealsTrang"] });
  const boCan = (await cacDong(m.deals)).at(-1)!.offerId;
  await assert.rejects(kiemAc1(doi((rows) => rows.filter((d) => (d as { offerId: string }).offerId !== boCan))),
    new RegExp(`CG22-AC-1 sót 1/\\d+ căn chưa xét: ${boCan}$`));
  await assert.rejects(kiemAc1(doi((rows, trang) => (trang === 1 ? [...rows, rows[0]] : rows))), /CG22-AC-1 căn xét không đúng hai chế độ/);
});

test("CG22-AC-1 đột biến bỏ cờ suyRa trong getCanCungTieuChi — đỏ", async () => {
  await chuanBi();
  const lib = await banChep([SUA_TAP]);
  await assert.rejects(() => kiemAc1(lib), /CG22-AC-1 \S+ (cùng tiêu chí|chỉ phường): (tab \d+ ≠ tong \d+|tab \d+ ≠ số dòng \d+|tong \d+ ≠ kỳ vọng \d+)/,
    "CG22-AC-1 đột biến bỏ cờ suyRa không đỏ đúng thông điệp");
});

// ---------- AC-2 ----------
async function kiemAc2(lib: Deals) {
  const tap = await tapDocLap();
  const goc = tap.find((r) => r.offer === "s-a-0")!;
  const ky = cungDocLap(goc, tap, false);
  const dong = (await cacDong(lib)).find((d) => d.offerId === "s-a-0");
  assert.ok(dong, "CG22-AC-2 s-a-0 không có trên danh sách");
  const kq = (await qua(() => lib.getCanCungTieuChi("s-a-0", TS(), false)))!;
  if (kq.rows.length === 0 && dong.cung.tieuChi > 0) throw new Error(`CG22-AC-2 s-a-0: tab rỗng khi dòng báo ${dong.cung.tieuChi}`);
  assert.ok(ky.length > 0, "CG22-AC-2 fixture: s-a-0 phải có căn cùng tiêu chí");
  assert.equal(kq.tong, ky.length, "CG22-AC-2 s-a-0: tong lệch kỳ vọng");
  const ma = kq.rows.map((d) => d.offerId);
  assert.deepEqual(ma, ky.slice(0, 20).map((r) => r.offer), "CG22-AC-2 s-a-0: dãy mã hay thứ tự lệch");
  assert.ok(!ma.includes("s-a-0"), "CG22-AC-2 s-a-0: danh sách chứa chính căn đang xem");
  assert.ok(ma.some((x) => SUY_RA.has(x)) && ma.some((x) => !SUY_RA.has(x)), `CG22-AC-2 s-a-0: phải có cả căn suy ra và căn hạng thật: ${ma.join(",")}`);
}

test("CG22-AC-2 mở chính một căn suy ra: tab không rỗng, đúng dãy", async () => {
  await chuanBi();
  await kiemAc2(m.deals);
});

test("CG22-AC-2 đột biến bỏ cờ suyRa — đỏ", async () => {
  await chuanBi();
  const lib = await banChep([SUA_TAP]);
  await assert.rejects(() => kiemAc2(lib), /CG22-AC-2 s-a-0: tab rỗng khi dòng báo \d+/, "CG22-AC-2 đột biến không đỏ đúng thông điệp");
});

// ---------- AC-3 ----------
async function kiemAc3(sau: Deals) {
  const truoc = await banTruoc();
  const tap = await tapDocLap();
  const theoMa = new Map(tap.map((r) => [r.offer, r]));
  let doi = 0, giu = 0;
  for (const { offerId } of await cacDong(sau)) {
    const goc = theoMa.get(offerId)!;
    if (goc.suy) continue;
    for (const chiPhuong of CHE_DO) {
      const [a, b] = await Promise.all([qua(() => truoc.getCanCungTieuChi(offerId, TS(), chiPhuong)), qua(() => sau.getCanCungTieuChi(offerId, TS(), chiPhuong))]);
      const ve = (x: typeof a) => ({ tong: x!.tong, moTa: x!.moTa, bo: x!.bo, ma: x!.rows.map((d) => d.offerId) });
      if (cungDocLap(goc, tap, chiPhuong).some((r) => r.suy)) { if (JSON.stringify(ve(a)) !== JSON.stringify(ve(b))) doi++; continue; }
      const [va, vb] = [ve(a), ve(b)];
      for (const k of ["tong", "moTa", "bo", "ma"] as const) {
        if (JSON.stringify(va[k]) !== JSON.stringify(vb[k])) throw new Error(`CG22-AC-3 ${offerId} ${ten(chiPhuong)}: ${k} ${JSON.stringify(vb[k])} ≠ trước hàng ${JSON.stringify(va[k])}`);
      }
      giu++;
    }
  }
  assert.ok(giu > 0, "CG22-AC-3 fixture: không căn nào thuộc nhóm giữ nguyên");
  assert.ok(doi > 0, "CG22-AC-3 đối chứng: bản trước hàng không lệch căn nào — phép so không đo được gì");
}

test("CG22-AC-3 căn không có căn suy ra cùng tiêu chí giữ nguyên số và danh sách trước hàng", async () => {
  await chuanBi();
  await kiemAc3(m.deals);
});

test("CG22-AC-3 đột biến bỏ diện tích của căn đang xem — đỏ", async () => {
  await chuanBi();
  const lib = await banChep([[`  const can = locCungTieuChi(dongSo(goc), nhe.map(dongSo), chiPhuong);`,
    `  const can = locCungTieuChi({ ...dongSo(goc), areaM2: null }, nhe.map(dongSo), chiPhuong);`]]);
  await assert.rejects(() => kiemAc3(lib), /CG22-AC-3 \S+ cùng tiêu chí: (tong|ma) /, "CG22-AC-3 đột biến không đỏ đúng thông điệp");
});

// evals E3 khai đột biến «đổi thứ tự sắp (bỏ khoá mã căn)» (S4 vòng 4 góp ý 1 và 3: tệp test thiếu). Hai căn bằng nhau ở cờ cần xác minh và
// mức giảm thì chỉ khoá mã căn quyết thứ tự; trong giao dịch, căn mã lớn được hạng phần trăm nhỏ hơn để bước đọc nhẹ đưa nó lên trước.
test("CG22-AC-3 đột biến đổi thứ tự sắp (bỏ khoá mã căn) — đỏ", async () => {
  await chuanBi();
  const [nho, lon] = ["a-10", "a-11"];
  await c.query("BEGIN");
  try {
    await c.query("UPDATE offer_price_rank SET hang_pct = CASE offer_id WHEN $1 THEN 50 ELSE 0.1 END WHERE offer_id = ANY($2::text[])", [nho, [nho, lon]]);
    const tap = new Map((await tapDocLap()).map((r) => [r.offer, r]));
    const [x, y] = [tap.get(nho), tap.get(lon)];
    assert.ok(x && y && x.can === nho && y.can === lon && x.can < y.can && x.suspect === y.suspect && x.duoi === y.duoi && x.area === y.area,
      "CG22-AC-3 tiền đề: hai căn phải cùng phường, cùng cờ, cùng mức giảm — chỉ khác mã");
    await kiemAc3(m.deals); // đối chứng dương trên đúng dữ liệu này: bản thật vẫn giữ thứ tự
    const lib = await banChep([], [[" || (a.canKey < b.canKey ? -1 : a.canKey > b.canKey ? 1 : 0));", ");"]]);
    await assert.rejects(() => kiemAc3(lib), /CG22-AC-3 \S+ cùng tiêu chí: ma /, "CG22-AC-3 đột biến thứ tự không đỏ đúng thông điệp");
  } finally { await c.query("ROLLBACK"); }
});

// ---------- AC-4 ----------
async function kiemAc4(lib: Deals) {
  // Cỡ trang 500: tab Còn thiếu của tập thử có hơn 15 căn (cỡ mặc định của TS) — vòng 2 đỏ «s-b-0 không có ở tab» vì nằm trang 2.
  const thieu = (await qua(() => m.deals.getDealsTrang(TS({ tab: "thieu", size: 500 }))))!;
  const bang = new Map(thieu.rows.map((d) => [d.offerId, d]));
  for (const ma of ["s-a-0", "h-that"]) {
    const kq = (await qua(() => lib.getCanCungTieuChi(ma, TS(), true)))!;
    const suy = kq.rows.filter((d) => SUY_RA.has(d.offerId));
    if (suy.length === 0) throw new Error(`CG22-AC-4 ${ma}: tab không có dòng suy ra`);
    for (const d of suy) {
      if (!d.khoangSuyRa) throw new Error(`CG22-AC-4 ${d.offerId} thiếu khoangSuyRa`);
      assert.equal(d.khoangSuyRa.nhan, "gia-tot-suy-ra", `CG22-AC-4 ${d.offerId} nhãn`);
      assert.equal(d.discountPct, d.khoangSuyRa.duoiPct, `CG22-AC-4 ${d.offerId} mức giảm không phải đầu đắt`);
      assert.equal(d.suspect, d.khoangSuyRa.canXacMinh === true, `CG22-AC-4 ${d.offerId} cờ cần xác minh`);
      const b = bang.get(d.offerId);
      assert.ok(b, `CG22-AC-4 ${d.offerId} không có ở tab Còn thiếu của bảng`);
      assert.deepEqual({ k: d.khoangSuyRa, p: d.discountPct, s: d.suspect }, { k: b.khoangSuyRa, p: b.discountPct, s: b.suspect }, `CG22-AC-4 ${d.offerId} lệch dòng của bảng`);
      const h = m.deals.dealHang(m.deals.dealTheoVai(d, { lienHe: false, noiDung: false }), { xemNoiDung: false, mayThu: true });
      assert.equal(h.khoangSuyRa?.nhan, "gia-tot-suy-ra", `CG22-AC-4 ${d.offerId} mất khoảng sau lọc theo vai`);
    }
  }
}

test("CG22-AC-4 dòng suy ra trong tab mang khoảng như dòng của bảng", async () => {
  await chuanBi();
  await kiemAc4(m.deals);
});

test("CG22-AC-4 đột biến bỏ ganKhoangSuyRa — đỏ", async () => {
  await chuanBi();
  const lib = await banChep([SUA_KHOANG]);
  await assert.rejects(() => kiemAc4(lib), /CG22-AC-4 s-\S+ thiếu khoangSuyRa/, "CG22-AC-4 đột biến không đỏ đúng thông điệp");
});

// ---------- AC-5 ----------
const BA_CAN = ["h-that", "a-10", "s-a-0"];
const coBang121 = async () => (await c.query("SELECT to_regclass('offer_inferred_price_range') IS NOT NULL AS co")).rows[0].co as boolean;
async function kiemAc5(lib: Deals, ca: "vang" | "rong") {
  const truoc = await banTruoc();
  await c.query("BEGIN");
  try {
    assert.equal(await coBang121(), true, `CG22-AC-5 ${ca} tiền đề: bảng 121 phải có trước khi đổi`);
    if (ca === "vang") {
      await c.query("ALTER TABLE offer_inferred_price_range RENAME TO offer_inferred_price_range_tam");
      await c.query("ALTER TABLE inferred_label_backtest RENAME TO inferred_label_backtest_tam");
      assert.equal(await coBang121(), false, "CG22-AC-5 vang tiền đề: bảng offer_inferred_price_range phải vắng trong DB của ca");
      assert.equal(await qua(() => lib.coBangSuyRa()), false, "CG22-AC-5 bảng vắng: coBangSuyRa phải false");
    } else {
      await c.query("DELETE FROM offer_inferred_price_range");
    }
    for (const ma of BA_CAN) for (const chiPhuong of CHE_DO) {
      let b;
      try { b = (await qua(() => lib.getCanCungTieuChi(ma, TS(), chiPhuong)))!; } catch (e) {
        throw new Error(`CG22-AC-5 ${ca} ${ma} ${ten(chiPhuong)}: lỗi ${(e as { code?: string }).code ?? (e as Error).message}`);
      }
      const a = (await qua(() => truoc.getCanCungTieuChi(ma, TS(), chiPhuong)))!;
      if (b.rows.some((d) => d.khoangSuyRa)) throw new Error(`CG22-AC-5 ${ca} ${ma}: có dòng suy ra`);
      const ve = (x: typeof a) => JSON.stringify({ tong: x.tong, ma: x.rows.map((d) => d.offerId) });
      if (ve(a) !== ve(b)) throw new Error(`CG22-AC-5 ${ca} ${ma} ${ten(chiPhuong)}: ${ve(b)} ≠ trước hàng ${ve(a)}`);
    }
  } finally { await c.query("ROLLBACK"); }
}

test("CG22-AC-5 cloud không bảng và bảng rỗng: như trước hàng", async () => {
  await chuanBi();
  await kiemAc5(m.deals, "vang");
  await kiemAc5(m.deals, "rong");
  const co = (await qua(() => m.deals.getCanCungTieuChi("h-that", TS(), true)))!;
  assert.ok(co.rows.some((d) => d.khoangSuyRa), "CG22-AC-5 đối chứng: bảng đầy đủ mà không có dòng suy ra");
});

// Mã lỗi ghim: 25P02. Lỗi gốc là 42P01 (thiếu bảng), nhưng ca chạy trong giao dịch: app thử lại câu cloud ngay sau lỗi nên test chỉ thấy
// «giao dịch đã hỏng» (M5 đo ở 12ddd4251). Phép kiểm bảng vắng trong kiemAc5 giữ cho mã này chỉ có thể do thiếu bảng của ca.
test("CG22-AC-5 đột biến luôn hợp tin suy ra — đỏ ở ca bảng vắng", async () => {
  await chuanBi();
  const lib = await banChep([[`  const suyRa = await coBangSuyRa();
  const { rows: nhe, mayThu }`, `  const suyRa = true;
  const { rows: nhe, mayThu }`]]);
  await assert.rejects(() => kiemAc5(lib, "vang"), /CG22-AC-5 vang h-that cùng tiêu chí: lỗi 25P02$/, "CG22-AC-5 đột biến không đỏ đúng thông điệp");
});
