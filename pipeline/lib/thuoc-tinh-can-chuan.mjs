// thuoc-tinh-can-chuan.mjs — DA77 chuan-hoa-thuoc-tinh-can: lõi thuần của quy ước thuộc tính căn cho bốn nguồn kho S16, S10, S08, S17.
// Quy ước đọc cho người: docs/architecture/quy-uoc-thuoc-tinh-can.md (bảng nghĩa cột ở đó khớp NGHIA_COT dưới đây, có probe so).
// Không DB, không I/O. S16 là gốc: nguồn khác chỉ được so với S16 và chỉ bù ô S16 trống ở nhóm so đã đạt ngưỡng.
import { ASSERTION_FIELD as F, DIRECTION_FACES as H, PROPERTY_TYPE as PT } from "./vocab.generated.mjs";

export const TRUONG = Object.freeze([F.living_area, F.building_area_total, F.lot_size_area, F.direction_faces, F.property_type, F.bedrooms, F.bathrooms]);
export const LA_DIEN_TICH = new Set([F.living_area, F.building_area_total, F.lot_size_area]);
/** Nguồn được bù, xếp theo thứ tự ưu tiên khi hai nguồn bằng tỉ lệ khớp (Cổng Phạm vi 22/12: bằng nhau thì S08). */
export const NGUON_BU = Object.freeze(["S08", "S10"]);
/** Ngưỡng Mạnh duyệt ở Cổng Phạm vi 22/12 (Hỏi-1). Diện tích lệch tới `lech` m² là khớp. */
export const NGUONG = Object.freeze({ ti_le: 0.9, mau: 30, lech: 0.5 });

/**
 * Cột nguồn mang nghĩa nào, theo nhà cao tầng hay thấp tầng. null = nguồn không cho trường đó ở loại nhà ấy.
 * S17 khai để quy ước đủ bốn nguồn; phần đọc và ghi S17 ở hàng DA78.
 */
export const NGHIA_COT = Object.freeze({
  S16: {
    living_area: { cao: "area_using", thap: "area_using" },
    building_area_total: { cao: "area_building", thap: null },
    lot_size_area: { cao: null, thap: "area_building" },
    direction_faces: { cao: "balcony_direction", thap: "direction" },
    property_type: { cao: "property_type", thap: "property_type" },
    bedrooms: { cao: "bedroom", thap: "bedroom" },
    bathrooms: { cao: "bathroom", thap: "bathroom" },
  },
  S10: {
    living_area: { cao: "lot_size_m2", thap: "building_area_m2" },
    building_area_total: { cao: "building_area_m2", thap: null },
    lot_size_area: { cao: null, thap: "lot_size_m2" },
    direction_faces: { cao: null, thap: "direction_faces_raw" },
    property_type: { cao: "property_sub_type_raw", thap: "property_sub_type_raw" },
    bedrooms: { cao: null, thap: null },
    bathrooms: { cao: null, thap: null },
  },
  S08: {
    living_area: { cao: "carpet_area", thap: "construction_area" },
    building_area_total: { cao: "built_up_area", thap: null },
    lot_size_area: { cao: null, thap: "land_area" },
    direction_faces: { cao: "base_direction_name", thap: "base_direction_name" },
    property_type: { cao: null, thap: null },
    bedrooms: { cao: "number_of_room", thap: "number_of_room" },
    bathrooms: { cao: "number_of_wc", thap: "number_of_wc" },
  },
  S17: {
    living_area: { cao: "thông thuỷ", thap: null },
    building_area_total: { cao: "tim tường", thap: null },
    lot_size_area: { cao: null, thap: null },
    direction_faces: { cao: "hướng (đảo 180°, nhãn inferred)", thap: null },
    property_type: { cao: null, thap: null },
    bedrooms: { cao: "phòng ngủ", thap: null },
    bathrooms: { cao: "WC", thap: null },
  },
});

/** Khoá so mã căn: bỏ dấu tiếng Việt, Đ → D, viết hoa, mỗi cụm ký tự ngoài chữ và số thành một gạch. Giữ VỊ TRÍ dấu phân cách. */
export const khoaMa = (ma) => String(ma ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "D").toUpperCase()
  .replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "");

