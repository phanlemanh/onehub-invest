// kiem-lap.mjs [--ghi-luot] — E3: phép đếm viết riêng, KHÔNG nhập nhom-cung-can.mjs hay doc-tin-cung-can.mjs. Tự đọc chứng cứ bằng SQL, tự tìm mọi cặp tin trên màn có bằng chứng
// cùng căn (AC-1), rồi xét: cặp chung nhóm có trái nhau không; cặp có bằng chứng mà ở hai dòng có đúng một trong bốn lý do của AC-3 không. Không lý do nào thì là dòng lặp.
// Thoát 1 khi có cặp trái trong nhóm, còn dòng lặp, hay quá trần số cặp giữ hai dòng. Chỉ in số đếm và mã tin. Bảy dấu loại dùng lại phép kiểm riêng của GT19 (kiem-nhom.mjs).
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gatSo } from "../../../pipeline/transform-zalo.mjs";
import { normText } from "../../../pipeline/lib/norm-text.mjs";
import { dauTrai, docTruong } from "../../gia-tot-khong-lap-can/probes/kiem-nhom.mjs";
import { dauLuat, dauTap, soLuot, TEP_E3, TEP_LUOT } from "./dau-thue.mjs";

const LOAI = { rent_lt: "thuê", sale: "bán" }, TRAN_CAP = { rent_lt: 2, sale: 6 };
const COT = ["block_raw", "unit_number", "direction_faces", "view", "furnished", "legal_status", "floor_level", "floor", "floor_raw", "stack", "bathrooms", "subdivision_raw"];
const giao = (x, y) => [...x].some((k) => y.has(k));

