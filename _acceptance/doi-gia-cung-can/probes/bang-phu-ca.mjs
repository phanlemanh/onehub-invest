#!/usr/bin/env node
// GT6 đổi giá cùng căn — S1, bảng phủ ca (AGENTS.md «Trước khi viết mã cho transform…»): đếm trên DB lượt dựng từ bản chép
// DB máy thu, CHỈ ĐỌC (một giao dịch READ ONLY), CHỈ IN CON SỐ — không in mã tin, mã bài, tên, SĐT hay chữ bài.
//
// Đơn vị: tin S03 đang sống (view sale_offers). Người = seller_ref, vắng thì seller_phone_hash, vắng cả hai thì bỏ (đếm riêng).
// Mã và phân khu của tin = hợp của mã (maMoi) và tập phân khu (tapPhanKhu) đọc từ chữ mọi bài của tin, bằng ĐÚNG bộ đọc của GT5
// (nhánh feat/khoa-gom-hai-tang), nạp từ thư mục cây GT5 truyền ở --gt5 (một worktree tách rời ở sha GT5 là đủ).
//
// Dùng (trên M5, DB lượt từ bản chép 13/12):
//   DATABASE_URL=postgres://…/<db lượt> node bang-phu-ca.mjs --gt5 <cây GT5> [--ra <tệp json>]
// Thoát 0 = in bảng; 2 = sai đối số hay DB là DB chung «oneinvest».
import { writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const GT5 = arg("--gt5");
const RA = arg("--ra");
const URL_ = process.env.DATABASE_URL ?? "";
const tenDb = URL_.replace(/\?.*$/, "").split("/").pop();
if (!GT5 || !existsSync(join(GT5, "pipeline/lib/gom-tin-ma.mjs"))) { console.error("ĐỎ: --gt5 phải trỏ cây GT5 (có pipeline/lib/gom-tin-ma.mjs)"); process.exit(2); }
if (!URL_ || !tenDb || tenDb === "oneinvest") { console.error("ĐỎ: DATABASE_URL phải là DB lượt, không phải DB chung oneinvest"); process.exit(2); }

const nap = (p) => import(pathToFileURL(resolve(GT5, p)).href);
const { maMoi } = await nap("pipeline/lib/gom-tin-ma.mjs");
const { tapPhanKhu, docTuDienPhanKhu } = await nap("pipeline/lib/gom-tin-phan-khu.mjs");
const { gatSo } = await nap("pipeline/transform-zalo.mjs");
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const pgDir = [join(ROOT, "pipeline/node_modules/pg/lib/index.js"), join(GT5, "pipeline/node_modules/pg/lib/index.js")].find(existsSync);
if (!pgDir) { console.error("ĐỎ: không thấy gói pg ở pipeline/node_modules"); process.exit(2); }
const pg = (await import(pathToFileURL(pgDir).href)).default;

/** Lớp của một mã (định nghĩa «mã căn đầy đủ» chốt ở Cổng Phạm vi theo bảng này). */
export function lopMa(ma) {
  const m = /^([A-Z]+)(\d+)(.*)$/.exec(ma);
  if (!m) return "khac";
  const [, chu, so, duoi] = m;
  if (/^XX\d+$/.test(duoi)) return "toa-truc";          // S2xx13: toà + trục, chưa có tầng
  if (/^[.\-]\d+$/.test(duoi)) return "toa-can";         // S2.03, A-1203: toà + căn
  if (chu.length >= 2 && so.length >= 4) return chu.length <= 3 ? "toa-hoac-ma-tin" : "ma-tin";
  if (so.length >= 3) return "toa-so-dai";               // S203, A1205: toà và số căn viết liền (cách tách chưa chắc)
  return "toa";                                          // S2, B12: chỉ toà
}
const DU = new Set(["toa-can", "toa-so-dai", "toa-hoac-ma-tin", "ma-tin"]); // ứng viên «mã căn đầy đủ» (bảng tách theo lớp)

const c = new pg.Client({ connectionString: URL_ });
await c.connect();
await c.query("BEGIN READ ONLY");
const tuDien = await docTuDienPhanKhu(c);
const { rows: tin } = await c.query(`
  SELECT offer_id, coalesce(seller_ref, seller_phone_hash) AS nguoi, kind, bedrooms, area_m2, price_vnd, first_seen, post_ids
    FROM sale_offers WHERE source = 'S03'`);
const { rows: bai } = await c.query(`
  SELECT DISTINCT ON (post_id) post_id, text FROM stg_zalo_posts
   WHERE post_id = ANY ($1::text[]) ORDER BY post_id, captured_at DESC`, [tin.flatMap((t) => t.post_ids ?? [])]);
await c.query("ROLLBACK");
await c.end();
const chuCua = new Map(bai.map((b) => [b.post_id, b.text ?? ""]));

const dem = {};
const cong = (k, n = 1) => { dem[k] = (dem[k] ?? 0) + n; };
const ds = tin.map((t) => {
  const chu = (t.post_ids ?? []).map((p) => chuCua.get(p) ?? "");
  const ma = [...new Set(chu.flatMap((x) => maMoi(gatSo(x))))].sort();
  const pk = [...new Set(chu.flatMap((x) => tapPhanKhu(x, tuDien)))].sort();
  return { ...t, ma, pk, gia: t.price_vnd == null ? null : Number(t.price_vnd) };
});
cong("tin_s03_song", ds.length);
for (const t of ds) {
  if (!t.nguoi) cong("tin_khong_nguoi");
  if (!t.ma.length) cong("tin_khong_ma");
  const lop = new Set(t.ma.map(lopMa));
  for (const l of lop) cong(`tin_co_lop:${l}`);
  if (t.bedrooms != null && t.area_m2 != null && t.pk.length && t.ma.length) cong("tin_du_bon_truong");
}

// (A) Cặp (người, mã) với mã thuộc lớp đầy đủ, có ≥ 2 tin: con số «47» của audit đo lại trên toàn bản chép.
const theoCap = new Map();
for (const t of ds) {
  if (!t.nguoi) continue;
  for (const m of t.ma) {
    const l = lopMa(m);
    if (!DU.has(l)) continue;
    const k = `${t.nguoi}|${t.kind}|${m}`;
    theoCap.set(k, { lop: l, tin: [...(theoCap.get(k)?.tin ?? []), t] });
  }
}
const lyDo = (a) => {
  const khac = [];
  const cung = (f) => new Set(a.map(f)).size === 1;
  if (!cung((t) => t.gia)) khac.push("gia");
  if (!cung((t) => String(t.area_m2))) khac.push("dt");
  if (!cung((t) => String(t.bedrooms))) khac.push("pn");
  if (!cung((t) => t.pk.join(","))) khac.push("pk");
  if (!cung((t) => t.ma.join(","))) khac.push("bo-ma");
  return khac.length ? khac.join("+") : "khong-khac";
};
const huong = (a) => {
  const g = [...a].sort((x, y) => new Date(x.first_seen) - new Date(y.first_seen)).map((t) => t.gia).filter((x) => x != null);
  let len = 0, xuong = 0;
  for (let i = 1; i < g.length; i++) { if (g[i] > g[i - 1]) len++; else if (g[i] < g[i - 1]) xuong++; }
  return len && xuong ? "len-xuong" : xuong ? "giam" : len ? "tang" : "khong-doi";
};
const ngayGiua = [];
for (const { lop, tin: a } of theoCap.values()) {
  if (a.length < 2) continue;
  cong("A_cap_nguoi_ma_nhieu_tin");
  cong(`A_lop:${lop}`);
  cong(`A_ly_do:${lyDo(a)}`);
  cong(`A_so_tin:${Math.min(a.length, 4)}${a.length >= 4 ? "+" : ""}`);
  if (lyDo(a) === "gia") cong(`A_chi_gia_huong:${huong(a)}`);
  // Tách cặp chỉ khác giá theo độ đủ trường (gap-probe P1): «có» = mọi tin của cặp có trường ấy.
  if (lyDo(a) === "gia") {
    const co = (f) => a.every(f);
    const dt = co((t) => t.area_m2 != null), pn = co((t) => t.bedrooms != null), pk = co((t) => t.pk.length > 0);
    cong(`A_chi_gia_tach:${dt && pn && pk ? "du-bon" : dt && pn ? "thieu-pk" : dt || pn ? "thieu-dt-hoac-pn" : "thieu-ca-dt-pn"}`);
  }
  const t = a.map((x) => new Date(x.first_seen).getTime()).sort((x, y) => x - y);
  for (let i = 1; i < t.length; i++) ngayGiua.push((t[i] - t[i - 1]) / 86_400_000);
}
ngayGiua.sort((x, y) => x - y);
const pv = (p) => (ngayGiua.length ? Math.round(ngayGiua[Math.floor(p * (ngayGiua.length - 1))] * 10) / 10 : null);
dem.A_ngay_giua_hai_tin = { trung_vi: pv(0.5), p90: pv(0.9), n: ngayGiua.length };

// (B) Cùng mã đầy đủ, KHÁC người: hai môi giới cùng căn (Q1 mục 41: hai tin, không gộp) — đếm để biết cỡ, không đổi.
const theoMa = new Map();
for (const t of ds) for (const m of t.ma) if (DU.has(lopMa(m)) && t.nguoi) theoMa.set(`${t.kind}|${m}`, new Set([...(theoMa.get(`${t.kind}|${m}`) ?? []), t.nguoi]));
for (const s of theoMa.values()) if (s.size >= 2) cong("B_ma_nhieu_nguoi");

// (C) Cùng người, cùng loại, pn, dt, pk, KHÔNG mã đầy đủ, khác giá: ngoài phạm vi theo câu giao («chỉ áp khi có mã căn đầy đủ
// hoặc trục cộng diện tích») — đếm để biết phần không phủ.
const khongMa = new Map();
for (const t of ds) {
  if (!t.nguoi || t.ma.some((m) => DU.has(lopMa(m))) || t.bedrooms == null || t.area_m2 == null) continue;
  const truc = t.ma.filter((m) => lopMa(m) === "toa-truc");
  const k = `${t.nguoi}|${t.kind}|${t.bedrooms}|${t.area_m2}|${t.pk.join(",")}|${truc.join(",")}`;
  khongMa.set(k, { truc: truc.length > 0, tin: [...(khongMa.get(k)?.tin ?? []), t] });
}
for (const { truc, tin: a } of khongMa.values()) {
  if (a.length < 2 || new Set(a.map((t) => t.gia)).size < 2) continue;
  cong(truc ? "C_truc_dt_khac_gia" : "C_khong_ma_khac_gia");
}

const ra = { db: tenDb, luc: new Date().toISOString(), dem };
console.log(JSON.stringify(ra, null, 2));
if (RA) writeFileSync(RA, `${JSON.stringify(ra, null, 2)}\n`);
