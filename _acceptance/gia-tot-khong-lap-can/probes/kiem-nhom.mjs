// kiem-nhom.mjs — E3: phép kiểm viết riêng, KHÔNG nhập nhom-cung-can.mjs. Đọc cột nhóm và các trường gốc bằng SQL, tự tìm mã hàng và hướng trong chữ,
// rồi so mọi cặp trong mọi nhóm ở bảy dấu loại, chỗ, loại nhà, phòng ngủ, giá, diện tích. Có cặp trái thì thoát 1, in hai mã tin và tên dấu.
// Bộ đọc chữ có từ trước GT19 (docBaiS03, maMoi, tapPhanKhu) được dùng lại; không in chữ bài.
import { createRequire } from "node:module";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { docBaiS03, gatSo } from "../../../pipeline/transform-zalo.mjs";
import { maMoi } from "../../../pipeline/lib/gom-tin-ma.mjs";
import { docTuDienPhanKhu, tapPhanKhu } from "../../../pipeline/lib/gom-tin-phan-khu.mjs";

const HUONG_TIN = { southeast: "ĐN", northeast: "ĐB", southwest: "TN", northwest: "TB" };
const HUONG_CHU = { "dong nam": "ĐN", dn: "ĐN", "dong bac": "ĐB", db: "ĐB", "tay nam": "TN", tn: "TN", "tay bac": "TB", tb: "TB" };
/** Một chữ cái và 5–6 số đứng riêng một từ; bỏ tháng năm và toà + tầng + số căn viết liền khi bài có nhắc toà ấy. */
function maHangRieng(chu) {
  const tu = chu.normalize("NFKC").toUpperCase().split(/[^\p{L}\p{N}.,\-]+/u).map((w) => w.replace(/^[.,\-]+|[.,\-]+$/g, ""));
  return tu.filter((w) => /^[A-Z]\d{5,6}$/.test(w)).filter((w) => {
    const thang = Number(w.slice(1, -4)), nam = w.slice(-4), tang = Number(w.slice(-4, -2));
    if (w[0] === "T" && thang >= 1 && thang <= 12 && nam.startsWith("20")) return false;
    return !(tang >= 1 && tang <= 60 && chu.toUpperCase().split(/[^\p{L}\p{N}]+/u).includes(w.slice(0, -4)));
  });
}
function huongRieng(chu) {
  const s = chu.normalize("NFKC").normalize("NFD").replace(/\p{M}/gu, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/[^a-z0-9:|/\-]+/g, " ");
  const ra = [];
  for (const m of s.matchAll(/(?:huong|ban cong|bc) ?:? ?([a-z \-/|:]{2,24})/g)) for (const k of m[1].matchAll(/\b(dong ?nam|dong ?bac|tay ?nam|tay ?bac|dn|db|tn|tb)\b/g)) ra.push(HUONG_CHU[k[1].replace(/^(dong|tay)(?=\w)/, "$1 ").replace(/ +/g, " ")]);
  return ra;
}

/** Trường gốc của tin trong nhóm (hoặc mọi tin bán S03 có nhãn khi `moiTin`). */
export async function docTruong(c, { moiTin = false } = {}) {
  const tuDien = await docTuDienPhanKhu(c);
  const { rows } = await c.query(`SELECT h.offer_id, h.same_home_group, o.price_vnd::float8 AS gia, o.area_m2::float8 AS m2, o.bedrooms, o.property_type, o.area_id, o.direction_faces, o.source, o.kind,
      (SELECT p.project_node_id::text FROM offer_project p WHERE p.offer_id = h.offer_id) AS du_an, u.building_key, u.stack_key,
      (SELECT array_agg(z.text) FROM (SELECT DISTINCT ON (post_id) text FROM stg_zalo_posts WHERE post_id = ANY(o.post_ids) ORDER BY post_id, captured_at DESC) z) AS bai
    FROM offer_price_rank h JOIN sale_offers o USING (offer_id) LEFT JOIN offer_unit u ON u.offer_id = h.offer_id
   WHERE ${moiTin ? "h.nhan IS NOT NULL AND o.source = 'S03' AND o.kind = 'sale'" : "h.same_home_group IS NOT NULL"} ORDER BY h.offer_id`);
  return rows.map((r) => {
    const bai = (r.bai ?? []).filter(Boolean), pr = bai.map((b) => docBaiS03(b).pr), chu = bai.map((b) => gatSo(b));
    return { id: r.offer_id, nhom: r.same_home_group, gia: r.gia, m2: r.m2, pn: r.bedrooms, loai: r.property_type, duAn: r.du_an, phuong: r.area_id, toa: r.building_key, truc: r.stack_key,
      maCan: new Set([...chu.flatMap((x) => [...maMoi(x)]), ...pr.flatMap((p) => (p.unit ? [String(p.unit).toUpperCase()] : []))]),
      maHang: new Set(chu.flatMap(maHangRieng)), tang: new Set(pr.map((p) => p.floor).filter((x) => x != null)), phanKhu: new Set(bai.flatMap((b) => [...tapPhanKhu(b, tuDien)])),
      huong: new Set([...chu.flatMap(huongRieng), ...(HUONG_TIN[r.direction_faces] ? [HUONG_TIN[r.direction_faces]] : [])]) };
  });
}