/** Chứng cứ của mọi tin S03 có nhãn. Ảnh đếm trên mọi tin S03; mã của tin thuê quy toà viết liền, tách mã môi giới. */
export async function docHet(c) {
  const { rows: a } = await c.query(`SELECT o.offer_id, o.bedrooms AS pn, x.sha FROM sale_offers o JOIN stg_zalo_posts z ON z.post_id = ANY(o.post_ids)
    CROSS JOIN LATERAL jsonb_path_query(CASE WHEN jsonb_typeof(z.media_files) = 'array' THEN z.media_files END, 'lax $[*].sha256') AS m(v) CROSS JOIN LATERAL (SELECT m.v #>> '{}' AS sha) x
    WHERE o.source = 'S03' AND x.sha <> '' GROUP BY 1, 2, 3`);
  const anh = Map.groupBy(a, (r) => r.sha), cua = Map.groupBy(a, (r) => r.offer_id), tran = new Set();
  for (const [sha, ds] of anh) { const pn = new Set(ds.map((r) => r.pn).filter((x) => x !== null).map(Number)); if (ds.length > 6 || pn.size > 1) tran.add(sha); }
  const { rows } = await c.query(`SELECT h.offer_id, h.kind, h.cap, h.nut, to_jsonb(o) AS j, h.same_home_group AS nhom, coalesce(o.seller_phone_hash, NULLIF(o.seller_ref, '')) AS nguoi,
      o.last_seen >= now() - interval '45 days' AND h.duoi_trung_vi_pct BETWEEN 5 AND 50 AS tren_man,
      (SELECT array_agg(z.text) FROM (SELECT DISTINCT ON (post_id) text FROM stg_zalo_posts WHERE post_id = ANY(o.post_ids) ORDER BY post_id, captured_at DESC) z) AS bai
    FROM offer_price_rank h JOIN sale_offers o USING (offer_id) WHERE h.nhan IS NOT NULL AND o.source = 'S03'`);
  const truong = new Map((await docTruong(c, { moiTin: true })).map((t) => [t.id, t]));
  for (const t of await truongThue(c)) truong.set(t.id, t);
  const ds = rows.map((r) => {
    const sha = new Set((cua.get(r.offer_id) ?? []).map((x) => x.sha)), j = r.j;
    return { ...truong.get(r.offer_id), id: r.offer_id, kind: r.kind, nhom: r.nhom ?? r.offer_id, trenMan: r.tren_man, nguoi: r.nguoi, anh: sha, anhTot: new Set([...sha].filter((s) => !tran.has(s))),
      hien: [r.cap, r.nut, r.nguoi, j.bedrooms, j.area_m2 == null ? null : Math.round(Number(j.area_m2)), j.price_vnd, ...COT.map((k) => JSON.stringify(j[k] ?? null))].join("¦"),
      ban: [...new Set((r.bai ?? []).filter(Boolean).map((b) => normText(gatSo(b))).filter(Boolean))].map((s) => { const w = s.split(/\s+/); return new Set(w.length < 3 ? [w.join(" ")] : w.slice(2).map((_, i) => w.slice(i, i + 3).join(" "))); }) };
  });
  return { ds, soAnh: anh.size, soTran: tran.size };
}
/** Trường của tin thuê có nhãn: docTruong của GT19 chỉ đọc tin bán, nên đọc lại ở đây bằng cùng bộ đọc chữ, rồi quy mã của tin thuê. */
async function truongThue(c) {
  const gia = { query: (q, v) => (typeof q === "string" && q.includes("o.kind = 'sale'") ? c.query(q.replaceAll("o.kind = 'sale'", "o.kind = 'rent_lt'"), v) : c.query(q, v)) };
  const ds = await docTruong(gia, { moiTin: true });
  for (const t of ds) {
    Object.assign(t, quyMaThue(t.maCan));
  }
  return ds;
}
/** Quy mã của một tin thuê: bỏ mốc năm, chấm lại toà viết liền (S503, S503.0812, S5.030812), để riêng mã hai tới bốn chữ cái và bốn tới sáu số. */
function quyMaThue(tap) {
  const cham = (m) => {
    const [dau, ...sau] = m.split(/[._-]/), k = /^([A-Z]{1,3}\d\d?)(0[1-9])$/.exec(dau);
    if (k && (!sau.length || (sau.length === 1 && /^\d{4}$/.test(sau[0])))) return [k[1], k[2], ...sau].join(".");
    return sau.length === 1 && /^\d{6}$/.test(sau[0]) && /^[A-Z]{1,3}\d\d?$/.test(dau) ? [dau, sau[0].slice(0, 2), sau[0].slice(2)].join(".") : m;
  };
  const ma = [...tap].filter((m) => !laMocNam(m)).map(cham), moi = ma.filter((m) => /^[A-Z][A-Z][A-Z]?[A-Z]?\d{4}\d?\d?$/.test(m));
  return { maCan: new Set(ma.filter((m) => !moi.includes(m))), moiGioi: new Set(moi) };
}
/** Mã viết liền chung chữ đầu với một toà mà hai tin có ghi → viết lại có chấm để phép cắt mã của GT19 so được. Bốn số: theo toà nào hợp thì lấy toà ấy. */
function chamMaLien(x, y) {
  const ghi = [...x.maCan, ...y.maCan], chu = (m) => m.match(/^[A-Z]*/)[0];
  return (t) => new Set([...t.maCan, ...[...(t.moiGioi ?? [])].filter((m) => ghi.some((k) => chu(k) === chu(m))).flatMap((m) => {
    const so = m.slice(chu(m).length), can = so.slice(-2);
    if (so.length > 4) return [`${m.slice(0, -4)}.${so.slice(-4)}`];
    // Bốn số không nói tầng: mượn tầng của mã kia khi cùng toà, cùng số căn.
    const cung = ghi.filter((k) => { const [toa, ...sau] = k.split(/[ ._-]/); return toa === m.slice(0, -2) && (!sau.length || sau.join("").endsWith(can)); });
    return [...cung, `${m.slice(0, -3)}.0${so.slice(1)}`];
  })]);
}
const giong = (x, y) => { let max = 0; for (const a of x.ban) for (const b of y.ban) { const g = [...a].filter((w) => b.has(w)).length; max = Math.max(max, g / (a.size + b.size - g)); } return max; };
const gon = (m) => m.replace(/[ ._-]/g, "");
/** Mã căn đầy đủ: sau tên toà còn từ ba số (tầng và căn), hay toà, tầng, căn viết liền từ bốn số, hay «S923.05». «S5.03», «S106» chỉ là tên toà. */
function du(m) {
  const [dau, ...sau] = m.split(/[ ._-]+/);
  if (!/^[A-Z]/.test(dau) || /[X*]/.test(sau.join(""))) return false;
  const so = sau.join("").replace(/\D/g, "").length, lien = (dau.match(/\d+/)?.[0] ?? "").length;
  return sau.length ? so >= 3 || (so === 2 && lien === 3) : lien >= 4;
}
const laMocNam = (m) => /^[A-Z]*(0?[1-9]|1[0-2])?20[23]\d$/.test(gon(m));
/** Mã trục «C3L2.XX05»: có tên toà và số căn, che tầng. */
const truc = (t) => new Set([...t.maCan].filter((m) => /^[A-Z]{1,3}\d.*(?:[X*]{2}|[X*]\.|\d[X*])[ ._-]?\d{2}$/.test(m)).map(gon));
const maDu = (t) => new Set([...t.maCan].filter((m) => du(m) && !laMocNam(m)).map(gon));

