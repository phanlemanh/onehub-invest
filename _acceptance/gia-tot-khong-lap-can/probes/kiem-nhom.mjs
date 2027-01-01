// kiem-nhom.mjs — E3: phép kiểm viết riêng, KHÔNG nhập nhom-cung-can.mjs. Đọc cột nhóm và các trường gốc bằng SQL, tự tìm mã hàng và hướng trong chữ,
// rồi so mọi cặp trong mọi nhóm ở bảy dấu loại, chỗ, loại nhà, phòng ngủ, giá, diện tích. Có cặp trái thì thoát 1, in hai mã tin và tên dấu.
// Bộ đọc chữ có từ trước GT19 (docBaiS03, maMoi, tapPhanKhu) được dùng lại; không in chữ bài.
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { docBaiS03, gatSo } from "../../../pipeline/transform-zalo.mjs";
import { maMoi } from "../../../pipeline/lib/gom-tin-ma.mjs";
import { dauLuat, dauTap, TEP_E3, TEP_LUOT } from "./dau.mjs";
import { docTuDienPhanKhu, tapPhanKhu } from "../../../pipeline/lib/gom-tin-phan-khu.mjs";

const HUONG_TIN = { southeast: "ĐN", northeast: "ĐB", southwest: "TN", northwest: "TB" };
const HUONG_CHU = { "dong nam": "ĐN", dn: "ĐN", "dong bac": "ĐB", db: "ĐB", "tay nam": "TN", tn: "TN", "tay bac": "TB", tb: "TB" };
/** Số cuối là năm 202x–203x, trước nó trống hoặc là tháng, quý: mốc thời gian, không phải mã. Có dấu tách thì chỉ «Q» (quý) là mốc. */
function laMoc(w) {
  const so = w.replace(/[^0-9]/g, ""), dau = so.slice(0, -4);
  return /20[23]\d$/.test(so) && (dau === "" || (Number(dau) >= 1 && Number(dau) <= 12)) && (/^[A-Z]+\d+$/.test(w) || /^Q(UY|UI)?[1-4][.-]\d{4}$/.test(w));
}
/** Cắt mã theo dấu tách, đọc từ cuối về: hai số cuối là căn, một hai số trước là tầng, phần đầu là toà. `muc` 2 đủ căn, 1 có trục, 0 chỉ toà. */
function catMa(ma) {
  const khuc = ma.split(/[ ._-]+/), dau = khuc[0], sau = khuc.slice(1);
  const x = /^(.*?)[ ._-]*(?:[X*]{2}|\d?[X*])[._-]*(\d\d)$/.exec(ma);
  if (x) return { muc: 1, toa: x[1].split(/[ ._-]+/), truc: x[2] };
  let i = sau.length, duoi = "";
  while (i > 0 && duoi.replace(/\D/g, "").length < 3) duoi = sau[--i] + duoi;
  const so = duoi.replace(/\D/g, "");
  if (so.length >= 3 && so.length <= 4) return { muc: 2, toa: [dau, ...sau.slice(0, i)], tang: Number(so.slice(0, -2)), truc: so.slice(-2) + duoi.replace(/\d/g, "") };
  const lien = /^([A-Z]+\d+)(\d\d)$/.exec(dau); // S923.05: tầng dính vào tên toà
  if (so.length === 2 && lien) return { muc: 2, toa: [lien[1]], tang: Number(lien[2]), truc: duoi };
  return { muc: khuc.length === 1 && dau.replace(/\D/g, "").length >= 4 ? 2 : 0, toa: khuc };
}
const dauKhuc = (p, q) => p.slice(0, Math.min(p.length, q.length)).every((k, i) => k === q[i]);
/** Trái mã căn: ở mức chi tiết nhất mà hai bên cùng có, không mã nào của bên này đi được với mã nào của bên kia. */
function traiMaCan(x, y) {
  const [A, B] = [x, y].map((t) => [...t].filter((w) => !laMoc(w)).map(catMa));
  if (!A.length || !B.length) return false;
  const muc = Math.min(...[A, B].map((t) => Math.max(...t.map((k) => k.muc)))), khacO = (p, q) => p !== undefined && q !== undefined && p !== q;
  return !A.filter((k) => k.muc >= muc).some((p) => B.filter((k) => k.muc >= muc).some((q) => dauKhuc(p.toa, q.toa) && !khacO(p.tang, q.tang) && !khacO(p.truc, q.truc)));
}
/** Phép kiểm tự thử trước khi đọc DB: [bên này, bên kia, có trái không]. */
const TU_THU = [["S9 S9.0812", "S9 S9.0815", true], ["S1.03 S1.03.08.12", "S1.03 S1.03.15.12", true], ["S9 S9.XX12", "S9 S9.XX15", true], ["S9 S9.0812", "S9 S9XX15", true], ["S923.05", "S923.07", true],
  ["LS2026 S9.0812", "LS2026 S9.0815", true], ["A1205", "A1207", true], ["S9.0812", "S9", false], ["S9.08 S9.08.12", "S9-0812", false], ["S9.0812", "S9.XX12", false], ["S9.0812", "Q4.2026", false], ["S9.0812 S9.1015", "S9.1015", false]];
