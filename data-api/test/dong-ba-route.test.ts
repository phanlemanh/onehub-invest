/**
 * HT19 (data-api-dong-ba-route-lo) — ba đường không được trả hay đọc dữ liệu trái luật 5, 6 của AGENTS.md.
 *
 * Chạy trên DB thử có lược đồ thật của kho (db/db-thu.sh oneinvest_suite_<bộ> --chay …): test ghi dòng canh vào đúng các
 * bảng bị cấm, nên từ chối chạy khi DATABASE_URL không trỏ DB thử.
 *
 * Mỗi đường đo hai lớp, độc lập nhau:
 *   - lớp JSON: thân trả về không mang khoá cấm, không mang chuỗi canh;
 *   - lớp SQL: câu truy vấn route phát ra không nhắc bảng cấm.
 * Hai lớp gom lỗi vào một danh sách rồi mới báo, để lớp này đỏ không che lớp kia.
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";

const url = process.env.DATABASE_URL ?? "";
const tenDb = url.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) {
  throw new Error(`DRL từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
}
// Không khoá API trong lượt test → middleware auth để mở.
delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";

delete process.env.LISTING_KEY_SECRET;
const { createHmac } = await import("node:crypto");
const { pool } = await import("../src/db/client.js");
const { default: app } = await import("../src/app.js");
const { LISTING_KEY_NAMES } = await import("../src/contract/listing.js");
const { KHOA_THU } = await import("../src/lib/listing-key.js");
// PB2: tin ngắn hạn tra bằng listingKey = 16 hex đầu HMAC-SHA256(khoá, "S01|<id>"); khoá thử ở NODE_ENV=test.
const khoaNgan = (lid: string) => createHmac("sha256", KHOA_THU).update(`S01|${lid}`).digest("hex").slice(0, 16);

// ── Chuỗi canh: chỉ bản mã đọc bảng cấm mới trả ra được ───────────────────────────────────────────────────────────
const CANH = {
  nhom: "CANH-NHOM-7f3a91",
  nguoiGui: "CANH-NGUOI-GUI-7f3a91",
  chuBai: "CANH-CHU-BAI-7f3a91",
  anhBai: "CANH-ANH-BAI-7f3a91.jpg",
  anhS02: "https://canh.test/CANH-ANH-S02-7f3a91.jpg",
  urlS02: "https://canh.test/CANH-URL-S02-7f3a91",
  soS02: "7919.37", // giá trị listing_count của S02 — số lẻ không trùng số nào khác trong thân
  kyS02: "2031-07", // kỳ số liệu S02
};
// HT62: mọi khoá cấy mang hạt của lượt (`ht62-<hạt>-drl-…`, khu `vn-ht62<hạt>drl…`, toà/căn `…_01HT62<hạt>…`) để dọn theo tiền
// tố ở after() và chạy lặp được trên cùng DB.
const HAT = (process.env.HT62_HAT ?? String(process.pid)).replace(/[^0-9]/g, "").padStart(5, "0").slice(-5);
const TIEN_TO = `ht62-${HAT}-drl-`;
const TT = `vn-ht62${HAT}drl`;
const ID = {
  thiTruong: `${TT}-thi-truong`,
  thiTruongKhongS02: `${TT}-thi-truong-b`,
  phuong: `${TT}-thi-truong-phuong-1`,
  tinCanh: `${TIEN_TO}offer-canh`,
  bai: `${TIEN_TO}post-canh`,
  snapshot: `${TIEN_TO}snapshot`,
  s02: `${TIEN_TO}s02-market`,
  listingKhongAnh: `${TIEN_TO}listing-khong-anh`,
  listingCoAnh: `${TIEN_TO}listing-co-anh`,
};
// DRL-PB6: một nút dự án, một toà active, một căn active (khuôn properties.test.ts). Khoá ULID Crockford hợp lệ, 26 ký tự.
const VAT = (loai: string, n: number) => `${loai}_01HT62${HAT}${String(n).padStart(15, "0")}`;
const TOA = VAT("bld", 1), CAN = VAT("unt", 1);
const UPI_TOA = `urn:onehub:upi:1:VN:VN-HN:${TOA}`;
const SLUG_DU_AN = `${TIEN_TO}du-an`;
let duAnPb6 = 0;
const ANH_TU_THU = "https://tu-thu.test/drl-anh-tu-thu.jpg";

// ── Bộ ghi câu SQL ────────────────────────────────────────────────────────────────────────────────────────────────
const cauSql: string[] = [];
const queryGoc = pool.query.bind(pool);
(pool as unknown as { query: (...a: unknown[]) => unknown }).query = (...a: unknown[]) => {
  const q = a[0];
  cauSql.push(typeof q === "string" ? q : String((q as { text?: string })?.text ?? ""));
  return (queryGoc as (...b: unknown[]) => unknown)(...a);
};
/** Gọi một đường và trả thân JSON, mã trạng thái, cùng các câu SQL phát ra trong lời gọi đó. */
async function goi(duong: string) {
  const tu = cauSql.length;
  const res = await app.request(duong);
  const than = (await res.json()) as Record<string, unknown>;
  return { status: res.status, than, vanBan: JSON.stringify(than), sql: cauSql.slice(tu) };
}
const sql = (q: string, p: unknown[] = []) => queryGoc(q, p) as Promise<{ rows: Record<string, unknown>[] }>;