const HUONG_TAT = Object.freeze({ "Đ": H.east, "T": H.west, "N": H.south, "B": H.north, "ĐB": H.northeast, "TB": H.northwest, "ĐN": H.southeast, "TN": H.southwest });
const HUONG_DU = Object.freeze({
  "ĐÔNG": H.east, "TÂY": H.west, "NAM": H.south, "BẮC": H.north,
  "ĐÔNG BẮC": H.northeast, "TÂY BẮC": H.northwest, "ĐÔNG NAM": H.southeast, "TÂY NAM": H.southwest,
});

/** Chữ hướng tiếng Việt (dạng tắt của S10, dạng đủ của S08) → { ma: mã sắp xếp, ly_do }. Có một phần lạ thì bỏ cả ô. */
export function chuanHuongViet(chu) {
  const s = String(chu ?? "").normalize("NFC").trim().toUpperCase().replace(/\s+/g, " ");
  if (s === "") return { ma: [], ly_do: "huong-trong" };
  const ma = new Set();
  for (const p of s.split(/\s*-\s*/)) {
    const m = HUONG_TAT[p] ?? HUONG_DU[p];
    if (!m) return { ma: [], ly_do: "huong-la" };
    ma.add(m);
  }
  return { ma: [...ma].sort(), ly_do: null };
}

/** Nhãn loại sản phẩm S10 → mã property_type. «Mới CĐT» chỉ cho biết là cao tầng. */
export const LOAI_S10 = Object.freeze({
  "Liền kề": PT.house, "Song Lập": PT.house, "Đơn Lập": PT.house, "Tứ Lập": PT.house, "Biệt thự": PT.house, "LK-Góc": PT.house, "LK-Xẻ Khe": PT.house,
  "Shophouse": PT.commercial, "TMDV": PT.commercial, "Mới CĐT": PT.apartment,
});
const nhanLoai = (v) => String(v ?? "").normalize("NFC").trim();

/** Cao (true), thấp (false) hay không rõ (null): S16 trước, rồi project_type của S08, rồi loại sản phẩm S10. */
export function quyetCaoThap({ s16 = null, s08 = null, s10 = null } = {}) {
  const a = String(s16 ?? "").trim().toUpperCase();
  if (a === "HIGH_RISE") return true;
  if (a === "LOW_RISE") return false;
  const b = String(s08 ?? "").trim().toLowerCase();
  if (b === "high_rise") return true;
  if (b === "low_rise") return false;
  const l = LOAI_S10[nhanLoai(s10)];
  return l ? l === PT.apartment : null;
}

const so = (v) => { const n = v === null || v === undefined || v === "" ? NaN : Number(v); return Number.isFinite(n) && n > 0 ? n : null; };
const COT_CHU = new Set(["direction_faces_raw", "base_direction_name", "property_sub_type_raw", "project_type"]);
const COT = Object.freeze({
  S10: ["lot_size_m2", "building_area_m2", "direction_faces_raw", "property_sub_type_raw"],
  S08: ["project_type", "land_area", "construction_area", "carpet_area", "built_up_area", "base_direction_name", "number_of_room", "number_of_wc"],
});
export const LECH = Symbol("mã trùng khác giá trị");

/** Các dòng cùng mã trong một nguồn → một dòng; cột có hai giá trị khác nhau thành LECH (chỉ mất cột đó). Số 0, âm, chữ trống là chưa có. */
export function gopMaTrung(nguon, rows) {
  const ra = {};
  for (const cot of COT[nguon]) {
    const v = new Set();
    for (const r of rows) {
      const x = COT_CHU.has(cot) ? nhanLoai(r[cot]) || null : so(r[cot]);
      if (x !== null) v.add(x);
    }
    ra[cot] = v.size === 0 ? null : v.size === 1 ? [...v][0] : LECH;
  }
  return ra;
}

/**
 * Một dòng đã gộp của S10 hay S08 → { gt: { trường: giá trị }, bo: [{ field, ly_do }] }. Giá trị: chuỗi, riêng hướng là mảng mã.
 * `nghia` chỉ để test tiêm luật sai.
 */
