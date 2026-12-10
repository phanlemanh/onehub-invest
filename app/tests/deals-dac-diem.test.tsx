// deals-dac-diem.test.tsx — hồ sơ huong-view-noi-that (CG12) E5 · AC-5, E6 · AC-6, E7 · AC-7: lọc /ops/deals theo hướng, view, nội thất,
// pháp lý ở máy chủ và số phủ của thanh lọc. DB thử trắng dựng từ db/migrations của nhánh (fixture CG10), hạng do chính bước chấm
// xepHangGia ghi; kỳ vọng tính độc lập bằng SQL viết riêng trong tệp này. Số là số bịa; không tên nguồn thật.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import { renderToStaticMarkup } from "react-dom/server";
import type pg from "pg";

import { DealsBoLocKhiLoi } from "../src/components/ops/deals-grid";
import { docThamSoDeal, LOC_DAC_DIEM, MA_DAC_DIEM, type ThamSoDeal, type TrucDacDiem, urlThamSoDeal } from "../src/lib/deals-chi-tiet";

const ngoai = (rel: string) => import(pathToFileURL(join(import.meta.dirname, rel)).href);
process.env.DATABASE_URL ??= "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_hvnapp_khong_dung";

const nap = async () => ({
  fx: await ngoai("../../pipeline/scripts/gia-tot-du-an-fixture.itest.mjs"),
  xep: (await ngoai("../../pipeline/xep-hang-gia.mjs")).xepHangGia as (c: pg.Client, o?: object) => Promise<unknown>,
  deals: await import("../src/lib/deals"),
  pool: (await import("../src/lib/db")).pool,
});
let m: Awaited<ReturnType<typeof nap>>;
let c: pg.Client;
const M = 1_000_000;
const P = (w: string) => `vn-hvn-${w}`;
const TINH = "vn-hvn-tinh";
const TS = (p: Partial<ThamSoDeal> = {}): ThamSoDeal => ({ location: null, project: null, type: null, kind: "sale", tab: "all", page: 1, size: 15, ...p });

let quaSau = 0;
let quaGoc: typeof m.pool.query | null = null;
async function qua<T>(fn: () => Promise<T>): Promise<T> {
  if (quaSau++ === 0) {
    quaGoc = m.pool.query;
    m.pool.query = ((...a: unknown[]) => (c.query as (...x: unknown[]) => unknown)(...a)) as typeof m.pool.query;
  }
  try { return await fn(); } finally { if (--quaSau === 0) m.pool.query = quaGoc!; }
}
let dotBien: typeof m.deals | null = null;
const dl = () => dotBien ?? m.deals;
const doc = (t: ThamSoDeal) => qua(() => dl().getDealsTrang(t)).then((r) => r!);
async function hetTrang(t: ThamSoDeal) {
  const dau = await doc({ ...t, page: 1 });
  const ma = dau.rows.map((d) => d.offerId);
  for (let p = 2; p <= Math.ceil(dau.trang.tong / t.size); p++) ma.push(...(await doc({ ...t, page: p })).rows.map((d) => d.offerId));
  return { dau, ma };
}
/** Chép lib/deals.ts, thay đúng một đoạn, chạy `fn` trên bản chép: ca phải đỏ đúng thông điệp. */
async function phaiDo(tu: string, thanh: string, fn: () => Promise<void>, thongDiep: RegExp) {
  const goc = readFileSync(join(import.meta.dirname, "../src/lib/deals.ts"), "utf8");
  assert.ok(goc.includes(tu), `đột biến không áp được: ${tu}`);
  const lib = join(import.meta.dirname, "../src/lib");
  const nha = mkdtempSync(join(tmpdir(), "hvn-dot-bien-"));
  const tep = join(nha, "deals.ts");
  writeFileSync(tep, goc.replace(tu, thanh).replace(/from "\.\/([\w./-]+)"/g, (_m, ten: string) => `from "${pathToFileURL(join(lib, `${ten}.ts`)).href}"`));
  try {
    dotBien = await import(pathToFileURL(tep).href);
    await assert.rejects(fn, thongDiep);
  } finally {
    dotBien = null;
    rmSync(nha, { recursive: true, force: true });
  }
}

// Mẫu gán bốn cột theo số thứ tự tin — đủ tổ hợp có/thiếu từng cột và view hai mã.
const HUONG = ["east", "west", "south", "north", "northeast", "southeast", "northwest", "southwest", null];
const VIEW: (string[] | null)[] = [["lake", "river"], ["lake"], ["park_greenbelt"], null, null];
// Nội thất: cột mang năm chữ nguồn (furnished_level, TS1 169); ô lọc là ba mức. Bảng mức viết tay ở đây, độc lập với MUC_NOI_THAT.
const NOI_THAT = ["noi_that_day_du", "hoan_thien_co_ban", null, "ban_giao_tho", "noi_that_cao_cap", null, "nha_trong"];
const MUC_DOC_LAP: Record<string, string> = { noi_that_cao_cap: "furnished", noi_that_day_du: "furnished", hoan_thien_co_ban: "partially",
  ban_giao_tho: "unfurnished", nha_trong: "unfurnished" };
