// khoang-gia-suy-ra-fixture.itest.mjs — fixture CG16 khoang-gia-m2-suy-ra (_acceptance/khoang-gia-m2-suy-ra): ma trận tin viết
// trước cho bước 425 và mẫu kiểm ngược. Dựng trên DB thử trắng của gia-tot-du-an-fixture.itest.mjs (dbCa). Số là số bịa, kỳ
// vọng tính tay trong chú thích — không gọi mã của hàng. Không tên nguồn thật.
import { A, M, duAn, tin } from "./gia-tot-du-an-fixture.itest.mjs";

export { M };

/**
 * @typedef {{ coDong: boolean, low?: number, high?: number, datNguong?: boolean, nhan?: string | null, lyDo?: string | null,
 *   duoi?: number | null, canXacMinh?: boolean, nhom?: { n: number | null, trungVi: number | null, p20: number | null } }} KyVong
 */

// Dải m² dùng chung cho nhóm 2PN của D1, D2: p10 = 50 (vị trí 0,9 giữa hai số 50), p90 = 80 (vị trí 8,1 giữa hai số 80).
const M2_10 = [50, 50, 55, 60, 65, 70, 72, 75, 80, 80];
// Nhóm D1 × 2PN: p20 = 42 + 0,8 × 2 = 43,6 tr/m²; trung vị = (48 + 50) / 2 = 49 tr/m².
const PERM2_D1 = [40, 42, 44, 46, 48, 50, 52, 54, 56, 58].map((x) => x * M);
// Nhóm D2 × 2PN: p20 = 48 + 0,8 × 1 = 48,8 tr/m²; trung vị = 50 tr/m² — chặt để ngưỡng 5% là điều kiện quyết.
const PERM2_D2 = [45, 48, 49, 49.5, 50, 50, 50.5, 51, 52, 55].map((x) => x * M);
const NHOM_D1 = { n: 10, trungVi: 49 * M, p20: 43.6 * M };
const NHOM_D2 = { n: 10, trungVi: 50 * M, p20: 48.8 * M };
const KHONG_NHOM = { n: null, trungVi: null, p20: null };

/**
 * Ma trận AC-1 (E1). Trả `{ kyVong: Map<mã tin, KyVong>, duAn: {d1, d2, d3}, mauNhan: string[] }`.
 * Gồm cả mẫu kiểm ngược đủ 30 gắn / 30 đúng (D9) để công tắc bật.
 */