const haiTap = (x, y, cung = (p, q) => p === q) => x.size && y.size && ![...x].some((p) => [...y].some((q) => cung(p, q)));
const haiSo = (x, y) => x != null && y != null && String(x) !== String(y);
const quaMuc = (x, y, pct) => x == null || y == null || (Math.max(x, y) - Math.min(x, y)) * 100 > pct * Math.max(x, y) + 1e-6;
const phanDau = (p, q) => p === q || (q.startsWith(p) && ".-X".includes(q[p.length])) || (p.startsWith(q) && ".-X".includes(p[q.length]));
export function dauTrai(x, y) {
  const ra = [];
  if (haiTap(x.maCan, y.maCan, phanDau)) ra.push("mã căn");
  if (haiSo(x.toa, y.toa)) ra.push("toà");
  if (haiSo(x.truc, y.truc)) ra.push("trục");
  if (haiTap(x.tang, y.tang)) ra.push("tầng");
  if (haiTap(x.phanKhu, y.phanKhu)) ra.push("phân khu");
  if (haiTap(x.huong, y.huong)) ra.push("hướng");
  if (haiTap(x.maHang, y.maHang)) ra.push("mã hàng");
  if (x.loai !== y.loai) ra.push("loại nhà");
  if (x.duAn !== y.duAn || (x.duAn == null && (x.phuong == null || x.phuong !== y.phuong))) ra.push("dự án");
  if (haiSo(x.pn, y.pn)) ra.push("phòng ngủ");
  if (quaMuc(x.gia, y.gia, 5)) ra.push("giá");
  if (quaMuc(x.m2, y.m2, 3)) ra.push("diện tích");
  return ra;
}

async function main() {
  if (!/\/oneinvest_suite_gt19_[a-z_]+_\d+$/.test(process.env.DATABASE_URL ?? "")) { console.log("ĐỎ: không phải DB của lượt"); process.exit(2); }
  const pg = createRequire(path.resolve("pipeline/package.json"))("pg");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL, options: "-c default_transaction_read_only=on -c jit=off" });
  await c.connect();
  const nhom = Map.groupBy(await docTruong(c), (t) => t.nhom);
  await c.end();
  let cap = 0, trai = 0;
  const co = {};
  for (const ds of nhom.values()) for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) {
    cap++;
    const d = dauTrai(ds[i], ds[j]);
    for (const [k, f] of [["mã căn", "maCan"], ["mã hàng", "maHang"], ["tầng", "tang"], ["phân khu", "phanKhu"], ["hướng", "huong"]]) if (ds[i][f].size && ds[j][f].size) co[k] = (co[k] ?? 0) + 1;
    for (const f of ["toa", "truc"]) if (ds[i][f] && ds[j][f]) co[f] = (co[f] ?? 0) + 1;
    if (d.length) { trai++; console.log(`ĐỎ: ${ds[i].id} × ${ds[j].id}: ${d.join(", ")}`); }
  }
  console.log(`  phép kiểm riêng: ${nhom.size} nhóm, ${cap} cặp, ${trai} cặp trái; cặp so được theo dấu ${JSON.stringify(co)}`);
  if (!nhom.size) console.log("ĐỎ: không có nhóm nào");
  process.exit(trai || !nhom.size ? 1 : 0);
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