const PHAP_LY = ["da_co_so", null, "dang_cho_so", "hop_dong_mua_ban"];

before(async () => {
  m = await nap();
  await m.fx.dungMau();
  c = await m.fx.dbCa();
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', 'Tỉnh HVN', 'vn')`, [TINH]);
  for (const w of ["a1", "a2"]) await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, $2, 'submarket', $1, 'vn')`, [P(w), TINH]);
  let i = 0;
  const gan = async (id: string) => {
    const k = i++;
    await c.query(`UPDATE sale_offer_records SET direction_faces = $2, "view" = $3, furnished = $4, documents_available = $5 WHERE offer_id = $1`,
      [id, HUONG[k % HUONG.length], VIEW[k % VIEW.length], NOI_THAT[k % NOI_THAT.length], PHAP_LY[k % PHAP_LY.length]]);
  };
  for (let j = 0; j < 60; j++) { await m.fx.tin(c, { id: `h-a-${j}`, phuong: P(j % 2 ? "a1" : "a2"), m2: 60, perm2: Math.round((40 + 0.3 * j) * M) }); await gan(`h-a-${j}`); }
  for (let j = 0; j < 30; j++) { await m.fx.tin(c, { id: `h-n-${j}`, loai: "house", phuong: P("a1"), m2: 80, perm2: (60 + j) * M }); await gan(`h-n-${j}`); }
  for (let j = 0; j < 30; j++) { await m.fx.tin(c, { id: `h-r-${j}`, kind: "rent_lt", phuong: P("a2"), m2: 60, perm2: (200 + 10 * j) * 1000 }); await gan(`h-r-${j}`); }
  await m.xep(c, { log: () => {} });
});
after(async () => { await m.fx.donHet(); await m.pool.end().catch(() => {}); });

type DongDocLap = { offer_id: string; property_type: string; area_id: string; direction_faces: string | null; view: string[] | null; furnished: string | null; documents_available: string | null };
/** Phạm vi độc lập: tin có hạng trong tập của danh sách (5–50% dưới trung vị), theo kind, loại, vị trí. Fixture không gộp căn. */
async function phamVi(t: ThamSoDeal): Promise<DongDocLap[]> {
  const { rows } = await c.query(
    `SELECT o.offer_id, o.property_type, o.area_id, o.direction_faces, o."view", o.furnished, o.documents_available
       FROM offer_price_rank h JOIN sale_offers o ON o.offer_id = h.offer_id
      WHERE h.kind = $1 AND h.nhan IS NOT NULL AND h.duoi_trung_vi_pct BETWEEN 5 AND 50
        AND ($2::text IS NULL OR o.property_type = $2) AND ($3::text IS NULL OR o.area_id = $3)`,
    [t.kind === "rent" ? "rent_lt" : "sale", t.type, t.location]);
  // `furnished` của dòng độc lập là MỨC lọc (như danh sách đếm), quy từ chữ nguồn bằng bảng viết tay.
  return (rows as DongDocLap[]).map((r) => ({ ...r, furnished: r.furnished === null ? null : MUC_DOC_LAP[r.furnished] ?? null }));
}
const khop = (r: DongDocLap, t: ThamSoDeal) => (!t.direction || r.direction_faces === t.direction)
  && (!t.view || (r.view ?? []).includes(t.view)) && (!t.furnished || r.furnished === t.furnished) && (!t.legal || r.documents_available === t.legal);

/** Ma trận viết trước: bốn ô × (mã có tin, mã 0 tin) × (kind, loại, vị trí). Trả ô sai, thông điệp gọi tên tham số. */
async function maTranLoc(): Promise<string[]> {
  const sai: string[] = [];
  const MAU: Partial<ThamSoDeal>[] = [{ direction: "east" }, { direction: "southwest" }, { view: "lake" }, { view: "river" }, { view: "pool" },
    { furnished: "partially" }, { furnished: "unfurnished" }, { furnished: "negotiable" }, { legal: "da_co_so" }, { legal: "khong_co_so" },
    { view: "lake", furnished: "furnished" }];
  const PHAM_VI: Partial<ThamSoDeal>[] = [{}, { type: "apartment" }, { type: "house" }, { location: P("a1") }, { kind: "rent" }];
  for (const loc of MAU) for (const pv of PHAM_VI) {
    const t = TS({ ...pv, ...loc });
    const ky = (await phamVi(t)).filter((r) => khop(r, t)).map((r) => r.offer_id).sort();
    const { dau, ma } = await hetTrang(t);
    const ten = Object.entries(loc).map(([k, v]) => `${k}=${v}`).join("&") + (Object.keys(pv).length ? ` · ${JSON.stringify(pv)}` : "");
    if (dau.trang.tong !== ky.length) sai.push(`${ten}: tổng ${dau.trang.tong}, cần ${ky.length}`);
    else if (JSON.stringify([...ma].sort()) !== JSON.stringify(ky)) sai.push(`${ten}: tập tin khác kỳ vọng`);
  }
  return sai;
}

test("HVN-AC-5 lọc theo trang: bốn tham số × có/thiếu × kind, vị trí, loại hình — danh sách, tổng và trang đúng", { timeout: 600_000 }, async () => {
  assert.ok((await phamVi(TS())).length >= 5, "fixture: phạm vi bán quá nhỏ — thước mù");
  const sai = await maTranLoc();
  assert.deepEqual(sai, [], `HVN-AC-5: ô sai — ${sai.join(" · ")}`);
});

test("HVN-AC-5 mã sai bị bỏ qua", { timeout: 300_000 }, async () => {
  const t = docThamSoDeal({ direction: "east-ish", view: "sea", furnished: "full", legal: "so_do" });
  for (const { thamSo } of LOC_DAC_DIEM) assert.equal(t[thamSo] ?? null, null, `HVN-AC-5: mã sai của ${thamSo} không bị bỏ`);
  const a = await hetTrang({ ...t, page: 1 });
  const b = await hetTrang(TS());
  assert.deepEqual(a.ma, b.ma, "HVN-AC-5: tham số sai mã làm đổi danh sách");
});

test("HVN-AC-5 round-trip urlThamSoDeal", () => {
  const sp = { direction: "southeast", view: "lake", furnished: "partially", legal: "dang_cho_so", type: "apartment", kind: "rent" };
  const t = docThamSoDeal(sp);
  const url = urlThamSoDeal(t);
  const lai = docThamSoDeal(Object.fromEntries(new URL(url, "http://x").searchParams));
  assert.deepEqual(lai, t, "HVN-AC-5: đọc lại URL không ra cùng tham số");
  for (const [k, v] of Object.entries(sp)) assert.ok(url.includes(`${k}=${v}`), `HVN-AC-5: URL thiếu ${k}`);
});

test("HVN-AC-5 chiều đỏ: bỏ điều kiện view thì nêu tham số view", { timeout: 600_000 }, async () => {
  // Giữ tham số $7 trong bản phá: bỏ hẳn cả vế thì Postgres không suy được kiểu của $7 và lỗi trước khi so danh sách.
  await phaiDo(`[ASSERTION_FIELD.view]: \`($7::text IS NULL OR $7 = ANY (dd."view"))\`,`, `[ASSERTION_FIELD.view]: \`($7::text IS NULL OR true)\`,`, async () => {
    const sai = await maTranLoc();
    assert.deepEqual(sai, [], `HVN-AC-5: ô sai — ${sai.join(" · ")}`);
  }, /view=/);
});