export async function dungFixtureCg16(c) {
  const d1 = await duAn(c, { ten: "Khu thử CG16 Một" });
  const d2 = await duAn(c, { ten: "Khu thử CG16 Hai" });
  const d3 = await duAn(c, { ten: "Khu thử CG16 Ba" });
  /** @type {Map<string, KyVong>} */
  const kv = new Map();

  // Nhóm m² thật (tin có m² không bao giờ có dòng).
  for (const [i, v] of PERM2_D1.entries()) await tin(c, { id: `g1-${i}`, duAn: d1, m2: M2_10[i], pn: 2, perm2: v });
  for (const [i, v] of PERM2_D2.entries()) await tin(c, { id: `g2-${i}`, duAn: d2, m2: M2_10[i], pn: 2, perm2: v });
  for (let i = 0; i < 10; i++) kv.set(`g1-${i}`, { coDong: false });
  // D3: 21 tin 2PN (m² 60) + 9 tin 3PN (m² 100) có m² thật → nhóm cả dự án 30, nhóm 3PN 9 (lùi dall ở 422);
  // thêm 3 tin thuê 3PN m² 100 để dải D3 × 3PN đủ 12 mẫu (p10 = p90 = 100).
  for (let i = 0; i < 21; i++) await tin(c, { id: `g3-2pn-${i}`, duAn: d3, m2: 60, pn: 2, perm2: (40 + i) * M });
  for (let i = 0; i < 9; i++) await tin(c, { id: `g3-3pn-${i}`, duAn: d3, m2: 100, pn: 3, perm2: (40 + 2 * i) * M });
  for (let i = 0; i < 3; i++) await tin(c, { id: `g3-thue-${i}`, duAn: d3, kind: "rent_lt", m2: 100, pn: 3, perm2: 200_000 });

  // 1. đầu đắt đúng bằng p20: 2,18 tỷ ÷ 50 = 43,6 tr/m²; ÷ 80 = 27,25 tr/m²; dưới trung vị (1 − 43,6/49) = 11,0% → nhãn.
  await tin(c, { id: "k-p20", duAn: d1, pn: 2, gia: 2_180_000_000 });
  kv.set("k-p20", { coDong: true, low: 27_250_000, high: 43_600_000, datNguong: true, nhan: "gia-tot-suy-ra", lyDo: null,
    duoi: 11, canXacMinh: false, nhom: NHOM_D1 });
  // 2. đầu đắt p20 + 1 đồng: 2.180.000.050 ÷ 50 = 43.600.001 > p20 → khoang-chua-dat.
  await tin(c, { id: "k-p20-1", duAn: d1, pn: 2, gia: 2_180_000_050 });
  kv.set("k-p20-1", { coDong: true, low: 27_250_000.625, high: 43_600_001, datNguong: false, nhan: null, lyDo: "khoang-chua-dat",
    duoi: 11, canXacMinh: false, nhom: NHOM_D1 });
  // 3. dưới trung vị đúng 5,0%: 2,375 tỷ ÷ 50 = 47,5 tr/m² ≤ p20 48,8; (1 − 47,5/50) = 5,0% → nhãn.
  await tin(c, { id: "k-5", duAn: d2, pn: 2, gia: 2_375_000_000 });
  kv.set("k-5", { coDong: true, low: 29_687_500, high: 47_500_000, datNguong: true, nhan: "gia-tot-suy-ra", lyDo: null,
    duoi: 5, canXacMinh: false, nhom: NHOM_D2 });
  // 4. 4,9%: 2,3775 tỷ ÷ 50 = 47,55 tr/m² ≤ p20 nhưng (1 − 47,55/50) = 4,9% → khoang-chua-dat.
  await tin(c, { id: "k-49", duAn: d2, pn: 2, gia: 2_377_500_000 });
  kv.set("k-49", { coDong: true, low: 29_718_750, high: 47_550_000, datNguong: false, nhan: null, lyDo: "khoang-chua-dat",
    duoi: 4.9, canXacMinh: false, nhom: NHOM_D2 });
  // 5. nhóm × PN 9 căn trong dự án có nhóm cả dự án 30 căn: có dải (p10 = p90 = 100) nhưng không nhãn, không lùi.
  await tin(c, { id: "k-9can", duAn: d3, pn: 3, gia: 3_000_000_000 });
  kv.set("k-9can", { coDong: true, low: 30_000_000, high: 30_000_000, datNguong: false, nhan: null, lyDo: "nhom-pn-duoi-10",
    duoi: null, canXacMinh: false, nhom: KHONG_NHOM });
  // 6. đầu rẻ 4,9 tr/m²: 392 tr ÷ 80 = 4,9 tr/m²; đầu đắt 7,84 tr/m² đạt p20 và 84,0% → ngoai-khoang (vẫn cần xác minh > 35%).
  await tin(c, { id: "k-re49", duAn: d1, pn: 2, gia: 392_000_000 });
  kv.set("k-re49", { coDong: true, low: 4_900_000, high: 7_840_000, datNguong: false, nhan: null, lyDo: "ngoai-khoang",
    duoi: 84, canXacMinh: true, nhom: NHOM_D1 });
  // 7. đầu đắt 501 tr/m²: 25,05 tỷ ÷ 50 = 501 tr/m² → ngoai-khoang.
  await tin(c, { id: "k-dat501", duAn: d1, pn: 2, gia: 25_050_000_000 });
  kv.set("k-dat501", { coDong: true, low: 313_125_000, high: 501_000_000, datNguong: false, nhan: null, lyDo: "ngoai-khoang",
    duoi: -922.4, canXacMinh: false, nhom: NHOM_D1 });
  // 8. thuê thiếu m² có dải: 15 tr/tháng ÷ 80 = 187.500, ÷ 50 = 300.000 đ/m² — có dòng, không nhãn, không nhóm so.
  await tin(c, { id: "k-thue", duAn: d1, kind: "rent_lt", pn: 2, gia: 15_000_000 });
  kv.set("k-thue", { coDong: true, low: 187_500, high: 300_000, datNguong: false, nhan: null, lyDo: null, duoi: null,
    canXacMinh: false, nhom: KHONG_NHOM });
  // 9–17: không có dòng.
  await tin(c, { id: "k-nhapho", duAn: d1, loai: "house", pn: 2, gia: 2_180_000_000 });
  await tin(c, { id: "k-xungdot", duAn: [d1, d2], pn: 2, gia: 2_180_000_000 });
  await tin(c, { id: "k-thieupn", duAn: d1, gia: 2_180_000_000 });
  // m² thật mà thiếu giá/m² (422 ghi thieu-gia): 400 m² ngoài khoảng dải 15–300 nên không đổi dải D1.
  await tin(c, { id: "k-m2-that", duAn: d1, pn: 2, m2: 400, gia: 2_180_000_000 });
  await tin(c, { id: "k-phily", duAn: d1, pn: 11, gia: 2_180_000_000 });
  await tin(c, { id: "k-khongdai", duAn: d1, pn: 1, gia: 2_180_000_000 });
  await tin(c, { id: "k-thieuphuong", duAn: d1, pn: 2, phuong: null, gia: 2_180_000_000 });
  await tin(c, { id: "k-chuaroloai", duAn: d1, loai: null, pn: 2, gia: 2_180_000_000 });
  for (const id of ["k-nhapho", "k-xungdot", "k-thieupn", "k-m2-that", "k-phily", "k-khongdai", "k-thieuphuong", "k-chuaroloai"]) {
    kv.set(id, { coDong: false });
  }

  // Mẫu kiểm ngược đủ 30 gắn / 30 đúng để công tắc bật (nhóm m² thật của AC-1 chỉ thêm tin đúng: m² ≥ p10).
  await mauKiemNguoc(c, { gan: 30, dung: 30, ma: "kn" });
  return { kyVong: kv, duAn: { d1, d2, d3 }, mauNhan: ["k-p20", "k-5"] };
}