export function phatBieuNguon(nguon, g, cao, { nghia = NGHIA_COT } = {}) {
  const gt = {};
  const bo = [];
  if (cao === null) return { gt, bo: [{ field: null, ly_do: "khong-ro-cao-thap" }] };
  for (const field of TRUONG) {
    const cot = nghia[nguon][field][cao ? "cao" : "thap"];
    if (!cot) continue;
    const v = g[cot];
    if (v === LECH) { bo.push({ field, ly_do: "ma-trung-khac-gia-tri" }); continue; }
    if (field === F.direction_faces) {
      const h = chuanHuongViet(v);
      if (h.ma.length) gt[field] = h.ma; else bo.push({ field, ly_do: h.ly_do });
    } else if (field === F.property_type) {
      const l = LOAI_S10[v];
      if (!v) bo.push({ field, ly_do: "loai-trong" });
      else if (!l) bo.push({ field, ly_do: "loai-la" });
      else if ((l === PT.apartment && !cao) || (l === PT.house && cao)) bo.push({ field, ly_do: "loai-trai-cao-thap" });
      else gt[field] = l;
    } else if (v === null || v === undefined) bo.push({ field, ly_do: "trong" });
    else gt[field] = String(v);
  }
  return { gt, bo };
}

/** Hai giá trị của một trường có khớp không: diện tích lệch tới `lech` m² (tính theo phần nghìn m² để không sai số thực); còn lại trùng hẳn. */
export function khop(field, a, b, lech = NGUONG.lech) {
  if (LA_DIEN_TICH.has(field)) return Math.round(Math.abs(Number(a) - Number(b)) * 1000) <= Math.round(lech * 1000);
  return String(a) === String(b);
}

/** Phán một nhóm so theo số căn so được với S16. */
export const phanNhom = ({ n, k }, nguong = NGUONG) => (n < nguong.mau ? "thieu-mau" : k + 1e-9 >= nguong.ti_le * n ? "dat" : "duoi-nguong");

/** Chọn một giá trị cho một ô từ các nguồn ĐÃ đạt: [{ nguon, gt, n, k }] → phần tử thắng, hay null khi các nguồn lệch nhau. */
export function chonGiaTri(field, ds, nguong = NGUONG) {
  for (let i = 1; i < ds.length; i++) if (!khop(field, ds[0].gt, ds[i].gt, nguong.lech)) return null;
  return [...ds].sort((a, b) => b.k * a.n - a.k * b.n || NGUON_BU.indexOf(a.nguon) - NGUON_BU.indexOf(b.nguon))[0];
}

/** Mã S16 của MỘT dự án [{ ma, mo_ho }] → { theoKhoa: khoá → mã, trung: số mã bị bỏ vì trùng khoá, mo_ho: số mã mơ hồ toà }. */
export function gomKhoaS16(ds, { khoa = khoaMa } = {}) {
  const m = new Map();
  for (const x of ds) { const k = khoa(x.ma); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }
  const theoKhoa = new Map();
  let trung = 0;
  let moHo = 0;
  for (const [k, v] of m) {
    if (v.length > 1) trung += v.length;
    else if (v[0].mo_ho) moHo++;
    else theoKhoa.set(k, v[0].ma);
  }
  return { theoKhoa, trung, mo_ho: moHo };
}

/** Gom dòng của một nguồn trong một dự án theo khoá mã căn → Map khoá → dòng đã gộp. Dòng không mã bị bỏ. */
export function gomNguon(nguon, rows, cotMa, { khoa = khoaMa } = {}) {
  const m = new Map();
  for (const r of rows) {
    const k = khoa(r[cotMa]);
    if (!k) continue;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(r);
  }
  const ra = new Map();
  for (const [k, v] of m) ra.set(k, { ...gopMaTrung(nguon, v), luc: v.reduce((x, r) => (r.luc && (!x || r.luc > x) ? r.luc : x), null), snap: v[0].snap ?? null });
  return ra;
}