/** Mọi khoá của một giá trị JSON, quét đệ quy. */
function moiKhoa(v: unknown, ra = new Set<string>()): Set<string> {
  if (Array.isArray(v)) for (const x of v) moiKhoa(x, ra);
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) {
      ra.add(k);
      moiKhoa(x, ra);
    }
  }
  return ra;
}
const coBang = (cau: string[], ...bang: string[]) => cau.filter((c) => bang.some((b) => c.includes(b)));
// Tên bảng nguồn để trong chuỗi nháy đơn đúng bằng định danh đã biết (lưới PB5, scripts/data-api-ten-nguon.mjs).
const BANG_BAI_S03 = 'stg_zalo_posts';
const TIEN_TO_S02 = 'airdna_listings'.slice(0, -"listings".length);
function chot(loi: string[]) {
  assert.equal(loi.length, 0, loi.join(" | "));
}

/** Dọn mọi dòng mang hạt của tệp, con trước cha. Bảng danh bạ vật thể (buildings, units) chỉ-thêm (migration 082): xoá trong
 *  MỘT giao dịch với session_replication_role = replica (tắt trigger của giao dịch đó), chỉ trên DB thử (rào đầu tệp). */
async function donCay() {
  const p = `${TIEN_TO}%`;
  // Lượt trước chết giữa DRL-AC-2: trả dòng hạng thật từ bản sao trước khi bỏ bản sao.
  const { rows: sao } = await sql(`SELECT to_regclass($1) IS NOT NULL AS co`, [SAO_HANG]);
  if (sao[0]?.co) {
    await sql(`INSERT INTO offer_price_rank SELECT * FROM ${SAO_HANG} ON CONFLICT DO NOTHING`);
    await sql(`DROP TABLE ${SAO_HANG}`);
  }
  await sql(`DELETE FROM stg_zalo_posts WHERE post_id LIKE $1`, [p]);
  await sql(`DELETE FROM airbnb_snapshots WHERE snapshot_id LIKE $1`, [p]);
  await sql(`DELETE FROM airdna_listings WHERE id LIKE $1`, [p]);
  await sql(`DELETE FROM airdna_market_metrics WHERE airdna_id LIKE $1`, [p]);
  await sql(`DELETE FROM area_sources WHERE area_id LIKE $1`, [`${TT}%`]);
  await sql(`DELETE FROM airdna_markets WHERE airdna_id LIKE $1`, [p]);
  await sql(`DELETE FROM listing_records WHERE id LIKE $1`, [p]);
  await sql(`DELETE FROM offer_price_rank WHERE offer_id LIKE $1`, [p]);
  await sql(`WITH x AS (DELETE FROM property_offers WHERE offer_id LIKE $1 RETURNING property_id)
             DELETE FROM properties WHERE id IN (SELECT property_id FROM x)`, [p]);
  await sql(`DELETE FROM history_transactional WHERE resource_record_key LIKE $1`, [p]);
  await sql(`DELETE FROM sale_offer_records WHERE offer_id LIKE $1`, [p]);
  if (khongCayVatThe === null) await donVatThe();
  await sql(`DELETE FROM asset_nodes WHERE slug LIKE $1`, [p]);
  await sql(`DELETE FROM areas WHERE id LIKE $1`, [`${TT}%`]);
}
/** Mẫu tên DB thử mà hàm dọn vật thể đòi — kiểm ở máy chủ, trong chính giao dịch dọn (GS phán HT62, lối A). */
const MAU_DB_THU = "_suite_";
/** Lý do không cấy toà, căn: cụm thử không cho superuser (không tắt được trigger chỉ-thêm để dọn) — DRL-PB6 bỏ qua có lý do in ra. */
let khongCayVatThe: string | null = null;
/**
 * Dọn toà, căn cấy (bảng chỉ-thêm, migration 082 — không đổi migration hay trigger). Một giao dịch: BEGIN → máy chủ kiểm
 * current_database() chứa mẫu DB thử, không khớp thì ROLLBACK và ném «từ chối» → SET LOCAL session_replication_role = replica (chỉ
 * giao dịch này) → DELETE theo tiền tố hạt, căn trước toà → COMMIT. Không TRUNCATE, không đụng dòng không mang tiền tố.
 */
