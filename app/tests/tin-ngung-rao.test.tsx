// tin-ngung-rao.test.tsx — GT22 tin-s03-ngung-rao AC-3, AC-5, AC-6, AC-7: tin S03 im quá 21 ngày vắng ở mọi nơi hiện tin của Ops, Invest và API,
// đăng lại thì có lại ngay. Trạng thái và hạng do chính bước trang-thai-chao.mjs và xep-hang-gia.mjs ghi, không chèn tay lý do.
// DB thử trắng dựng từ migration của nhánh. Mọi phép đo có chiều đỏ trên cùng dữ liệu. Số, tên, mã tin đều bịa.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import type pg from "pg";

import { CHU_LY_DO, type ThamSoDeal } from "../src/lib/deals-chi-tiet";
import { parseOfferFilters, type OfferFilters } from "../src/lib/offers-filters";

const GOC = join(import.meta.dirname, "../..");
const ngoai = (rel: string) => import(pathToFileURL(join(GOC, rel)).href);
process.env.DATABASE_URL ??= "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_gt22_khong_dung";
// Bộ dựng dữ liệu tự tạo DB trên máy chủ này: trỏ về đúng máy chủ của lượt, không về cổng mặc định 5433.
process.env.DBV_PG_SERVER ??= process.env.DATABASE_URL.split("?")[0].replace(/\/[^/]*$/, "");
process.env.LISTING_KEY_SECRET ??= "gt22-khoa-thu";
process.env.OPS_API_TOKEN ??= "gt22-token-thu";
const BAN_GOC = "b77b045bf";
const tepGoc = (tep: string) => execFileSync("git", ["show", `${BAN_GOC}:${tep}`], { cwd: GOC, encoding: "utf8" });

type Fx = Record<string, (...a: unknown[]) => Promise<unknown>>;
type Route = { request: (u: string) => Response | Promise<Response> };
type Invest = typeof import("../src/lib/offers-public");
let fx: Fx, toaFx: Fx, c: pg.Client, invest: Invest, listings: Route;
let deals: typeof import("../src/lib/deals"), deToa: typeof import("../src/lib/deals-toa");
let getDeals: (r: Request) => Promise<Response>, getOffers: (r: Request) => Promise<Response>;
let pool: typeof import("../src/lib/db").pool, poolApi: pg.Pool;
let chayTrangThai: (c: pg.Client) => Promise<unknown>, xep: (c: pg.Client, o?: object) => Promise<unknown>;
let duAn: string, toaKhoa: string;
/** Phép đổi câu SQL cho chiều đỏ: bỏ một vế của mã đang chạy. */
let doi: { ben: "app" | "api"; tu: string; thanh: string } | null = null;
let soLanDoi = 0;

const M = 1_000_000, NGAY = 86_400_000, TINH = "vn-gt22tinh", W = "vn-gt22tinh-a1", TOKEN = { headers: { authorization: `Bearer ${process.env.OPS_API_TOKEN}` } };
const NR = { ban: "offer_nr-ban", thue: "offer_nr-thue" }, RE = { ban: "offer_re-ban", thue: "offer_re-thue" }, TAT_NR = Object.values(NR);
const loc = (p: Partial<OfferFilters> = {}): OfferFilters => ({ ...parseOfferFilters(new URLSearchParams()), limit: 100, ...p });
const TS = (kind: "sale" | "rent", p: Partial<ThamSoDeal> = {}): ThamSoDeal => ({ location: null, project: null, type: null, kind, tab: "all", page: 1, size: 100 as ThamSoDeal["size"], ...p });
const im = { log: () => {} };