/**
 * Mẫu kiểm ngược viết tay: một dự án, nhóm 1PN tin bán S03 có m² thật (1PN để tin 30 m² không phạm «phòng quá nhỏ» ON11). `dung` tin 40 tr/m² × 60 m² (gắn và mang gia-tot thật),
 * `gan − dung` tin 60 tr/m² × 30 m² (đầu đắt 1,8 tỷ ÷ 60 = 30 tr/m² ≤ p20 → gắn, nhưng giá/m² thật bằng trung vị → không đúng),
 * thêm tin đệm 60 tr/m² × 60 m² cho đủ N = 2·dung + 2 (p20 = 40, trung vị = 60). Tin thuê 60 m² đệm dải khi tin 30 m² nhiều,
 * giữ p10 = 60. Trả id dự án.
 */
export async function mauKiemNguoc(c, { gan, dung, ma = "kn" }) {
  if (dung < 2 || gan < dung) throw new Error(`mauKiemNguoc: cần dung ≥ 2 và gan ≥ dung (${gan}/${dung})`);
  const d = await duAn(c, { ten: `Khu kiểm ngược ${ma}` });
  const sai = gan - dung;
  const n = Math.max(2 * dung + 2, dung + sai);
  const dem = n - dung - sai;
  for (let i = 0; i < dung; i++) await tin(c, { id: `${ma}-d-${i}`, duAn: d, m2: 60, pn: 1, perm2: 40 * M });
  for (let i = 0; i < sai; i++) await tin(c, { id: `${ma}-s-${i}`, duAn: d, m2: 30, pn: 1, perm2: 60 * M });
  for (let i = 0; i < dem; i++) await tin(c, { id: `${ma}-f-${i}`, duAn: d, m2: 60, pn: 1, perm2: 60 * M });
  const thieuDem = Math.max(0, 10 * sai + 1 - n);
  for (let i = 0; i < thieuDem; i++) await tin(c, { id: `${ma}-t-${i}`, duAn: d, kind: "rent_lt", m2: 60, pn: 1, perm2: 200_000 });
  return d;
}