/** Một chữ cái và 5–6 số đứng riêng một từ; bỏ tháng năm và toà + tầng + số căn viết liền khi bài có nhắc toà ấy. */
function maHangRieng(chu) {
  const tu = chu.normalize("NFKC").toUpperCase().split(/[^\p{L}\p{N}.,\-]+/u).map((w) => w.replace(/^[.,\-]+|[.,\-]+$/g, ""));
  return tu.filter((w) => /^[A-Z]\d{5,6}$/.test(w)).filter((w) => {
    if (laMoc(w)) return false;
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
   WHERE ${moiTin ? "h.nhan IS NOT NULL AND o.source = 'S03' AND o.kind = 'sale'" : "h.same_home_group IS NOT NULL AND h.kind = 'sale'"} ORDER BY h.offer_id`);
  return rows.map((r) => {
    const bai = (r.bai ?? []).filter(Boolean), pr = bai.map((b) => docBaiS03(b).pr), chu = bai.map((b) => gatSo(b));
    return { id: r.offer_id, nhom: r.same_home_group, gia: r.gia, m2: r.m2, pn: r.bedrooms, loai: r.property_type, duAn: r.du_an, phuong: r.area_id, toa: r.building_key, truc: r.stack_key,
      maCan: new Set([...chu.flatMap((x) => [...maMoi(x)]), ...pr.flatMap((p) => (p.unit ? [String(p.unit).toUpperCase()] : []))]),
      maHang: new Set(chu.flatMap(maHangRieng)), tang: new Set(pr.map((p) => p.floor).filter((x) => x != null)), phanKhu: new Set(bai.flatMap((b) => [...tapPhanKhu(b, tuDien)])),
      huong: new Set([...chu.flatMap(huongRieng), ...(HUONG_TIN[r.direction_faces] ? [HUONG_TIN[r.direction_faces]] : [])]) };
  });
}

const haiTap = (x, y) => x.size && y.size && ![...x].some((p) => y.has(p));
const haiSo = (x, y) => x != null && y != null && String(x) !== String(y);
const quaMuc = (x, y, pct) => x == null || y == null || (Math.max(x, y) - Math.min(x, y)) * 100 > pct * Math.max(x, y) + 1e-6;
export function dauTrai(x, y) {
  const ra = [];
  if (traiMaCan(x.maCan, y.maCan)) ra.push("mã căn");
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
  const hong = TU_THU.filter(([a, b, trai]) => [[a, b], [b, a]].some(([p, q]) => traiMaCan(new Set(p.split(" ")), new Set(q.split(" "))) !== trai));
  if (hong.length) { console.log(`ĐỎ: phép kiểm tự thử sai ở ${hong.map((x) => x.slice(0, 2).join(" × ")).join("; ")}`); process.exit(2); }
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
  if (process.argv[2] === "--ghi-luot") {
    const tin = [...nhom].flatMap(([g, ds]) => ds.map((t) => [g, t.id])), luot = { dau: dauTap(tin), luat: dauLuat(), nhom: nhom.size, tin: tin.length };
    mkdirSync(path.dirname(TEP_LUOT), { recursive: true });
    writeFileSync(TEP_LUOT, `${JSON.stringify(luot)}\n`);
    // Dữ liệu mỗi ngày một khác nên lệch tập không phải là đỏ; đỏ hay không do E4 xét trên lượt đã đọc.
    const cu = existsSync(TEP_E3) ? JSON.parse(readFileSync(TEP_E3, "utf8")) : null;
    console.log(`  dấu tập nhóm ${luot.dau}, dấu luật ${luot.luat}; ${!cu ? "chưa có lượt đọc tay" : cu.dau === luot.dau ? "đúng tập đã đọc tay" : `khác tập đã đọc tay (${cu.nhom} nhóm, ${cu.tin} tin)`}`);
  }
  if (!nhom.size) console.log("ĐỎ: không có nhóm nào");
  process.exit(trai || !nhom.size ? 1 : 0);
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