/** Bài của một tin (chữ riêng để không bị gom cùng căn), gắn dự án và toà. */
async function bai(id: string, luc: number, nhom = "nhóm tin") {
  const chu = Array.from({ length: 12 }, (_, i) => `${id.slice(6)}tu${i}`).join(" ");
  await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, group_name, sender_id, posted_at) VALUES ($1, 'hanoi__gt22__1', $2, $3, $4, $5)`,
    [`${id}-b0`, chu, nhom, `tk-${id}`, new Date(luc).toISOString()]);
}
async function tin(id: string, loai: "sale" | "rent_lt", gia: { perm2?: number; gia?: number }, ngayIm = 0) {
  const luc = Date.now() - 2 * 3600e3 - ngayIm * NGAY;
  await fx.tin(c, { id, duAn: Number(duAn), phuong: W, kind: loai, m2: 60, pn: 2, lastSeen: new Date(luc).toISOString(), ...gia });
  await c.query(`UPDATE sale_offer_records SET seller_ref = $2, seller_phone = '+84900000022', seller_name = 'Người Thử', direction_faces = 'east', originating_system_key = $1 || '-b0' WHERE offer_id = $1`, [id, `tk-${id}`]);
  await bai(id, luc);
  await c.query(`INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, observed_at, rule_id)
    VALUES ('S03:' || $1 || '-b0', 'universal_property_id', (SELECT upi FROM buildings WHERE building_key = $2), 'observed', 'e1_rule', now(), 'ghep-toa-cot')`, [id, toaKhoa]);
}

before(async () => {
  fx = await ngoai("pipeline/scripts/gia-tot-du-an-fixture.itest.mjs");
  toaFx = await ngoai("pipeline/scripts/gia-tot-toa-fixture.itest.mjs");
  ({ chay: chayTrangThai } = await ngoai("pipeline/trang-thai-chao.mjs"));
  ({ xepHangGia: xep } = await ngoai("pipeline/xep-hang-gia.mjs"));
  invest = await import("../src/lib/offers-public");
  deals = await import("../src/lib/deals");
  deToa = await import("../src/lib/deals-toa");
  getDeals = (await import("../src/app/api/v1/deals/route")).GET;
  getOffers = (await import("../src/app/api/v1/offers/route")).GET;
  pool = (await import("../src/lib/db")).pool;
  poolApi = (await ngoai("data-api/src/db/client.ts")).pool;
  listings = (await ngoai("data-api/src/routes/listings.ts")).listingsRoute;
  await fx.dungMau();
  c = (await fx.dbCa()) as pg.Client;
  const qua = (ben: "app" | "api") => ((sql: unknown, ...a: unknown[]) => {
    if (doi?.ben === ben && typeof sql === "string" && sql.includes(doi.tu)) { soLanDoi++; sql = sql.replaceAll(doi.tu, doi.thanh); }
    return (c.query as (...x: unknown[]) => unknown)(sql, ...a);
  });
  pool.query = qua("app") as typeof pool.query;
  poolApi.query = qua("api") as typeof poolApi.query;
  await c.query("SET jit = off");
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', 'Tỉnh thử', 'vn'), ($2, $1, 'submarket', 'a1', 'vn')`, [TINH, W]);
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('hanoi__gt22__1', 'hanoi', 'gt22', '{}'::jsonb)`);
  // Kênh S03 sống đều từ 60 ngày trước tới giờ: không quãng đứt nào.
  await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, group_name, posted_at)
    SELECT 'nen-' || g::text, 'hanoi__gt22__1', 'chữ nền', 'nhóm tin', g FROM generate_series(now() - interval '60 days', now(), interval '3 hours') g`);
  duAn = String(await fx.duAn(c, { ten: "Khu thử GT22" }));
  const pk = await toaFx.nut(c, { loai: "subzone", cha: Number(duAn) });
  toaKhoa = ((await toaFx.toa(c, pk)) as { bk: string }).bk;
  for (let i = 0; i < 20; i++) {
    const so = String(i).padStart(2, "0");
    await tin(`offer_nen-ban-${so}`, "sale", { perm2: (50 + i / 2) * M });
    await tin(`offer_nen-thue-${so}`, "rent_lt", { gia: (12 + i / 5) * M });
  }
  await tin(RE.ban, "sale", { perm2: 40 * M });
  await tin(RE.thue, "rent_lt", { gia: 9 * M });
  // Cùng giá với tin rẻ đang rao, im 25 ngày: từng mang nhãn giá tốt.
  await tin(NR.ban, "sale", { perm2: 40 * M }, 25);
  await tin(NR.thue, "rent_lt", { gia: 9 * M }, 25);
  await xep(c, im);
  const { rows } = await c.query(`SELECT offer_id FROM offer_price_rank WHERE nhan IS NOT NULL AND offer_id = ANY($1)`, [[...TAT_NR, ...Object.values(RE)]]);
  assert.equal(rows.length, 4, "GT22 thước mù: bốn tin rẻ phải mang nhãn trước lượt trạng thái");
  await chayTrangThai(c);
  await xep(c, im);
  assert.deepEqual(await trangThaiCua(TAT_NR), ["withdrawn", "withdrawn"], "GT22 thước mù: hai tin im 25 ngày chưa thành ngừng rao");
});
after(async () => { await fx?.donHet(); await Promise.all([pool?.end(), poolApi?.end()].map((p) => p?.catch(() => {}))); });