/** Loại bằng chứng hai tin là cùng căn theo AC-1, hoặc null; «ảnh tràn» khi ảnh chung duy nhất là ảnh không dùng được. */
export function bangChung(x, y) {
  const duM2 = x.m2 != null && y.m2 != null, cungM2 = duM2 || (x.m2 == null && y.m2 == null);
  const thue = x.kind === "rent_lt"; // ảnh chỉ là bằng chứng ở tin thuê, chữ chỉ ở tin bán
  if (thue && giao(x.anhTot, y.anhTot)) return "ảnh";
  if (cungM2 && (giao(maDu(x), maDu(y)) || giao(x.maHang, y.maHang) || giao(x.moiGioi ?? new Set(), y.moiGioi ?? new Set()))) return "mã";
  const het = x.nguoi != null && x.hien === y.hien;
  if (!thue && het && giao(truc(x), truc(y))) return "trục";
  if (!thue && cungM2 && (duM2 || (het && !(x.anh.size && y.anh.size && !giao(x.anh, y.anh)))) && giong(x, y) >= 0.8) return "chữ";
  return thue && giao(x.anh, y.anh) ? "ảnh tràn" : null;
}
/** Chỗ trái nhau của hai tin; m² thiếu một bên là trái trừ khi hai tin thuê chung ảnh, thiếu cả hai thì không. */
export function trai(x, y) {
  const d = dauTrai({ ...x, maHang: new Set(x.maHang) }, { ...y, maHang: new Set(y.maHang) }).filter((k) => k !== "diện tích");
  const le = (p, q) => [...(p.moiGioi ?? [])].some((m) => !(q.moiGioi ?? new Set()).has(m)), cham = chamMaLien(x, y), chiMa = (t) => ({ ...t, maCan: cham(t), maHang: new Set() });
  // Tin thuê: mã viết liền để riêng cùng mã môi giới. Mỗi bên một mã riêng là trái; hai tin có ghi toà cùng chữ đầu thì đọc mã ấy thành số căn rồi so lại.
  const maCan = (le(x, y) && le(y, x)) || dauTrai(chiMa(x), chiMa(y)).includes("mã căn");
  if (x.kind === "rent_lt" && maCan !== d.includes("mã căn")) { if (maCan) d.push("mã căn"); else d.splice(d.indexOf("mã căn"), 1); }
  const m2 = (x.m2 == null) !== (y.m2 == null) ? !(x.kind === "rent_lt" && giao(x.anhTot, y.anhTot)) : x.m2 != null && (Math.max(x.m2, y.m2) - Math.min(x.m2, y.m2)) * 100 > 3 * Math.max(x.m2, y.m2) + 1e-6;
  return x.kind === y.kind ? (m2 ? [...d, "diện tích"] : d) : [...d, "bán với thuê"];
}