async function donVatThe(mauDb = MAU_DB_THU) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const { rows } = await c.query(`SELECT current_database() AS db, strpos(current_database(), $1) > 0 AS khop`, [mauDb]);
    if (rows[0]?.khop !== true) throw new Error(`HT62 dọn vật thể từ chối: DB «${rows[0]?.db}» không khớp mẫu DB thử «${mauDb}»`);
    await c.query("SET LOCAL session_replication_role = replica");
    await c.query(`DELETE FROM units WHERE unit_key LIKE $1`, [`unt_01HT62${HAT}%`]);
    await c.query(`DELETE FROM buildings WHERE building_key LIKE $1`, [`bld_01HT62${HAT}%`]);
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
/** Bản sao bảng hạng giá trong lúc DRL-AC-2 làm rỗng bảng (nhánh thước CG8) — trả nguyên mọi dòng thật sau ca. */
const SAO_HANG = `ht62_${HAT}_drl_sao_hang`;

before(async () => {
  const { rows: vai } = await sql(`SELECT rolsuper FROM pg_roles WHERE rolname = current_user`);
  if (vai[0]?.rolsuper !== true) {
    khongCayVatThe = "DB thử không cho superuser — không tắt được trigger chỉ-thêm của buildings, units để dọn toà, căn cấy";
  }
  await donCay();
  await sql(
    `INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES
       ($1, NULL, 'market', 'DRL Thị trường A', 'vn'),
       ($2, NULL, 'market', 'DRL Thị trường B', 'vn'),
       ($3, $1,   'ward',   'DRL Phường 1',     'vn')`,
    [ID.thiTruong, ID.thiTruongKhongS02, ID.phuong],
  );

  // Năm tin bán cùng phường × loại hình: đủ ngưỡng n ≥ 5 của thước CG8 (v_ruler_p2). Trung vị 50 triệu/m², tin canh 40 triệu/m².
  const tin = [ID.tinCanh, ...[2, 3, 4, 5].map((i) => `${TIEN_TO}offer-${i}`)];
  for (const [i, id] of tin.entries()) {
    const perm2 = i === 0 ? 40_000_000 : 50_000_000;
    await sql(
      `INSERT INTO sale_offer_records
         (offer_id, kind, area_id, price_vnd, area_m2, price_perm2, bedrooms, confidence, first_seen, last_seen,
          n_reposts, post_ids, source, property_type)
       VALUES ($1, 'sale', $2, $3, 70, $4, 2, 'high', now() - interval '3 days', now(), 1, $5, 'S03', 'apartment')`,
      [id, ID.phuong, perm2 * 70, perm2, i === 0 ? [ID.bai] : []],
    );
    const { rows } = await sql(
      `INSERT INTO properties (kind, area_id, property_type) VALUES ('sale', $1, 'apartment') RETURNING id`,
      [ID.phuong],
    );
    await sql(`INSERT INTO property_offers (property_id, offer_id) VALUES ($1, $2)`, [rows[0].id, id]);
  }
  await sql(
    `INSERT INTO offer_price_rank
       (offer_id, kind, property_type, bedrooms, thuoc, gia_tri, cap, nut, pn_nhom, n, trung_vi, p20, hang_pct,
        duoi_trung_vi_pct, nhan, can_xac_minh, ly_do, run_id)
     VALUES ($1, 'sale', 'apartment', 2, 'gia-m2', 40000000, 'phuong', $2, NULL, 12, 50000000, 42000000, 8.3,
             20.0, 're-trong-phuong', false, NULL, 'drl-run')`,
    [ID.tinCanh, ID.phuong],
  );

  // Bài gốc S03 của tin canh — bốn thứ luật 6 cấm ra khỏi Ops.
  await sql(
    `INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ($1, 'drl', 'S03', '{}'::jsonb)`,
    [ID.snapshot],
  );
  await sql(
    `INSERT INTO stg_zalo_posts (post_id, snapshot_id, group_name, sender_name, text, media, captured_at)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, now())`,
    [ID.bai, ID.snapshot, CANH.nhom, CANH.nguoiGui, `${CANH.chuBai} bán căn 2PN`, JSON.stringify([{ path: CANH.anhBai }])],
  );

  // Hai listing tự thu thuộc thị trường A; listing không ảnh trùng id với một dòng S02 mang ảnh và đường dẫn canh.
  await sql(
    `INSERT INTO listing_records (id, area_id, name, room_type, property_type, bedrooms, price_listed, last_seen, photo_urls)
     VALUES ($1, $3, 'DRL không ảnh', 'entire_home', 'apartment', 1, 900000, current_date, NULL),
            ($2, $3, 'DRL có ảnh',    'entire_home', 'apartment', 2, 1200000, current_date, $4::jsonb)`,
    [ID.listingKhongAnh, ID.listingCoAnh, ID.phuong, JSON.stringify([ANH_TU_THU])],
  );
  await sql(`INSERT INTO airdna_markets (airdna_id) VALUES ($1)`, [ID.s02]);
  await sql(`INSERT INTO area_sources (area_id, source, source_area_key) VALUES ($1, 'S02', $2)`, [ID.thiTruong, ID.s02]);
  await sql(
    `INSERT INTO airdna_market_metrics (airdna_id, metric, period, value) VALUES ($1, 'listing_count', $2, $3)`,
    [ID.s02, CANH.kyS02, CANH.soS02],
  );
  await sql(
    `INSERT INTO airdna_listings (id, airdna_market_id, title, photo_urls, listing_url)
     VALUES ($1, $2, 'DRL S02', $3::jsonb, $4)`,
    [ID.listingKhongAnh, ID.s02, JSON.stringify([CANH.anhS02]), CANH.urlS02],
  );

  // DRL-PB6: nút dự án → toà → căn (chỉ khi dọn được — xem khongCayVatThe).
  if (khongCayVatThe !== null) return;
  const { rows: du } = await sql(
    `INSERT INTO asset_nodes (node_type, name, slug, catalog_tier, area_ids) VALUES ('project', $1, $2, 'xac_minh', ARRAY[$3]) RETURNING id`,
    [`HT62 Dự Án ${HAT}`, SLUG_DU_AN, ID.phuong],
  );
  duAnPb6 = Number(du[0].id);
  await sql(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`,
    [TOA, duAnPb6, UPI_TOA]);
  await sql(`INSERT INTO units (unit_key, building_key, sub_id, catalog_tier) VALUES ($1, $2, $1, 'xac_minh')`, [CAN, TOA]);
});

after(async () => {
  try {
    await donCay();
  } finally {
    await pool.end();
  }
});

// DB thử chép từ dữ liệu thật (db-thu --chay): deals lấy 30 tin giảm sâu nhất, listings 50 tên đầu, nên gọi trần thì tin thật
// đẩy dòng cấy ra khỏi trang. Mọi lời gọi danh sách lọc theo phường canh (?area=), cả bản route mới lẫn bản cũ đều nhận tham số này.
const KHOA_CAM_DEALS = ["contact", "postText", "senderName", "groupName", "mediaPath"];
const CANH_S03 = [CANH.nhom, CANH.nguoiGui, CANH.chuBai, CANH.anhBai];

// PB2: «căn giá tốt» là bộ lọc của /v1/listings (?minBelowMedianPct=) — /v1/deals đã 410. Khoá theo bảng design §2.
const GIA_TOT = `/v1/listings?kind=sale&minBelowMedianPct=5&area=`;

test("DRL-AC-1 deals không trả nội dung bài S03", async () => {
  const r = await goi(`${GIA_TOT}${ID.phuong}`);
  assert.equal(r.status, 200);
  const data = r.than.data as Record<string, unknown>[];
  const tin = data.find((d) => d.listingKey === ID.tinCanh);
  assert.ok(tin, "DRL deals thiếu tin canh trong data");
  // Phần giữ lại vẫn đúng dòng cấy.
  assert.equal(tin.listPrice, 40_000_000 * 70);
  assert.equal(tin.belowMedianPct, 20);
  assert.equal((tin.priceRank as Record<string, unknown>).label, "re-trong-phuong");

  const loi: string[] = [];
  const khoa = moiKhoa(r.than);
  for (const k of KHOA_CAM_DEALS) if (khoa.has(k)) loi.push(`DRL deals lộ khoá cấm: ${k}`);
  for (const c of CANH_S03) if (r.vanBan.includes(c)) loi.push(`DRL deals lộ chuỗi canh: ${c}`);
  chot(loi);
});

test("DRL-AC-2 deals không đọc bảng bài S03 ở hai nhánh", async () => {
  const loi: string[] = [];

  // Nhánh có bảng hạng.
  const hang = await goi(`${GIA_TOT}${ID.phuong}`);
  assert.equal(hang.status, 200);
  if (!hang.sql.some((c) => c.includes("FROM sale_offers"))) loi.push("DRL bộ ghi SQL không bắt được câu nào (nhánh bảng hạng)");
  if (coBang(hang.sql, BANG_BAI_S03).length) loi.push("DRL deals đọc bảng bài S03 (nhánh bảng hạng)");

  // Nhánh thước CG8: bảng hạng rỗng → route lùi về v_ruler_p2. HT62: chép mọi dòng ra bản sao trước, trả lại nguyên sau ca.
  await sql(`DROP TABLE IF EXISTS ${SAO_HANG}`);
  await sql(`CREATE TABLE ${SAO_HANG} AS SELECT * FROM offer_price_rank`);
  await sql(`DELETE FROM offer_price_rank`);
  try {
    const cg8 = await goi(`${GIA_TOT}${ID.phuong}`);
    assert.equal(cg8.status, 200);
    if (!cg8.sql.some((c) => c.includes("v_ruler_p2"))) loi.push("DRL bộ ghi SQL không bắt được câu nào (nhánh CG8)");
    if (coBang(cg8.sql, BANG_BAI_S03).length) loi.push("DRL deals đọc bảng bài S03 (nhánh CG8)");
    const tin = (cg8.than.data as Record<string, unknown>[]).find((d) => d.listingKey === ID.tinCanh);
    if (!tin) loi.push("DRL deals CG8 đổi hình: thiếu tin canh");
    else {
      for (const k of ["listPrice", "comparableMedianPricePerArea", "belowMedianPct"]) {
        if (typeof tin[k] !== "number") loi.push(`DRL deals CG8 đổi hình: ${k}`);
      }
      if (tin.comparableMedianPricePerArea !== 50_000_000 || tin.belowMedianPct !== 20) loi.push("DRL deals CG8 đổi hình: số trung vị hay số giảm lệch dòng cấy");
      if (tin.priceRank !== null) loi.push("DRL deals CG8 đổi hình: priceRank");
    }
  } finally {
    await sql(`INSERT INTO offer_price_rank SELECT * FROM ${SAO_HANG}`);
    await sql(`DROP TABLE ${SAO_HANG}`);
  }
  chot(loi);
});

const KHOA_CAM_COVERAGE = ["calibrationActive", "calibrationPeriod", "calibrationUniverse", "historyMonths", "coverageRatio"];

test("DRL-AC-3 coverage không đọc S02", async () => {
  const r = await goi("/v1/coverage");
  assert.equal(r.status, 200);
  const data = r.than.data as Record<string, unknown>[];
  const loi: string[] = [];

  const a = data.find((d) => d.areaId === ID.thiTruong);
  const b = data.find((d) => d.areaId === ID.thiTruongKhongS02);
  if (!a) loi.push("DRL coverage thiếu thị trường canh");
  else {
    if (a.name !== "DRL Thị trường A") loi.push("DRL coverage đổi hình: name");
    if (a.ourListings !== 2) loi.push(`DRL coverage đổi hình: ourListings = ${String(a.ourListings)}, phải là 2 tin tự thu`);
  }
  // Thị trường không có dữ liệu S02 vẫn phải có mặt — bản cũ nối trong với bảng S02 nên bỏ rơi nó.
  if (!b) loi.push("DRL coverage bỏ thị trường không có S02 khỏi danh sách");
  else if (b.ourListings !== 0) loi.push("DRL coverage đổi hình: thị trường B ourListings khác 0");

  const khoa = moiKhoa(r.than);
  for (const k of KHOA_CAM_COVERAGE) if (khoa.has(k)) loi.push(`DRL coverage lộ khoá cấm: ${k}`);
  for (const c of [CANH.soS02, CANH.kyS02]) if (r.vanBan.includes(c)) loi.push(`DRL coverage lộ chuỗi canh: ${c}`);

  if (r.sql.length === 0) loi.push("DRL bộ ghi SQL không bắt được câu nào (coverage)");
  if (coBang(r.sql, TIEN_TO_S02, "area_sources").length) loi.push("DRL coverage đọc bảng S02");
  chot(loi);
});

test("DRL-AC-4 listings/:id không đọc S02", async () => {
  const loi: string[] = [];

  // PB2: media luôn null ở tin ngắn hạn (URL ảnh có thể mang số phòng nguồn — PB4), kể cả ảnh tự thu.
  const khongAnh = await goi(`/v1/listings/${khoaNgan(ID.listingKhongAnh)}`);
  assert.equal(khongAnh.status, 200);
  const d1 = khongAnh.than.data as Record<string, unknown>;
  if (d1.media !== null) loi.push(`DRL listings/:id lộ ảnh S02: media = ${JSON.stringify(d1.media)}`);

  const coAnh = await goi(`/v1/listings/${khoaNgan(ID.listingCoAnh)}`);
  assert.equal(coAnh.status, 200);
  if ((coAnh.than.data as Record<string, unknown>).media !== null) loi.push("DRL listings/:id lộ ảnh: media khác null");
  if (coAnh.vanBan.includes(ANH_TU_THU)) loi.push("DRL listings/:id lộ URL ảnh tự thu");

  const khongCo = await goi("/v1/listings/drl-khong-co");
  assert.equal(khongCo.status, 404);
  assert.equal((khongCo.than.error as Record<string, unknown>).code, "NOT_FOUND");

  for (const r of [khongAnh, coAnh]) {
    if (moiKhoa(r.than).has("listingUrl")) loi.push("DRL listings/:id lộ khoá cấm: listingUrl");
    for (const c of [CANH.anhS02, CANH.urlS02]) if (r.vanBan.includes(c)) loi.push(`DRL listings/:id lộ chuỗi canh: ${c}`);
  }
  const moiCau = [...khongAnh.sql, ...coAnh.sql, ...khongCo.sql];
  if (moiCau.length === 0) loi.push("DRL bộ ghi SQL không bắt được câu nào (listings/:id)");
  if (coBang(moiCau, TIEN_TO_S02).length) loi.push("DRL listings/:id đọc bảng S02");
  chot([...new Set(loi)]);
});

// PB2: hình phần tử là tệp hợp đồng data-api/src/contract/listing.ts.
const KHOA_DANH_SACH = LISTING_KEY_NAMES;

test("DRL-AC-5 listings danh sách giữ hình", async () => {
  const r = await goi(`/v1/listings?kind=rent_st&area=${ID.phuong}`);
  assert.equal(r.status, 200);
  const dong = (r.than.data as Record<string, unknown>[]).find((d) => d.listingKey === khoaNgan(ID.listingCoAnh));
  assert.ok(dong, "DRL listings danh sách đổi hình: thiếu listing cấy");
  const co = Object.keys(dong).sort();
  const thua = co.filter((k) => !KHOA_DANH_SACH.includes(k));
  const thieu = KHOA_DANH_SACH.filter((k) => !co.includes(k));
  assert.deepEqual([...thua, ...thieu], [], `DRL listings danh sách đổi hình: ${[...thua, ...thieu].join(", ")}`);
});

test("DRL-PB6 đường Property không đọc bảng thô stg_* hay bảng S02", async (tc) => {
  if (khongCayVatThe !== null) {
    console.log(`DRL-PB6 bỏ qua: ${khongCayVatThe}`);
    tc.skip(khongCayVatThe);
    return;
  }
  // Tên bảng nguồn trong chuỗi nháy đơn đúng bằng định danh đã biết (lưới tên nguồn PB5).
  const tienToS02 = 'airdna_listings'.slice(0, -"listings".length);
  const loi: string[] = [];
  // HT62 chiều đỏ của hàm dọn: DB không khớp mẫu → từ chối, không xoá dòng nào (toà cấy còn nguyên).
  let tuChoi = "";
  try {
    await donVatThe("_khong_khop_mau_ht62_");
  } catch (e) {
    tuChoi = (e as Error).message;
  }
  if (!tuChoi.includes("dọn vật thể từ chối")) loi.push(`DRL-PB6 dọn vật thể trên DB không khớp mẫu không bị từ chối (${tuChoi || "không lỗi"})`);
  const { rows: con } = await sql(`SELECT count(*)::int AS n FROM buildings WHERE building_key = $1`, [TOA]);
  if (con[0]?.n !== 1) loi.push(`DRL-PB6 dọn vật thể bị từ chối mà toà cấy không còn (${con[0]?.n})`);
  // HT62: đúng toà cấy (khoá mang hạt ht62), không «toà bất kỳ có căn» — chạy được trên DB trống lẫn bản chép máy thu.
  const { rows } = await sql(
    `SELECT b.upi, b.building_key, (SELECT u.unit_key FROM units u WHERE u.building_key = b.building_key AND u.status = 'active' LIMIT 1) AS unit_key,
            CASE n.node_type WHEN 'project' THEN n.id ELSE n.parent_id END AS du_an
       FROM buildings b JOIN asset_nodes n ON n.id = b.region_node_id
      WHERE b.building_key = $1 AND b.status = 'active'
        AND EXISTS (SELECT 1 FROM units u WHERE u.building_key = b.building_key AND u.status = 'active')`,
    [TOA],
  );
  assert.ok(rows[0], `DRL-PB6 toà cấy ${TOA} không đọc lại được (cần toà active có căn active)`);
  const t = rows[0];
  // Khoá toà là ULID Crockford (chỉ chữ hoa): hạt in kèm dạng chữ thường để probe dò «ht62».
  console.log(`DRL-PB6 toà ${t.building_key} · hạt ht62-${HAT}`);
  const U = encodeURIComponent(String(t.upi));
  const cau: string[] = [];
  for (const d of [`/v1/properties/${U}`, `/v1/properties/${U}/units/${t.unit_key}`, `/v1/properties?project=${t.du_an}`,
    `/v1/properties/lookup?project=${t.du_an}&building=${t.building_key}&unitNumber=X-1`]) {
    const r = await goi(d);
    if (r.status !== 200) loi.push(`DRL-PB6 ${d} không 200 (${r.status})`);
    cau.push(...r.sql);
  }
  if (cau.length === 0) loi.push("DRL-PB6 bộ ghi SQL không bắt được câu nào");
  if (cau.some((c) => /\bstg_[a-z0-9_]+/.test(c))) loi.push("DRL-PB6 đường Property đọc bảng stg_*");
  if (coBang(cau, tienToS02, "ref_calib_", "area_sources").length) loi.push("DRL-PB6 đường Property đọc bảng S02");
  chot(loi);
});