const trangThaiCua = async (ids: string[]) => (await c.query(`SELECT offer_status AS s FROM sale_offer_records WHERE offer_id = ANY($1) ORDER BY offer_id`, [ids])).rows.map((r) => r.s as string);
/** Chạy fn trong giao dịch rồi trả DB về như cũ. */
async function thu<T>(fn: () => Promise<T>): Promise<T> {
  await c.query("BEGIN");
  try { return await fn(); } finally { await c.query("ROLLBACK"); invest.quenDai(); }
}
async function doiVe<T>(d: NonNullable<typeof doi>, fn: () => Promise<T>): Promise<T> {
  doi = d; soLanDoi = 0;
  try {
    const kq = await fn();
    assert.ok(soLanDoi > 0, `chiều đỏ không áp được: không câu nào của ${d.ben} mang vế ấy`);
    return kq;
  } finally { doi = null; }
}
const api = async (q: string, route: Route = listings) => (await (await route.request(q)).json()) as { data: { listingKey: string }[]; meta: { total: number } };

// ---- AC-3 ----
const VE_NGAY = "o.last_seen < now() - interval '21 days' AND ";
async function dangLai() {
  await c.query(`UPDATE sale_offer_records SET last_seen = now() WHERE offer_id = $1`, [NR.ban]);
  const invs = (await invest.getPublicOffers(TINH, loc(), true)).rows.map((r) => r.offerId);
  const apis = (await api("/?kind=sale&limit=200")).data.map((r) => r.listingKey);
  const noiBo = ((await (await getOffers(new Request("http://x/api/v1/offers?limit=200", TOKEN))).json()) as { rows: { offer_id: string }[] }).rows.map((r) => r.offer_id);
  const an = [invs.includes(NR.ban) ? null : "Invest", apis.includes(NR.ban) ? null : "API", noiBo.includes(NR.ban) ? null : "API nội bộ"].filter(Boolean);
  assert.deepEqual(an, [], `GT22-AC-3 tin đăng lại còn bị ẩn: ${an.join(", ")}`);
}
test("GT22-AC-3 tin đăng lại hiện ngay khi chưa lượt nào chạy, rồi về đang rao và có lại hạng; bỏ vế ngày thì đỏ", { timeout: 120_000 }, async () => {
  await thu(async () => {
    await dangLai();
    await chayTrangThai(c);
    assert.deepEqual(await trangThaiCua([NR.ban]), ["active"], "GT22-AC-3 tin đăng lại chưa về đang rao");
    const { rows: pb } = await c.query(`SELECT retract_reason AS ly, retracted_at IS NOT NULL AS rut FROM field_assertions WHERE rule_id = 'khong-thay-lai:' || $1`, [NR.ban]);
    assert.deepEqual(pb, [{ ly: "thay-lai", rut: true }], "GT22-AC-3 phát biểu luật chưa rút");
    await xep(c, { ...im, savepoint: true });
    const { rows: h } = await c.query(`SELECT nhan, cap, nut, n, hang_pct, duoi_trung_vi_pct, ly_do FROM offer_price_rank WHERE offer_id = ANY($1)`, [[NR.ban, RE.ban]]);
    assert.ok(h[0].nhan, "GT22-AC-3 tin đăng lại không có lại nhãn");
    assert.deepEqual(h[0], h[1], "GT22-AC-3 hạng của tin đăng lại khác tin cùng giá");
  });
  for (const [ben, muon] of [["app", /GT22-AC-3 tin đăng lại còn bị ẩn: Invest, API nội bộ$/], ["api", /GT22-AC-3 tin đăng lại còn bị ẩn: API$/]] as const) {
    await assert.rejects(thu(() => doiVe({ ben, tu: VE_NGAY, thanh: "" }, dangLai)), muon);
  }
});
test("GT22-AC-3 số ngày ở app và data-api khớp ngưỡng của migration", async () => {
  const { rows: [r] } = await c.query(`SELECT ngung_rao_sau_ngay('S03') AS n, ngung_rao_sau_ngay('S05') AS n5, ngung_rao_sau_ngay('S06') AS n6`);
  assert.deepEqual([r.n5, r.n6], [null, null]);
  for (const tep of ["app/src/lib/offers-public.ts", "data-api/src/routes/listings.ts"]) {
    assert.ok(readFileSync(join(GOC, tep), "utf8").includes(`NOT (o.last_seen < now() - interval '${r.n} days' AND EXISTS (SELECT 1 FROM offer_price_rank nr`), `${tep}: số ngày lệch ngưỡng ${r.n} của migration`);
  }
});