/**
 * Đối chiếu và tính ô bù của mọi dự án. Vào: [{ du_an, ma: [{ma, mo_ho}], s16: Map(mã → { cao, gt }), s10: rows, s08: rows,
 *   can: Map(mã → unit_key), da_co: (unit_key, field) → bool }].
 * Ra: { nhom: [{ nguon, du_an, cao, field, n, k, phan }], o: [{ du_an, ma, unit_key, field, phan, trung_hai_nguon, chon }], bo, du_an: [...] }.
 * Hai lượt: đo mọi nhóm so với S16 trước, rồi mới xét ô trống.
 */
export function doiChieu(vao, { nguong = NGUONG, khoa = khoaMa, nghia = NGHIA_COT } = {}) {
  const nhom = new Map();
  const bo = new Map();
  const duAn = [];
  const canXet = [];
  for (const d of vao) {
    const g = gomKhoaS16(d.ma, { khoa });
    const n10 = gomNguon("S10", d.s10, "unit_number", { khoa });
    const n08 = gomNguon("S08", d.s08, "product_code", { khoa });
    let coCan = 0;
    for (const [k, ma] of g.theoKhoa) {
      if (d.can.has(ma)) coCan++;
      const a = n10.get(k);
      const b = n08.get(k);
      if (!a && !b) continue;
      const s = d.s16.get(ma) ?? null;
      const chu = (v) => (v === LECH ? null : v);
      const cao = quyetCaoThap({ s16: s?.cao, s08: chu(b?.project_type), s10: chu(a?.property_sub_type_raw) });
      const ung = {};
      for (const [nguon, dong] of [["S10", a], ["S08", b]]) {
        if (!dong) continue;
        const p = phatBieuNguon(nguon, dong, cao, { nghia });
        for (const x of p.bo) { const kb = `${nguon}|${x.field ?? "-"}|${x.ly_do}`; bo.set(kb, (bo.get(kb) ?? 0) + 1); }
        ung[nguon] = { gt: p.gt, dong };
        for (const field of Object.keys(p.gt)) {
          const goc = s?.gt[field];
          if (goc === undefined) continue;
          const kn = `${nguon}|${d.du_an}|${cao}|${field}`;
          if (!nhom.has(kn)) nhom.set(kn, { nguon, du_an: d.du_an, cao, field, n: 0, k: 0 });
          const x = nhom.get(kn);
          x.n++;
          if (khop(field, p.gt[field], goc, nguong.lech)) x.k++;
        }
      }
      canXet.push({ d, ma, cao, s, ung });
    }
    duAn.push({ du_an: d.du_an, ma_s16: d.ma.length, trung_khoa: g.trung, mo_ho: g.mo_ho, co_can: coCan, chua_co_can: g.theoKhoa.size - coCan, s10: n10.size, s08: n08.size });
  }
  for (const x of nhom.values()) x.phan = phanNhom(x, nguong);

  const o = [];
  for (const { d, ma, cao, s, ung } of canXet) {
    const unit = d.can.get(ma) ?? null;
    for (const field of TRUONG) {
      if (s?.gt[field] !== undefined || (unit && d.da_co(unit, field))) continue;
      const ds = NGUON_BU.filter((n) => ung[n]?.gt[field] !== undefined).map((nguon) => {
        const x = nhom.get(`${nguon}|${d.du_an}|${cao}|${field}`) ?? { n: 0, k: 0, phan: "thieu-mau" };
        return { nguon, gt: ung[nguon].gt[field], n: x.n, k: x.k, phan: x.phan, dong: ung[nguon].dong, cot: nghia[nguon][field][cao ? "cao" : "thap"] };
      });
      if (!ds.length) continue;
      const dat = ds.filter((x) => x.phan === "dat");
      const chon = dat.length ? chonGiaTri(field, dat, nguong) : null;
      const phan = dat.length ? (chon ? "dat" : "hai-nguon-lech") : ds.some((x) => x.phan === "duoi-nguong") ? "duoi-nguong" : "thieu-mau";
      o.push({ du_an: d.du_an, ma, unit_key: unit, field, phan, chon,
        trung_hai_nguon: !dat.length && ds.length === 2 && khop(field, ds[0].gt, ds[1].gt, nguong.lech) });
    }
  }
  return { nhom: [...nhom.values()], o, bo: [...bo].map(([k, n]) => { const [nguon, field, ly_do] = k.split("|"); return { nguon, field, ly_do, n }; }), du_an: duAn };
}
