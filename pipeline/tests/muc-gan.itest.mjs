// muc-gan.itest.mjs — hồ sơ _acceptance/chi-so-muc-gan (DA14, gánh DF7): dòng do1-muc-gan do do-hang-ngay.mjs ghi, và «Có phường» của
// 600_data_flow.sql chỉ nhận khu cấp phường. Chỉ chạy trên DB của riêng lượt (bash db/db-thu.sh oneinvest_suite_<tên> --chay-trong …).
// Lược đồ tạm `dg14_<pid>` đứng TRƯỚC public trong search_path: tin rao (bảng bản ghi + view sống dựng từ đúng định nghĩa của public),
// khu vực, ba bộ gắn (offer_project · offer_building · offer_unit là bảng để ô viết trước đếm chính xác), dq_check_results và các bảng
// 600 đọc. Mọi bảng khác (mẫu soát, nhãn bạc, sổ nguồn…) là của public — DB trống từ migration — nên lượt do-hang-ngay là lượt thật.
// Đột biến đi qua dotBien của chính bên ghi hoặc thay chữ trên chính văn bản 600, rồi qua cùng phép kiểm với chiều xanh.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";

import pg from "pg";

import { doHangNgay } from "../do-hang-ngay.mjs";
import { ngayVn } from "../lib/do-hang-ngay.mjs";
import { luiNgay, MUC, sqlDem } from "../lib/muc-gan.mjs";
import { chayLamTuoi } from "../refresh-data-flow.mjs";
import { localReadSql } from "../sync-cloud.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) {
  throw new Error("muc-gan.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*, không chạy trên oneinvest");
}

const GOC = join(import.meta.dirname, "..", "..");
const SQL600 = readFileSync(join(GOC, "pipeline/sql/600_data_flow.sql"), "utf8");
const KIEM = "do1-muc-gan";
const S = `dg14_${process.pid}`;
const D = "2026-11-20";
const BANG_LIKE = ["sale_offer_records", "areas", "stg_zalo_posts", "stg_chotot_ads", "stg_abnb_listings", "listings", "property_offers",
  "enrichment_proposals"];

let admin;
before(async () => {
  admin = new pg.Client({ connectionString: DB_URL });
  await admin.connect();
  const { rows: [v] } = await admin.query(`SELECT pg_get_viewdef('public.sale_offers'::regclass, true) AS def`);
  await admin.query(`DROP SCHEMA IF EXISTS ${S} CASCADE`);
  await admin.query(`CREATE SCHEMA ${S}`);
  for (const t of BANG_LIKE) await admin.query(`CREATE TABLE ${S}.${t} (LIKE public.${t} INCLUDING DEFAULTS)`);
  await admin.query(`CREATE TABLE ${S}.offer_price_rank (LIKE public.offer_price_rank INCLUDING DEFAULTS INCLUDING CONSTRAINTS INCLUDING INDEXES)`);
  await admin.query(`CREATE TABLE ${S}.dq_check_results (LIKE public.dq_check_results INCLUDING ALL)`);
  await admin.query(`CREATE TABLE ${S}.data_flow_snapshot (LIKE public.data_flow_snapshot INCLUDING ALL)`);
  await admin.query(`CREATE TABLE ${S}.offer_project (offer_id text PRIMARY KEY, source text, project_node_id bigint, status text,
    evidence text, catalog_tier text, n_posts int, n_posts_with_project int)`);
  await admin.query(`CREATE TABLE ${S}.offer_building (offer_id text PRIMARY KEY, status text, muc text, building_key text)`);
  await admin.query(`CREATE TABLE ${S}.offer_unit (offer_id text PRIMARY KEY, status text, muc text, building_key text, stack_key text,
    floor text, unit_key text)`);
  await admin.query(`SET search_path = ${S}, public`);
  await admin.query(`CREATE VIEW ${S}.sale_offers AS ${v.def}`);
});
after(async () => {
  await admin?.query(`DROP SCHEMA IF EXISTS ${S} CASCADE`).catch(() => {});
  await admin?.end();
});