/** Phép đếm tự thử trước khi đọc DB: mã của hai tin thuê, có trái nhau ở mã căn không. Mọi cách viết toà có trong dữ liệu; mã bịa. */
const TU_THU = [["GS21215", "GS3.0812", true], ["GS21215", "GS3", true], ["GS21215", "GS3XX15", true], ["GS21215", "GS2XX16", true], ["GS21215", "GS2.0816", true], ["GS21215", "GS2.1215", false], ["GS21215", "GS2", false], ["GS21215", "GS2 12.15", false],
  ["GS21215", "GS31215", true], ["ZZZ12345 GS21215", "ZZZ12345 GS3.0812", true], ["ZZZ12345 GS21215", "ZZZ12345", false], ["ZZZ12345", "GS3.0812", false], ["GS21215 GS3.0816", "GS21215", false], ["BS1612", "BS17.0812", true], ["BS1612", "BS16.0812", false],
  ["BS160803", "BS17", true], ["BS160803", "BS1608.03", false], ["S503", "S5.04", true], ["S503.0812", "S5.03", false], ["S503.0812", "S5.04", true], ["S5.030812", "S503.0812", false], ["LS2026", "ZZZ12345", false], ["LS2026", "KM2027", false]];
const tinThu = (ma) => ({ kind: "rent_lt", ...quyMaThue(new Set(ma.match(/[A-Z]+\d\S*(?: (?:XX\d\d|\d\d\.\d\d))?/g))), maHang: new Set(), tang: new Set(), phanKhu: new Set(), huong: new Set(), duAn: "d", loai: "l", gia: 1, m2: 1, anhTot: new Set() });
const tuThu = () => TU_THU.filter(([a, b, muon]) => [[a, b], [b, a]].some(([p, q]) => trai(tinThu(p), tinThu(q)).includes("mã căn") !== muon)).map((x) => x.slice(0, 2).join(" × "));