/** Số phủ độc lập của phạm vi: x/y và theo giá trị của từng trục. */
function phuDocLap(rows: DongDocLap[]) {
  const ra = {} as Record<TrucDacDiem, { x: number; y: number; theoGiaTri: Record<string, number> }>;
  for (const { truc } of LOC_DAC_DIEM) {
    const theo: Record<string, number> = Object.fromEntries(MA_DAC_DIEM[truc].map((x) => [x, 0]));
    let x = 0;
    for (const r of rows) {
      const v = truc === "view" ? r.view ?? [] : r[truc] === null ? [] : [r[truc] as string];
      if (v.length) x += 1;
      for (const k of v) theo[k] += 1;
    }
    ra[truc] = { x, y: rows.length, theoGiaTri: theo };
  }
  return ra;
}
async function soPhuDung(): Promise<string[]> {
  const sai: string[] = [];
  for (const pv of [{}, { type: "house" }, { location: P("a2") }, { kind: "rent" as const }]) {
    for (const loc of [{}, { furnished: "furnished" }]) {
      const t = TS({ ...pv, ...loc });
      const phu = (await doc(t)).trang.dacDiem?.phu;
      const ky = phuDocLap(await phamVi(t));
      if (JSON.stringify(phu) !== JSON.stringify(ky)) sai.push(`phạm vi ${JSON.stringify({ ...pv, ...loc })}: ${JSON.stringify(phu)} ≠ ${JSON.stringify(ky)}`);
    }
  }
  return sai;
}