/** Kết nối mới với lược đồ tạm trước public (lượt do-hang-ngay / 600 như ở máy thu, chỉ khác bảng). */
async function noi() {
  const u = new URL(DB_URL);
  u.searchParams.set("options", `-c search_path=${S},public`);
  const c = new pg.Client({ connectionString: u.toString() });
  await c.connect();
  return c;
}
async function voi(fn) {
  const c = await noi();
  try { return await fn(c); } finally { await c.end().catch(() => {}); }
}

const donSach = async () => {
  await admin.query(`TRUNCATE sale_offer_records, areas, offer_project, offer_building, offer_unit, property_offers, dq_check_results,
    data_flow_snapshot, offer_price_rank`);
  await khuVuc();
};
async function khuVuc(them = []) {
  for (const [id, parent, type, name] of [["vn-hn", null, "market", "Hà Nội"], ["vn-hn-p", "vn-hn", "submarket", "Phường P"], ...them]) {
    await admin.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, $2, $3, $4, 'VN')`, [id, parent, type, name]);
  }
}

let dem = 0;
/** Một tin: `kv` khu vực, `can`/`toa` = "status/muc" của dòng offer_unit / offer_building, `duAn` một dự án, `nghi` tin đã nghỉ. */
async function tin({ nguon = "S03", loai = "apartment", kv = "vn-hn-p", can, toa, duAn = false, nghi = false, gia = 3e9, dt = 70 } = {}) {
  const id = `dg14-${++dem}`;
  await admin.query(`INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, area_id, confidence, first_seen,
      last_seen, n_reposts, post_ids, source, field_provenance, offer_status, retired_at)
    VALUES ($1, 'sale', $2, $3, $4, $5, 'medium', $6, $6, 1, '{}', $7, '{}', 'active', $8)`,
  [id, loai, gia, dt, kv, `${D}T03:00:00Z`, nguon, nghi ? `${D}T04:00:00Z` : null]);
  if (can) {
    const [st, muc] = can.split("/");
    await admin.query(`INSERT INTO offer_unit (offer_id, status, muc) VALUES ($1, $2, $3)`, [id, st, muc]);
  }
  if (toa) {
    const [st, muc] = toa.split("/");
    await admin.query(`INSERT INTO offer_building (offer_id, status, muc) VALUES ($1, $2, $3)`, [id, st, muc || null]);
  }
  if (duAn) {
    await admin.query(`INSERT INTO offer_project (offer_id, source, project_node_id, status) VALUES ($1, $2, 1, 'mot_du_an')`, [id, nguon]);
  }
  return id;
}

/** Ma trận AC-1: mười một tin, mỗi ô một tin — kèm số viết trước cho ô (S03, vn-hn, apartment) và ô (S03, chua-ro, apartment). */
async function maTran() {
  await tin({ can: "gan/can" });
  await tin({ can: "gan/truc" });
  await tin({ toa: "gan/toa" });
  await tin({ toa: "gan/vung" });
  await tin({ duAn: true });
  await tin({});                              // khu cấp phường
  await tin({ kv: "vn-hn" });                 // chỉ tới tỉnh
  await tin({ kv: null });                    // chưa có khu vực
  await tin({ toa: "xung_dot/toa" });         // gắn mâu thuẫn → không tính gắn, rơi về phường
  await tin({ can: "gan/can", nghi: true });  // tin đã nghỉ → không đếm
  await tin({ kv: "vn-hn", duAn: true });     // dự án + khu cấp tỉnh → mức dự án
}
const MONG = { can: 1, truc: 1, toa: 1, phan_khu: 1, du_an: 2, phuong: 2, chi_tinh: 1, khong_kv: 0 };

/** Lượt do-hang-ngay thật (ghi), trả dòng do1-muc-gan của ngày. */
async function chay(ngay = D, opts = {}) {
  await voi(async (c) => {
    await c.query("BEGIN");
    try {
      await doHangNgay(c, { ngay, write: true, ...opts });
      await c.query("COMMIT");
    } catch (e) {
      await c.query("ROLLBACK");
      throw e;
    }
  });
}
const dongKiem = async (ngay) => (await admin.query(
  `SELECT id, status, detail FROM dq_check_results WHERE check_name = $1 AND detail::jsonb ->> 'ngay' = $2 ORDER BY id`, [KIEM, ngay])).rows;
const oCua = (d, nguon, vung, loai) => d.o.find((c) => c.nguon === nguon && c.vung === vung && c.loai === loai);
const theoMuc = (c) => Object.fromEntries(MUC.map((m, i) => [m, c?.n[i] ?? 0]));

async function kiemMaTran(dotBien) {
  await donSach();
  await maTran();
  await chay(D, { dotBien });
  const r = await dongKiem(D);
  assert.equal(r.length, 1, `${KIEM}: phải đúng một dòng ngày ${D}, thấy ${r.length}`);
  const d = JSON.parse(r[0].detail);
  const o = oCua(d, "S03", "vn-hn", "apartment");
  for (const m of MUC) assert.equal(theoMuc(o)[m], MONG[m], `mức ${m}: ô S03 · vn-hn · căn hộ phải ${MONG[m]} tin, thấy ${theoMuc(o)[m]}`);
  assert.equal(theoMuc(oCua(d, "S03", "chua-ro", "apartment")).khong_kv, 1, "mức khong_kv: tin không khu vực ở vùng chua-ro");
  for (const c of [...d.o, ...d.gop]) assert.equal(c.n.reduce((s, x) => s + x, 0), c.tong, `tổng tám ô ≠ số tin ở ô ${c.vung}|${c.loai}`);
  const ca = d.gop.find((c) => c.nguon === "S03" && c.vung === "*" && c.loai === "*");
  assert.deepEqual(ca.n, MUC.map((_, i) => d.o.filter((c) => c.nguon === "S03").reduce((s, c) => s + c.n[i], 0)), "dòng gộp = tổng ô nhỏ nhất");
  assert.equal(ca.tong, 10, "mười tin đang rao (tin đã nghỉ không đếm)");
}

// ---------- AC-1 ----------
test("DA14-AC-1 ma trận mười một tin: mỗi tin đang rao đúng một ô ở mức sâu nhất", () => kiemMaTran());
for (const [dot, mau] of [["dem-xung-dot", /mức toà|mức phuong|mức toa/], ["tinh-la-phuong", /mức phuong|mức chi_tinh/], ["dem-tin-nghi", /mức can|mười tin/]]) {
  test(`DA14-AC-1 đột biến ${dot} đỏ, thông điệp nêu tên mức`, async () => {
    await assert.rejects(() => kiemMaTran(dot), (e) => mau.test(e.message) || assert.fail(`đột biến ${dot}: thông điệp lạ ${e.message}`));
  });
}
test("DA14-AC-1 câu đếm có đủ ba bảng gắn khi DB đã áp; thiếu bảng thì mức tương ứng rỗng, không lỗi", () => {
  assert.match(sqlDem(), /offer_unit/);
  assert.doesNotMatch(sqlDem({ co: { p: true, b: true, u: false } }), /FROM offer_unit/);
});

// ---------- AC-2 (đường thật: lịch sử cấy, ngày VN) ----------
/** Ô (S06, vn-hn, apartment) 50 tin: `p` tin ở mức dự án, phần còn lại ở phường. */
async function o50(duAn) {
  for (let i = 0; i < 50; i++) await tin({ nguon: "S06", duAn: i < duAn });
}
const chiTietLs = (ngay, pDuAn) => JSON.stringify({ ngay, o: [{ nguon: "S06", vung: "vn-hn", loai: "apartment", tong: 100,
  n: [0, 0, 0, 0, pDuAn, 100 - pDuAn, 0, 0] }], gop: [] });
// Lượt sáng sớm giờ VN (06:30 ngày X = 23:30Z ngày X−1): ngày UTC của checked_at lệch ngày đo — chỗ đột biến lich-su-theo-checked-at sai.
async function lichSu({ checkedAt = (ngay) => `${luiNgay(ngay, 1)}T23:30:00Z` } = {}) {
  const ids = {};
  for (let k = 1; k <= 7; k++) {
    const ngay = luiNgay(D, k);
    ids[ngay] = (await admin.query(`INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1, $2, 'tat-ca', 'pass', $3)
      RETURNING id`, [checkedAt(ngay), KIEM, chiTietLs(ngay, 50)])).rows[0].id;
  }
  const d8 = luiNgay(D, 8);
  await admin.query(`INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1, $2, 'tat-ca', 'pass', $3)`,
    [checkedAt(d8), KIEM, chiTietLs(d8, 100)]);
  return ids;
}
async function kiemCanhBao(dotBien) {
  await donSach();
  await o50(22);                                // hôm nay 44%
  const ids = await lichSu();
  await chay(D, { dotBien });
  const r = await dongKiem(D);
  assert.equal(r.length, 1);
  const d = JSON.parse(r[0].detail);
  const cb = d.canh_bao.filter((c) => c.nguon === "S06" && c.vung === "vn-hn" && c.loai === "apartment" && c.muc === "du_an");
  assert.equal(cb.length, 1, `tb7: phải một cảnh báo mức du_an cho ô S06 · vn-hn · căn hộ, thấy ${JSON.stringify(d.canh_bao)}`);
  assert.deepEqual([r[0].status, cb[0].hom_nay, cb[0].tb7, cb[0].giam, cb[0].so_ngay], ["warn", 44, 50, 6, 7], "tb7, so_ngay, status");
  return ids;
}
test("DA14-AC-2 lượt do-hang-ngay thật với bảy ngày lịch sử 50% và D−8 100%: dòng D warn, tb7 50, so_ngay 7", () => kiemCanhBao());
test("DA14-AC-2 đột biến lich-su-theo-checked-at đỏ, thông điệp nêu tb7", async () => {
  await assert.rejects(() => kiemCanhBao("lich-su-theo-checked-at"), /tb7/);
});
test("DA14-AC-2 lượt 17:30Z ngày D−1 ghi vào ngày VN D; dòng D−1 giữ nguyên id", async () => {
  const ngay = ngayVn(Date.parse(`${luiNgay(D, 1)}T17:30:00Z`));
  assert.equal(ngay, D, "17:30Z là 00:30 giờ VN ngày kế");
  await donSach();
  await o50(22);
  const ids = await lichSu();
  await chay(ngay);
  const d1 = (await dongKiem(luiNgay(D, 1)));
  assert.deepEqual(d1.map((x) => x.id), [ids[luiNgay(D, 1)]], "dòng D−1 giữ nguyên id");
  assert.equal((await dongKiem(D)).length, 1);
});

// ---------- AC-5 ----------
async function kiemGhiLai(dotBien) {
  await donSach();
  await maTran();
  const khac = (await admin.query(`INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail)
    VALUES ($1, $2, 'tat-ca', 'pass', $3) RETURNING id, detail`, [`${luiNgay(D, 3)}T05:00:00Z`, KIEM, chiTietLs(luiNgay(D, 3), 10)])).rows[0];
  const doiChung = (await admin.query(`INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail)
    VALUES ($1, 'do1-giu-nhap', 'S03', 'skip', $2) RETURNING id, detail`, [`${luiNgay(D, 2)}T05:00:00Z`, JSON.stringify({ ngay: luiNgay(D, 2) })])).rows[0];
  await chay(D, { dotBien });
  await tin({ kv: "vn-hn" });                 // dữ liệu đổi trong ngày
  await chay(D, { dotBien });
  const r = await dongKiem(D);
  assert.equal(r.length, 1, `${KIEM}: chạy lại cùng ngày vẫn một dòng`);
  assert.equal(theoMuc(oCua(JSON.parse(r[0].detail), "S03", "vn-hn", "apartment")).chi_tinh, 2, "số mới sau khi dữ liệu đổi");
  for (const x of [khac, doiChung]) {
    const { rows } = await admin.query(`SELECT detail FROM dq_check_results WHERE id = $1`, [x.id]);
    assert.equal(rows[0]?.detail, x.detail, `bước xoá đụng dòng ngày khác (id ${x.id})`);
  }
}
test("DA14-AC-5 chạy lại cùng ngày: một dòng, số mới; dòng ngày khác và dòng do1-* khác giữ nguyên", () => kiemGhiLai());
test("DA14-AC-5 đột biến xoa-moi-ngay đỏ, thông điệp nêu bước xoá", async () => {
  await assert.rejects(() => kiemGhiLai("xoa-moi-ngay"), /bước xoá/);
});
test("DA14-AC-5 cấy tên nguồn thật vào mã vùng: lượt dừng LO TEN NGUON, không dòng nào được ghi", async () => {
  await donSach();
  const { rows: [ten] } = await admin.query(`SELECT real_name FROM public.source_registry WHERE code = 'S03'`);
  const vung = `vn-${ten.real_name.toLowerCase()}`;
  await khuVuc([[vung, null, "market", "Thị trường cấy"]]);
  await tin({ kv: vung });
  await assert.rejects(() => chay(D), /LO TEN NGUON/);
  assert.equal((await dongKiem(D)).length, 0, "không dòng nào được ghi");
});

// ---------- AC-5 cloud: câu đọc thật của sync-cloud ----------
test("DA14-AC-5-CLOUD câu đọc của sync-cloud mang dòng do1-muc-gan nguyên vẹn; s03-moc-ngay bị loại (đối chứng)", async () => {
  await donSach();
  await maTran();
  await chay(D);
  await admin.query(`INSERT INTO dq_check_results (check_name, entity, status, detail) VALUES ('s03-moc-ngay', 'S03', 'pass', '{"ngay":"x"}')`);
  const goc = (await dongKiem(D))[0].detail;
  const { rows } = await admin.query(localReadSql("dq_check_results", "check_name, detail"));
  const doc = rows.map((r) => JSON.parse(r.j));
  const dong = doc.filter((x) => x.check_name === KIEM);
  assert.equal(dong.length, 1, "dòng do1-muc-gan phải có trong tập đẩy");
  assert.equal(dong[0].detail, goc, "detail đi nguyên vẹn");
  assert.ok(!doc.some((x) => x.check_name === "s03-moc-ngay"), "đối chứng: s03-moc-ngay chỉ ở máy thu");
});

// ---------- AC-7: «Có phường» của 600 ----------
function sql600Goc() {
  for (const base of ["origin/main", "main"]) {
    try {
      const mb = execFileSync("git", ["-C", GOC, "merge-base", "HEAD", base], { encoding: "utf8" }).trim();
      return execFileSync("git", ["-C", GOC, "show", `${mb}:pipeline/sql/600_data_flow.sql`], { encoding: "utf8", maxBuffer: 1 << 24 });
    } catch { /* thử nhánh kế */ }
  }
  throw new Error("không đọc được 600 trên merge-base");
}
async function lamTuoi(sql) {
  await voi(async (c) => {
    await c.query(`SELECT set_config('oneinvest.flow_now', $1, false)`, [`${D}T05:00:00Z`]);
    await chayLamTuoi(c, sql);
  });
  const { rows } = await admin.query(`SELECT facts FROM data_flow_snapshot WHERE time_window = 'all'`);
  return rows[0].facts;
}
const nguonFacts = (f, s) => f.sources.find((x) => x.source === s);
async function kiem600(sql) {
  await donSach();
  await maTran();
  const moi = nguonFacts(await lamTuoi(sql), "S03");
  // Tin đang rao có khu cấp phường: căn, trục, toà, phân khu, dự án, phường, xung đột = 7; chỉ tới tỉnh 2, không khu vực 1.
  assert.equal(moi.withWard, 7, `with_ward: chỉ đếm khu cấp phường, thấy ${moi.withWard}`);
  assert.equal(moi.complete, 7, `complete: chỉ đếm khu cấp phường, thấy ${moi.complete}`);
  const cu = nguonFacts(await lamTuoi(sql600Goc()), "S03");
  for (const k of Object.keys(cu)) if (!["withWard", "complete"].includes(k)) assert.deepEqual(moi[k], cu[k], `cột ${k} đổi so với 600 trên main`);
  assert.equal(cu.withWard, 9, "đối chứng: 600 trên main đếm cả tin chỉ tới tỉnh");
}
test("DA14-AC-7 600: with_ward và complete chỉ đếm khu cấp phường; cột khác bằng 600 trên main", () => kiem600(SQL600));
test("DA14-AC-7 đột biến trả area_id IS NOT NULL đỏ, thông điệp nêu with_ward", async () => {
  const dot = SQL600.replace("/*<<<CO_PHUONG*/a.region_type = 'submarket'/*CO_PHUONG>>>*/", "/*<<<CO_PHUONG*/o.area_id IS NOT NULL/*CO_PHUONG>>>*/");
  assert.notEqual(dot, SQL600, "khuôn đột biến không khớp 600");
  await assert.rejects(() => kiem600(dot), /with_ward/);
});