// ---- AC-5: nơi hiện căn giá tốt ----
/** Tin mang nhãn của một loại, đếm từ bảng, không qua mã của app. Câu đếm riêng loại tin im quá 21 ngày theo ngày thấy cuối. */
const maGiaTot = async (kind: string) => (await c.query(`SELECT h.offer_id FROM offer_price_rank h JOIN sale_offer_records r USING (offer_id)
  WHERE h.kind = $1 AND h.nhan IS NOT NULL AND h.duoi_trung_vi_pct BETWEEN 5 AND 50 AND r.last_seen >= now() - interval '21 days' ORDER BY 1`, [kind])).rows.map((r) => r.offer_id as string);

/** Mọi nơi hiện căn giá tốt; trả tên nơi lệch. */
async function kiemGiaTot(): Promise<string[]> {
  const loi = new Set<string>();
  const bang = (noi: string, co: unknown, muon: unknown) => { try { assert.deepEqual(co, muon); } catch { loi.add(noi); } };
  for (const [kind, k] of [["sale", "sale"], ["rent_lt", "rent"]] as const) {
    const muon = await maGiaTot(kind);
    assert.ok(muon.length > 0, `GT22-AC-5 không có gì để đo: mục ${kind} rỗng`);
    const t = (await deals.getDealsTrang(TS(k)))!;
    bang("danh sách Ops", t.rows.map((r) => r.offerId).sort(), muon);
    bang("tổng Ops", t.trang.tong, muon.length);
    bang("ô lọc Ops", (await deals.getDealsTrang(TS(k, { direction: "east" } as Partial<ThamSoDeal>)))!.trang.tong, muon.length);
    bang("cây vị trí Ops", t.trang.cay.find((x) => x.value === `area:${TINH}`)?.count, muon.length);
    const f = loc({ kind, deal: true });
    bang("Invest chỉ căn giá tốt", (await invest.getPublicOffers(TINH, f, true)).rows.map((r) => r.offerId).sort(), muon);
    bang("số trên công tắc Invest", await invest.countDealOffers(TINH, f), muon.length);
    bang("ô lọc dự án Invest", (await invest.getOfferDealProjects(TINH, kind)).map((x) => [x.id, x.n]), [[duAn, muon.length]]);
    const noiBo = (await (await getDeals(new Request(`http://x/api/v1/deals?kind=${kind}&limit=100`, TOKEN))).json()) as { data: { offerId: string }[] };
    bang("API căn giá tốt", noiBo.data.map((r) => r.offerId).sort(), muon);
    bang("API tin rao chế độ giá tốt", (await api(`/?kind=${kind}&minBelowMedianPct=5&limit=200`)).data.map((r) => r.listingKey).sort(), muon);
  }
  const { rows } = await c.query(`SELECT offer_id FROM sale_offer_records WHERE last_seen >= now() - interval '21 days' ORDER BY 1`);
  bang("danh sách theo toà", (await deToa.getDealsToa({ building: toaKhoa })).rows.map((r) => r.offerId).sort(), rows.map((r) => r.offer_id));
  bang("hạng toà của tin", await Promise.all(TAT_NR.map((id) => deToa.getHangToa(id))), [null, null]);
  return [...loi].sort();
}
const SAU_422 = ["danh sách Ops", "tổng Ops", "ô lọc Ops", "cây vị trí Ops", "API căn giá tốt"];
test("GT22-AC-5 mọi nơi hiện căn giá tốt không còn tin ngừng rao, tổng bằng câu đếm riêng", { timeout: 120_000 }, async () => {
  assert.deepEqual(await maGiaTot("sale"), [RE.ban]);
  assert.deepEqual(await kiemGiaTot(), []);
});
test("GT22-AC-5 chiều đỏ: chấm bằng 422 và 424 bản cũ thì từng nơi đỏ, gọi tên nơi ấy", { timeout: 120_000 }, async () => {
  const cu = { ...im, savepoint: true, sql: tepGoc("pipeline/sql/422_price_rank_du_an.sql") };
  const loi422 = await thu(async () => { await xep(c, cu); return kiemGiaTot(); });
  for (const noi of SAU_422) assert.ok(loi422.includes(noi), `422 bản cũ mà «${noi}» vẫn xanh: ${loi422.join(", ")}`);
  // Invest và API tin rao đọc lý do «ngung-rao» do chính 422 ghi: bản cũ không ghi thì điều kiện ẩn cũng mất.
  for (const noi of ["Invest chỉ căn giá tốt", "số trên công tắc Invest", "ô lọc dự án Invest", "API tin rao chế độ giá tốt"]) assert.ok(loi422.includes(noi), `422 bản cũ mà «${noi}» vẫn xanh`);
  const loi424 = await thu(async () => { await xep(c, { ...im, savepoint: true, sql424: tepGoc("pipeline/sql/424_offer-price-rank-toa.sql") }); return kiemGiaTot(); });
  assert.deepEqual(loi424, ["danh sách theo toà", "hạng toà của tin"]);
});