test("HVN-AC-6 số phủ x/y và theo giá trị bằng câu đếm độc lập trong phạm vi", { timeout: 600_000 }, async () => {
  const sai = await soPhuDung();
  assert.deepEqual(sai, [], `HVN-AC-6: ${sai.join(" · ")}`);
});

test("HVN-AC-6 đang ẩn N = y − x", { timeout: 300_000 }, async () => {
  const t = TS({ furnished: "furnished" });
  const { phu } = (await doc(t)).trang.dacDiem!;
  const rows = await phamVi(t);
  assert.equal(phu!.furnished.y - phu!.furnished.x, rows.filter((r) => r.furnished === null).length, "HVN-AC-6: số đang ẩn khác số tin chưa có nội thất");
});

test("HVN-AC-6 chiều đỏ: đếm toàn bảng thì nêu phạm vi", { timeout: 600_000 }, async () => {
  await phaiDo("demPhuDacDiem((phamVi ?? { rows: nhe }).rows)",
    "demPhuDacDiem((await truyVan((o) => dealsNheSql({ ...o, suyRa, dacDiem }), [dieuKien[0], dieuKien[1], null, null, null, null, null, null, null])).rows)",
    async () => {
      const sai = await soPhuDung();
      assert.deepEqual(sai, [], `HVN-AC-6: ${sai.join(" · ")}`);
    }, /phạm vi/);
});

/** Lược đồ kiểu cloud chưa áp DDL bốn cột: đổi tên bốn cột của view tin rồi trả lại. */
async function cloudThieuCot<T>(fn: () => Promise<T>): Promise<T> {
  const COT = ["direction_faces", "furnished", "documents_available", "view"];
  for (const x of COT) await c.query(`ALTER VIEW sale_offers RENAME COLUMN "${x}" TO "${x}_tam"`);
  try { return await fn(); } finally {
    for (const x of COT) await c.query(`ALTER VIEW sale_offers RENAME COLUMN "${x}_tam" TO "${x}"`);
  }
}

test("HVN-AC-7 cloud thiếu bốn cột: rơi câu cloud, coDacDiem false, ẩn bốn ô, hiện dòng chỉ ở máy thu", { timeout: 300_000 }, async () => {
  const tongKhongLoc = (await phamVi(TS())).length; // đếm độc lập TRƯỚC khi đổi tên cột (câu đếm đọc bốn cột)
  await cloudThieuCot(async () => {
    assert.equal(await qua(() => m.deals.coCotDacDiem()), false, "HVN-AC-7: coCotDacDiem phải false khi thiếu cột");
    const t = TS({ furnished: "furnished" });
    const r = await doc(t);
    assert.deepEqual(r.trang.dacDiem, { co: false, phu: null }, "HVN-AC-7: trang phải báo không có bốn cột");
    assert.equal(r.trang.tong, tongKhongLoc, "HVN-AC-7: khi thiếu cột, tham số đặc điểm không được lọc");
    const html = renderToStaticMarkup(<DealsBoLocKhiLoi thamSo={t} dacDiem={r.trang.dacDiem} />);
    const dom = new JSDOM(html).window.document;
    for (const { nhan } of LOC_DAC_DIEM) assert.equal(dom.querySelector(`[aria-label="${nhan}"]`), null, `HVN-AC-7: ô ${nhan} vẫn hiện`);
    assert.match(dom.body.textContent ?? "", /chỉ có ở máy thu/, "HVN-AC-7: thiếu dòng «chỉ có ở máy thu»");
  });
  assert.equal(await qua(() => m.deals.coCotDacDiem()), true, "đối chứng: có cột thì coCotDacDiem true");
});

test("HVN-AC-6 thanh lọc dựng thật hiện «Có giá trị x / y tin» và «Đang ẩn N tin»", { timeout: 300_000 }, async () => {
  const t = TS({ furnished: "furnished" });
  const { dacDiem } = (await doc(t)).trang;
  const html = renderToStaticMarkup(<DealsBoLocKhiLoi thamSo={t} dacDiem={dacDiem} />);
  const dom = new JSDOM(html).window.document;
  const chu = dom.body.textContent ?? "";
  for (const { truc, nhan } of LOC_DAC_DIEM) {
    const p = dacDiem!.phu![truc];
    const o = dom.querySelector(`[data-slot="field"]:has([aria-label="${nhan}"])`)?.textContent ?? "";
    assert.ok(o.includes(`Có giá trị ${p.x} / ${p.y} tin`), `HVN-AC-6: ô ${nhan} thiếu «Có giá trị ${p.x} / ${p.y} tin»`);
  }
  const an = dacDiem!.phu!.furnished.y - dacDiem!.phu!.furnished.x;
  assert.ok(chu.includes(`Đang ẩn ${an} tin chưa có nội thất`), `HVN-AC-6: thiếu dòng «Đang ẩn ${an} tin chưa có nội thất»`);
});