/** Tin bán thiếu m² đạt ngưỡng trong dự án của mẫu kiểm ngược (đầu đắt 2,1 tỷ ÷ 60 = 35 tr/m² ≤ 40, dưới trung vị 41,7%). */
export async function tinSuyRaTrongMau(c, d, id) {
  await tin(c, { id, duAn: d, pn: 1, gia: 2_100_000_000 });
}

const gan = (a, b) => a != null && b != null && Math.abs(Number(a) - b) <= 0.01 + 1e-9 * Math.abs(b);
const soHayNull = (x) => (x == null ? null : Number(x));

/**
 * So bảng offer_inferred_price_range với ma trận viết tay; trả mảng lỗi, mỗi lỗi nêu mã tin lệch và giá trị mong đợi.
 * @param {import("pg").Client} c @param {Map<string, KyVong>} kyVong
 */
export async function soMaTran(c, kyVong) {
  const dong = Object.fromEntries((await c.query(`SELECT * FROM offer_inferred_price_range`)).rows.map((r) => [r.offer_id, r]));
  const loi = [];
  for (const [id, k] of kyVong) {
    const r = dong[id];
    if (!k.coDong) { if (r) loi.push(`${id}: có dòng (nhan=${r.nhan}, ly_do=${r.ly_do}) ≠ mong đợi không dòng`); continue; }
    if (!r) { loi.push(`${id}: không có dòng ≠ mong đợi có dòng (high ${k.high})`); continue; }
    if (!gan(r.price_perm2_low, k.low)) loi.push(`${id}: price_perm2_low=${r.price_perm2_low} ≠ mong đợi ${k.low}`);
    if (!gan(r.price_perm2_high, k.high)) loi.push(`${id}: price_perm2_high=${r.price_perm2_high} ≠ mong đợi ${k.high}`);
    if (r.dat_nguong !== k.datNguong) loi.push(`${id}: dat_nguong=${r.dat_nguong} ≠ mong đợi ${k.datNguong}`);
    if ((r.nhan ?? null) !== k.nhan) loi.push(`${id}: nhan=${r.nhan} ≠ mong đợi ${k.nhan}`);
    if ((r.ly_do ?? null) !== k.lyDo) loi.push(`${id}: ly_do=${r.ly_do} ≠ mong đợi ${k.lyDo}`);
    if (k.duoi !== undefined && (k.duoi === null ? r.duoi_trung_vi_pct !== null : !gan(r.duoi_trung_vi_pct, k.duoi))) {
      loi.push(`${id}: duoi_trung_vi_pct=${r.duoi_trung_vi_pct} ≠ mong đợi ${k.duoi}`);
    }
    if (k.canXacMinh !== undefined && r.can_xac_minh !== k.canXacMinh) loi.push(`${id}: can_xac_minh=${r.can_xac_minh} ≠ mong đợi ${k.canXacMinh}`);
    if (k.nhom) {
      for (const [cot, gt] of [["n", k.nhom.n], ["trung_vi", k.nhom.trungVi], ["p20", k.nhom.p20]]) {
        const v = soHayNull(r[cot]);
        if (gt === null ? v !== null : !gan(v, gt)) loi.push(`${id}: ${cot}=${r[cot]} ≠ mong đợi ${gt}`);
      }
    }
  }
  const thua = Object.keys(dong).filter((id) => !kyVong.has(id) && !/^kn/.test(id));
  if (thua.length) loi.push(`dòng ngoài ma trận: ${thua.slice(0, 5).join(", ")}${thua.length > 5 ? "…" : ""} (${thua.length})`);
  return loi;
}

export { A };