// ---- AC-6: nơi hiện tin thường ----
/** Mọi nơi hiện tin của một bên; trả nơi còn tin ngừng rao hay mất tin đang rao. */
async function kiemTinThuong(ben: "app" | "api", muonNR = false, mod: Invest = invest, route: Route = listings): Promise<string[]> {
  const loi: string[] = [];
  const soi = (noi: string, co: unknown, muon: unknown) => { try { assert.deepEqual(co, muon); } catch { loi.push(`${ben}: ${noi}`); } };
  for (const kind of ["sale", "rent_lt"] as const) {
    const id = kind === "sale" ? NR.ban : NR.thue, con = kind === "sale" ? RE.ban : RE.thue;
    const ma = (await c.query(`SELECT offer_id FROM sale_offer_records WHERE kind = $1 AND ($2 OR NOT offer_id = ANY($3)) ORDER BY 1`, [kind, muonNR, TAT_NR])).rows.map((r) => r.offer_id as string);
    if (ben === "api") {
      soi(`danh sách ${kind}`, (await api(`/?kind=${kind}&limit=200`, route)).data.map((r) => r.listingKey).sort(), ma);
      soi(`một tin ${kind}`, [(await route.request(`/${id}`)).status, (await route.request(`/${con}`)).status], [muonNR ? 200 : 404, 200]);
      continue;
    }
    const f = loc({ kind }), coHang = await mod.hasDealRanks();
    const ds = await mod.getPublicOffers(TINH, f, coHang);
    soi(`danh sách ${kind}`, ds.rows.map((r) => r.offerId).sort(), ma);
    soi(`tổng ${kind}`, [ds.total, ds.withPhone, await mod.countPublicOffers(TINH, f)], [ma.length, ma.length, ma.length]);
    soi(`theo phường ${kind}`, (await mod.getOfferWards(TINH, kind)).map((x) => [x.id, x.n]), [[W, ma.length]]);
    if (coHang) soi(`theo dự án ${kind}`, await mod.countProjectNamedOffers(TINH, f), ma.length);
    soi(`trang một tin ${kind}`, [(await mod.getPublicOffer(id))?.offerId ?? null, (await mod.getPublicOffer(con))?.offerId], [muonNR ? id : null, con]);
    soi(`lấy số ${kind}`, [(await mod.getOfferPhone(id))?.phone ?? null, (await mod.getOfferPhone(con))?.phone], [muonNR ? "+84900000022" : null, "+84900000022"]);
    const comps = await mod.getOfferComps((await mod.getPublicOffer(con))!);
    soi(`tin tương tự ${kind}`, comps.some((x) => x.offerId === id), false);
    assert.ok(comps.length > 0, "GT22-AC-6 không có gì để đo: tin đang rao không có tin tương tự");
  }
  if (ben === "app") {
    const rows = ((await (await getOffers(new Request("http://x/api/v1/offers?limit=200", TOKEN))).json()) as { rows: { offer_id: string }[] }).rows.map((r) => r.offer_id);
    soi("API nội bộ", [rows.includes(NR.ban), rows.includes(RE.ban)], [muonNR, true]);
  }
  return loi;
}
/** Vế ẩn đúng như mã đang chạy viết ra, rút từ tệp để chiều đỏ không giữ bản chép riêng. */
function veAn(tep: string): string {
  const m = readFileSync(join(GOC, tep), "utf8").match(/NOT \(o\.last_seen < now\(\)[\s\S]*?'ngung-rao'\)\)/);
  assert.ok(m, `không rút được vế ẩn ở ${tep}`);
  return m[0];
}
/** Bản sao một tệp TS của bản gốc, đường nạp đổi sang mã của cây. */
async function moDunGoc<T>(tep: string, kho: string): Promise<{ mod: T; don: () => void }> {
  const noi = dirname(join(GOC, tep)), doiHoi = createRequire(join(GOC, kho, "package.json"));
  const nha = mkdtempSync(join(tmpdir(), "gt22-goc-")), ra = join(nha, "goc.ts");
  writeFileSync(ra, tepGoc(tep)
    .replace(/from "(\.[\w./-]+)"/g, (_m, x: string) => `from "${pathToFileURL(join(noi, /\.js$/.test(x) ? x.replace(/\.js$/, ".ts") : `${x}.ts`)).href}"`)
    .replace(/from "hono"/g, () => `from "${pathToFileURL(doiHoi.resolve("hono")).href}"`));
  return { mod: await import(pathToFileURL(ra).href), don: () => rmSync(nha, { recursive: true, force: true }) };
}
test("GT22-AC-6 tin ngừng rao vắng ở mọi nơi hiện tin của Invest và API, tin còn rao giữ nguyên", { timeout: 120_000 }, async () => {
  assert.deepEqual([...await kiemTinThuong("app"), ...await kiemTinThuong("api")], []);
});
test("GT22-AC-6 chiều đỏ: bỏ điều kiện ở app rồi ở data-api, mỗi bên đỏ đúng tên bên", { timeout: 120_000 }, async () => {
  const app = await doiVe({ ben: "app", tu: veAn("app/src/lib/offers-public.ts"), thanh: "true" }, async () => [...await kiemTinThuong("app"), ...await kiemTinThuong("api")]);
  for (const noi of ["danh sách sale", "tổng sale", "theo phường sale", "theo dự án sale", "trang một tin sale", "lấy số sale", "tin tương tự sale", "danh sách rent_lt", "API nội bộ"]) {
    assert.ok(app.includes(`app: ${noi}`), `bỏ điều kiện ở app mà «${noi}» vẫn xanh: ${app.join(", ")}`);
  }
  assert.ok(app.every((x) => x.startsWith("app: ")), app.join(", "));
  const goi = await doiVe({ ben: "api", tu: veAn("data-api/src/routes/listings.ts"), thanh: "true" }, async () => [...await kiemTinThuong("app"), ...await kiemTinThuong("api")]);
  assert.deepEqual(goi, ["api: danh sách sale", "api: một tin sale", "api: danh sách rent_lt", "api: một tin rent_lt"]);
});
test("GT22-AC-6 DB chưa có bảng hạng: Invest và API trả đúng như bản trước GT22", { timeout: 120_000 }, async () => {
  const cuApp = await moDunGoc<Invest>("app/src/lib/offers-public.ts", "app"), cuApi = await moDunGoc<{ listingsRoute: Route }>("data-api/src/routes/listings.ts", "data-api");
  try {
    await thu(async () => {
      await c.query("ALTER TABLE offer_price_rank RENAME TO offer_price_rank_gt22_cat");
      invest.quenDai();
      for (const kind of ["sale", "rent_lt"] as const) {
        const moi = await invest.getPublicOffers(TINH, loc({ kind })), cu = await cuApp.mod.getPublicOffers(TINH, loc({ kind }));
        assert.ok(cu.rows.some((r) => TAT_NR.includes(r.offerId)), "GT22-AC-6 thước mù: bản cũ cũng không có tin im lâu");
        assert.deepEqual(moi, cu, `GT22-AC-6 Invest ${kind} khác bản trước khi chưa có bảng hạng`);
        assert.deepEqual(await api(`/?kind=${kind}&limit=200`), await api(`/?kind=${kind}&limit=200`, cuApi.mod.listingsRoute), `GT22-AC-6 API ${kind} khác bản trước khi chưa có bảng hạng`);
      }
    });
  } finally { cuApp.don(); cuApi.don(); }
});

// ---- AC-7: lý do trên trang Ops ----
const lyDoTrenOps = async () => (await deals.getDeal(NR.ban)).deal?.roiDanhSach ?? null;
test("GT22-AC-7B trang Ops của tin ngừng rao nói đúng lý do, đọc từ câu chấm thật; 422 bản cũ thì đỏ", async () => {
  assert.equal(await lyDoTrenOps(), "Ngừng rao — quá 21 ngày không thấy đăng lại");
  assert.equal(CHU_LY_DO["ngung-rao"], "Ngừng rao — quá 21 ngày không thấy đăng lại");
  const cu = await thu(async () => { await xep(c, { ...im, savepoint: true, sql: tepGoc("pipeline/sql/422_price_rank_du_an.sql") }); return lyDoTrenOps(); });
  assert.notEqual(cu, CHU_LY_DO["ngung-rao"], "GT22-AC-7B chiều đỏ: 422 bản cũ mà vẫn nói ngừng rao");
});