async function main() {
  const hong = tuThu();
  if (hong.length) { console.log(`ĐỎ: phép đếm tự thử sai ở ${hong.join("; ")}`); process.exit(2); }
  if (process.argv[2] === "--tu-thu") { console.log(`  phép đếm tự thử: ${TU_THU.length} cặp đúng`); return; }
  if (!/\/oneinvest_suite_gt19_thue_[a-z]+_\d+$/.test(process.env.DATABASE_URL ?? "")) { console.log("ĐỎ: không phải DB của lượt"); process.exit(2); }
  const pg = createRequire(path.resolve("pipeline/package.json"))("pg");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL, options: "-c default_transaction_read_only=on -c jit=off" });
  await c.connect();
  const { ds, soAnh, soTran } = await docHet(c);
  const ngoai = (await c.query(`SELECT count(*)::int AS n FROM offer_price_rank h JOIN sale_offers o USING (offer_id) WHERE h.same_home_group IS NOT NULL AND (h.nhan IS NULL OR o.source <> 'S03')`)).rows[0].n;
  // Dấu của bản DB: đủ để biết bảng đọc tay có đọc trên đúng bản này không.
  const db = dauTap((await c.query(`SELECT 'tin' AS k, concat_ws(' ', count(*), max(last_seen), sum(price_vnd)) AS v FROM sale_offers WHERE source = 'S03' UNION ALL SELECT 'bai', concat_ws(' ', count(*), max(captured_at)) FROM stg_zalo_posts`)).rows.map((r) => [r.k, r.v]));
  await c.end();
  const loi = [];
  if (ngoai) loi.push(`${ngoai} tin không nhãn hay không phải S03 mang mã nhóm`);
  console.log(`  ảnh S03: ${soAnh} ảnh khác nhau, ${soTran} ảnh dùng tràn bị loại`);
  const nhom = [...Map.groupBy(ds, (t) => t.nhom).values()].filter((g) => g.length > 1);
  let cap = 0, soTrai = 0;
  for (const g of nhom) g.forEach((x, i) => g.slice(0, i).forEach((y) => { cap++; const d = trai(x, y); if (d.length) { soTrai++; const [p, q] = [x.id, y.id].sort(); loi.push(`${p} × ${q}: ${d.join(", ")}`); } }));
  console.log(`  ${nhom.length} nhóm, ${cap} cặp trong nhóm, ${soTrai} cặp trái nhau`);
  for (const [kind, ten] of Object.entries(LOAI)) {
    const man = ds.filter((t) => t.kind === kind && t.trenMan), dong = Map.groupBy(man, (t) => t.nhom), loai = {}, ly = {}, lap = [];
    const gn = nhom.filter((g) => g[0].kind === kind);
    for (const g of gn) { const s = new Set(g.flatMap((x, i) => g.slice(0, i).map((y) => bangChung(x, y)))); s.delete(null); s.delete("ảnh tràn"); const k = [...s].sort().join("+") || "không rõ"; loai[k] = (loai[k] ?? 0) + 1; }
    if (loai["không rõ"]) loi.push(`${loai["không rõ"]} nhóm ${ten} mà phép đếm riêng không thấy bằng chứng nào`);
    const cha = new Map([...dong.keys()].map((k) => [k, k])), goc = (k) => { while (cha.get(k) !== k) k = cha.get(k); return k; };
    const theo = Map.groupBy(man, (t) => `${t.duAn ?? `p:${t.phuong}`}|${t.loai}`);
    let giu = 0;
    for (const o of theo.values()) for (let i = 0; i < o.length; i++) for (let j = 0; j < i; j++) {
      const [x, y] = [o[i], o[j]];
      if (x.nhom === y.nhom) continue;
      const b = bangChung(x, y);
      if (!b) continue;
      const d = trai(x, y);
      const vi = d.includes("giá") || d.includes("diện tích") ? "lệch giá hay m²" : d.length ? "trái dấu loại hay số phòng" : b === "ảnh tràn" ? "ảnh dùng tràn"
        : ds.filter((t) => t.nhom === x.nhom).some((p) => ds.filter((t) => t.nhom === y.nhom).some((q) => trai(p, q).length)) ? "trái với tin khác trong nhóm" : null;
      if (vi) { giu++; ly[vi] = (ly[vi] ?? 0) + 1; } else { lap.push([...[x.id, y.id].sort(), b]); cha.set(goc(x.nhom), goc(y.nhom)); }
    }
    const soLap = dong.size - new Set([...dong.keys()].map(goc)).size, rep = [...dong.values()].map((g) => g[0]);
    console.log(`  ${ten}: ${man.length} tin trên màn, ${dong.size} dòng, ${soLap} dòng lặp có bằng chứng; ${gn.length} nhóm theo bằng chứng ${JSON.stringify(loai)}`);
    console.log(`    giữ hai dòng dù có bằng chứng: ${giu} cặp ${JSON.stringify(ly)} (trần ${Math.floor((man.length * TRAN_CAP[kind]) / 100)}); còn nhìn giống hệt: ${rep.length - new Set(rep.map((t) => (t.nguoi == null ? t.id : t.hien))).size} dòng`);
    if (soLap) loi.push(`${soLap} dòng lặp ${ten}: ${lap.slice(0, 5).map((x) => x.join(" ")).join("; ")}`);
    if (giu * 100 > man.length * TRAN_CAP[kind]) loi.push(`${giu} cặp ${ten} giữ hai dòng, quá ${TRAN_CAP[kind]}% số tin`);
    if (kind === "rent_lt" && !Object.keys(loai).some((k) => k.includes("ảnh"))) loi.push(`không nhóm ${ten} nào nhờ ảnh`);
  }
  if (process.argv[2] === "--ghi-luot") {
    const tin = nhom.flatMap((g) => g.map((t) => [t.nhom, t.id])), luot = { dau: dauTap(tin), luat: dauLuat(), nhom: nhom.length, tin: tin.length, db }, so = soLuot(luot, JSON.parse(readFileSync(TEP_E3, "utf8")));
    mkdirSync(path.dirname(TEP_LUOT), { recursive: true });
    writeFileSync(TEP_LUOT, `${JSON.stringify(luot)}\n`);
    console.log(`  dấu tập nhóm ${luot.dau}, dấu luật ${luot.luat}, dấu bản DB ${db}: ${so.noi}`);
    loi.push(...so.loi);
  }
  for (const x of loi.slice(0, 8)) console.log(`ĐỎ: ${x}`);
  process.exit(loi.length ? 1 : 0);
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
