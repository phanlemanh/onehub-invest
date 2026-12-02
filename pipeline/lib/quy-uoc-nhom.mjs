// quy-uoc-nhom.mjs — hồ sơ _acceptance/quy-uoc-nhom-do-theo-nhom (GCQ1): quy ước viết của nhóm S03 theo thẻ địa chỉ.
// Thiết kế: design.md §3 D2–D6, D10, D11 · Kế hoạch: docs/superpowers/plans/2026-12-01-quy-uoc-nhom-do-theo-nhom.md Task 2.
//
// Phần THUẦN, không đọc DB: khuôn + kiểm một mục, nội dung chuẩn + băm, hàm áp `apQuyUoc`, ba lớp bài `lopBai`, luật ngưỡng
// `xetNguong`. Khoá nhóm không bao giờ vào đây: mọi mục khoá theo `card_code` (TN-xxx) của thẻ địa chỉ.
import { createHash } from "node:crypto";

import { FLOOR_BAND } from "./vocab.generated.mjs";

/** Ngưỡng bật (Hỏi-2, chốt 01/12): cận dưới Wilson 95% trên bài quy ước đổi ≥ 0,80; không cỡ mẫu riêng. Hằng DUY NHẤT. */
export const NGUONG_QUY_UOC = Object.freeze({ canDuoi: 0.8, z: 1.96 });

/** Ba trường có trạng thái riêng (khớp CHECK của migration 152). */
export const TRUONG = Object.freeze(["building", "price", "floor"]);

/** Lý do của một giá trị sau khi áp. */
export const LY_DO = Object.freeze({
  biDanh: "bi-danh", chuanHoa: "chuan-hoa", soTron: "so-tron", cheTang: "che-tang", ngoaiLe: "ngoai-le",
  chuBaiThang: "chu-bai-thang", boDoc: "bo-doc",
});

/** Ba lớp bài theo một trường (design §3 D5). */
export const LOP = Object.freeze({ neu: "chu-neu", rieng: "chu-rieng", im: "chu-im" });

/** Đơn vị số trơn và dải che tầng (khuôn D2). */
export const DON_VI_SO_TRON = Object.freeze({ ty: 1e9, trieu: 1e6 });
export const DAI_TANG = Object.freeze({ thap: FLOOR_BAND.lower, trung: FLOOR_BAND.middle, cao: FLOOR_BAND.upper });

/** Khoảng hợp lý của số trơn theo đơn vị — ngoài khoảng thì không phải giá (năm, diện tích, số tầng). */
const KHOANG_SO_TRON = Object.freeze({ ty: [0.3, 100], trieu: [1, 500] });

const KHOA_MUC = Object.freeze(["card_code", "bi_danh_toa", "gia", "che_tang", "ngoai_le"]);
const KHOA_CON = Object.freeze({
  bi_danh_toa: ["viet", "toa"], gia: ["ban_so_tron", "thue_so_tron"], che_tang: ["viet", "dai"], ngoai_le: ["mau", "ly_do"],
});
/** Khoá đỉnh của tệp quy ước: `quy_uoc` bắt buộc, `nhap: true` là dấu tệp do lệnh nháp dựng. */
export const KHOA_TEP = Object.freeze(["quy_uoc", "nhap"]);

/** Chữ so khớp toà: NFC, gọn khoảng trắng, thường — cùng `chuanChu` của eval-classify và màn gắn nhãn. */
export const chuanChu = (s) => String(s).normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();

/** Bỏ dấu, thường, chỉ giữ chữ cái và chữ số — so «giá trị nhãn có trong chữ bài» và khớp mã toà sau chuẩn hoá. */
export const chuanSo = (s) => String(s ?? "").normalize("NFD").replace(/\p{M}/gu, "").replace(/[đĐ]/g, "d").toLowerCase()
  .replace(/[^a-z0-9]/g, "");

const thoat = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Bí danh khớp NGUYÊN CỤM: không dính chữ, số liền kề, cũng không là phần đầu/đuôi của mã dài hơn («S1» không khớp «S10.05»,
 *  không khớp «S1.05»). */
export const mauNguyenCum = (viet) =>
  new RegExp(`(?<![\\p{L}\\p{N}]|\\p{N}[.\\-_])${thoat(String(viet).normalize("NFC").trim())}(?![\\p{L}\\p{N}]|[.\\-_]\\p{N})`, "iu");

/** Biên dịch mẫu ngoại lệ (cờ i, u); lỗi → null. */
export function bienDichMau(mau) {
  if (typeof mau !== "string" || mau.trim() === "") return null;
  try {
    return new RegExp(mau, "iu");
  } catch {
    return null;
  }
}

const laObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

/**
 * Kiểm một mục. Lỗi gọi tên ô `<card_code>.<khoá>` — không bao giờ mang khoá nhóm.
 * @param {object} muc
 * @param {{ theDaDuyet: Map<string, { duAn: string[] }>, toaCuaDuAn: Map<string, Set<string>> }} ctx
 *   `toaCuaDuAn`: id nút dự án (chuỗi) → tập mã toà danh bạ đã `chuanChu`.
 * @param {{ _dotBien?: "bo-kiem-toa-dich" }} [opts] chỉ cho ca đột biến của test
 * @returns {string[]}
 */
export function kiemMuc(muc, ctx, { _dotBien } = {}) {
  if (!laObj(muc)) return ["?.muc: mục không phải object"];
  const cc = typeof muc.card_code === "string" && muc.card_code ? muc.card_code : "?";
  const loi = [];
  const o = (khoa, thongDiep) => loi.push(`${cc}.${khoa}: ${thongDiep}`);
  for (const k of Object.keys(muc)) if (!KHOA_MUC.includes(k)) o(k, "khoá ngoài khuôn");
  if (cc === "?") o("card_code", "thiếu mã thẻ");
  const the = ctx.theDaDuyet.get(cc);
  if (cc !== "?" && !the) o("card_code", "không có thẻ địa chỉ đã duyệt");

  const mang = (k) => {
    if (muc[k] === undefined) return [];
    if (!Array.isArray(muc[k])) { o(k, "phải là mảng"); return []; }
    return muc[k].map((x, i) => {
      if (!laObj(x)) { o(`${k}[${i}]`, "phần tử không phải object"); return null; }
      for (const kk of Object.keys(x)) if (!KHOA_CON[k].includes(kk)) o(`${k}[${i}].${kk}`, "khoá ngoài khuôn");
      return x;
    });
  };

  const biDanh = mang("bi_danh_toa");
  if (the && the.duAn.length === 0 && biDanh.length) o("bi_danh_toa", "thẻ 0 dự án không nhận bí danh toà");
  else if (the) {
    const toaThe = new Set(the.duAn.flatMap((d) => [...(ctx.toaCuaDuAn.get(String(d)) ?? [])]));
    biDanh.forEach((x, i) => {
      if (!x) return;
      if (typeof x.viet !== "string" || !x.viet.trim()) o(`bi_danh_toa[${i}].viet`, "thiếu chữ viết");
      if (typeof x.toa !== "string" || !x.toa.trim()) o(`bi_danh_toa[${i}].toa`, "thiếu toà đích");
      else if (_dotBien !== "bo-kiem-toa-dich" && !toaThe.has(chuanChu(x.toa))) {
        o(`bi_danh_toa[${i}].toa`, "toà đích ngoài danh bạ dự án của thẻ");
      }
    });
  }

  if (muc.gia !== undefined) {
    if (!laObj(muc.gia)) o("gia", "phải là object");
    else {
      for (const kk of Object.keys(muc.gia)) if (!KHOA_CON.gia.includes(kk)) o(`gia.${kk}`, "khoá ngoài khuôn");
      for (const kk of KHOA_CON.gia) {
        const v = muc.gia[kk];
        if (v !== undefined && v !== null && !(v in DON_VI_SO_TRON)) o(`gia.${kk}`, "đơn vị lạ (chỉ ty, trieu, null)");
      }
    }
  }

  mang("che_tang").forEach((x, i) => {
    if (!x) return;
    if (typeof x.viet !== "string" || !x.viet.trim()) o(`che_tang[${i}].viet`, "thiếu chữ viết");
    if (!(x.dai in DAI_TANG)) o(`che_tang[${i}].dai`, "dải lạ (chỉ thap, trung, cao)");
  });

  mang("ngoai_le").forEach((x, i) => {
    if (!x) return;
    if (!bienDichMau(x.mau)) o(`ngoai_le[${i}].mau`, "mẫu không biên dịch được");
  });
  return loi;
}

/**
 * Kiểm cả tệp: khoá đỉnh, mảng `quy_uoc`, từng mục, và một thẻ khai hai lần.
 * @returns {string[]}
 */
export function kiemTep(tep, ctx, opts) {
  if (!laObj(tep)) return ["tep: không phải object JSON"];
  const loi = [];
  for (const k of Object.keys(tep)) if (!KHOA_TEP.includes(k)) loi.push(`tep.${k}: khoá ngoài khuôn`);
  if (!Array.isArray(tep.quy_uoc)) return [...loi, "tep.quy_uoc: thiếu mảng quy_uoc"];
  const daGap = new Set();
  for (const m of tep.quy_uoc) {
    loi.push(...kiemMuc(m, ctx, opts));
    const cc = laObj(m) ? m.card_code : null;
    if (typeof cc === "string") {
      if (daGap.has(cc)) loi.push(`${cc}.card_code: thẻ khai hai lần`);
      daGap.add(cc);
    }
  }
  return loi;
}

/** Giá trị chuẩn: khoá object xếp, phần tử mảng xếp theo chuỗi chuẩn của nó. */
function chuanHoa(x, { _dotBien } = {}) {
  if (Array.isArray(x)) {
    const ds = x.map((v) => chuanHoa(v, { _dotBien }));
    return ds.sort((a, b) => {
      const p = JSON.stringify(a), q = JSON.stringify(b);
      return p < q ? -1 : p > q ? 1 : 0;
    });
  }
  if (laObj(x)) {
    const k = Object.keys(x);
    if (_dotBien !== "khong-xep-khoa") k.sort();
    return Object.fromEntries(k.map((kk) => [kk, chuanHoa(x[kk], { _dotBien })]));
  }
  return x;
}

/** Nội dung chuẩn của một mục (khoá xếp, mảng xếp) dạng JSON. `_dotBien: "khong-xep-khoa"` chỉ cho ca đột biến. */
export const noiDungChuan = (muc, opts) => JSON.stringify(chuanHoa(muc, opts));
/** Băm sha256 hex của nội dung chuẩn — phiên bản đổi khi và chỉ khi băm đổi. */
export const bamMuc = (muc, opts) => createHash("sha256").update(noiDungChuan(muc, opts)).digest("hex");

// Số trơn: một con số đứng sau từ dẫn giá (giá, bán, thuê, chào) mà KHÔNG có đơn vị theo sau. Dấu phẩy thập phân đọc như dấu chấm.
const SO_TRON = /(?<![\p{L}])(?:giá|gía|gia|bán|ban|thuê|thue|chào|chao)(?:\s*(?:bán|thuê|chào))?\s*[:\-=]?\s*(\d{1,4}(?:[.,]\d{1,3})?)(?!\d|[.,]\d)(?!\s*(?:tỷ|tỉ|ty|tr|triệu|trieu|k(?![\p{L}])|nghìn|ngàn|ngan|đ|vnđ|vnd|usd|\$|m2|m²|m(?![\p{L}])|pn|%|\/|củ|tầng|lầu))/giu;

/** Các số trơn (số thực) trong chữ bài. */
export function soTronTrongChu(chu) {
  return [...String(chu ?? "").normalize("NFC").matchAll(SO_TRON)].map((m) => Number.parseFloat(m[1].replace(",", ".")));
}

/** Giá (đồng, chuỗi số nguyên) từ số trơn theo đơn vị; không có hay có hai giá trị khác nhau → null. */
export function giaSoTron(chu, donVi) {
  const [lo, hi] = KHOANG_SO_TRON[donVi];
  const ds = [...new Set(soTronTrongChu(chu).filter((x) => x >= lo && x <= hi))];
  return ds.length === 1 ? String(Math.round(ds[0] * DON_VI_SO_TRON[donVi])) : null;
}

const kq = (gia_tri, ly_do) => ({ gia_tri: gia_tri ?? null, ly_do });

/**
 * Áp quy ước của nhóm lên một bài. Chữ bài thắng (Hỏi-3): ở trường bộ đọc đã đọc ra, quy ước chỉ chuẩn hoá cách viết, không
 * đè giá trị. Bài khớp một mẫu ngoại lệ thì không áp gì.
 * @param {{ chu: string, kind?: "sale"|"rent_lt"|null }} bai
 * @param {{ building: string|null, price: string|null, floorBand: string|null, floor?: string|null }} boDoc giá trị bộ đọc
 *   (`CACH_DOC.parser` cho toà, giá; `docTang` cho dải tầng)
 * @param {object|null} qu một mục quy ước (khuôn D2) hoặc null
 * @param {{ _dotBien?: "bi-danh-de-chu-bai"|"bo-ngoai-le"|"don-vi-cho-gia-co-don-vi" }} [opts] chỉ cho ca đột biến của test
 * @returns {{ building: {gia_tri, ly_do}, price: {gia_tri, ly_do}, floorBand: {gia_tri, ly_do} }}
 */
export function apQuyUoc({ chu, kind = null }, boDoc, qu, { _dotBien } = {}) {
  const goc = {
    building: kq(boDoc.building, LY_DO.boDoc), price: kq(boDoc.price, LY_DO.boDoc), floorBand: kq(boDoc.floorBand, LY_DO.boDoc),
  };
  if (!qu) return goc;
  const text = String(chu ?? "").normalize("NFC");
  if (_dotBien !== "bo-ngoai-le" && (qu.ngoai_le ?? []).some((x) => bienDichMau(x.mau)?.test(text))) {
    return {
      building: kq(boDoc.building, LY_DO.ngoaiLe), price: kq(boDoc.price, LY_DO.ngoaiLe), floorBand: kq(boDoc.floorBand, LY_DO.ngoaiLe),
    };
  }
  const ra = { ...goc };

  // Toà.
  const biDanh = qu.bi_danh_toa ?? [];
  const khop = biDanh.filter((x) => mauNguyenCum(x.viet).test(text));
  const toaKhop = [...new Set(khop.map((x) => chuanChu(x.toa)))];
  if (boDoc.building != null) {
    const doc = chuanChu(boDoc.building);
    const cungToa = biDanh.find((x) => chuanChu(x.viet) === doc);
    if (_dotBien === "bi-danh-de-chu-bai" && toaKhop.length === 1) ra.building = kq(toaKhop[0], LY_DO.biDanh);
    else if (cungToa) {
      const dich = chuanChu(cungToa.toa);
      ra.building = kq(dich, dich === doc ? LY_DO.boDoc : LY_DO.chuanHoa);
    } else if (toaKhop.some((t) => t !== doc)) ra.building = kq(boDoc.building, LY_DO.chuBaiThang);
  } else if (toaKhop.length === 1) ra.building = kq(toaKhop[0], LY_DO.biDanh);

  // Giá: số trơn chỉ khi bộ đọc chưa đọc ra giá (giá có đơn vị giữ nguyên).
  const gia = qu.gia ?? {};
  const donVi = kind === "sale" ? gia.ban_so_tron
    : kind === "rent_lt" ? gia.thue_so_tron
      : (gia.ban_so_tron ? 1 : 0) + (gia.thue_so_tron ? 1 : 0) === 1 ? gia.ban_so_tron ?? gia.thue_so_tron : null;
  if (donVi && (boDoc.price == null || _dotBien === "don-vi-cho-gia-co-don-vi")) {
    const g = giaSoTron(text, donVi);
    if (g != null) ra.price = kq(g, LY_DO.soTron);
  }

  // Tầng: che tầng chỉ khi bộ đọc không có số tầng hay dải tầng. Kết quả là dải, không bao giờ là số tầng.
  if (boDoc.floorBand == null && boDoc.floor == null) {
    const dai = [...new Set((qu.che_tang ?? []).filter((x) => mauNguyenCum(x.viet).test(text)).map((x) => DAI_TANG[x.dai]))];
    if (dai.length === 1) ra.floorBand = kq(dai[0], LY_DO.cheTang);
  }
  return ra;
}

/**
 * Lớp của một bài theo một trường: chữ nêu (bộ đọc đọc ra) · chữ viết riêng (bộ đọc rỗng, giá trị nhãn có trong chữ bài sau
 * bỏ dấu, chỉ chữ cái và chữ số) · chữ im.
 */
export function lopBai(giaTriBoDoc, giaTriNhan, chu) {
  if (giaTriBoDoc != null) return LOP.neu;
  const n = chuanSo(giaTriNhan);
  return n && chuanSo(chu).includes(n) ? LOP.rieng : LOP.im;
}

/** Cận dưới Wilson với z của hằng ngưỡng; n = 0 → null. */
export function wilsonDuoi(dung, n, z = NGUONG_QUY_UOC.z) {
  if (n === 0) return null;
  const p = dung / n;
  const z2 = z * z;
  return (p + z2 / (2 * n) - z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
}

/** Số bài đúng thêm ít nhất để (dung + k)/(doi + k) qua ngưỡng. */
function soCanThem(dung, doi, nguong) {
  for (let k = 1; k <= 100000; k++) if (wilsonDuoi(dung + k, doi + k) >= nguong) return k;
  return null;
}

/**
 * Trạng thái một (nhóm × trường) sau khi đo.
 *   dat         — cận dưới ≥ ngưỡng VÀ 0 bài chữ nêu bộ đọc đúng mà quy ước làm sai;
 *   duoi_nguong — đã đủ bài mà chưa đạt (hoặc làm sai bài chữ nêu, lý do `lam-sai-chu-neu`);
 *   thieu_mau   — đúng hết cũng chưa qua ngưỡng; `thieu` = số bài đúng còn cần.
 * @param {{ doi: number, dung: number, lamSaiChuNeu: number }} p
 * @param {{ _dotBien?: "bo-rao-lam-sai"|"co-mau-30" }} [opts] chỉ cho ca đột biến của test
 * @returns {{ trang_thai: "dat"|"duoi_nguong"|"thieu_mau", can_duoi: number|null, thieu: number|null, ly_do: string|null }}
 */
export function xetNguong({ doi, dung, lamSaiChuNeu = 0 }, { _dotBien } = {}) {
  const nguong = NGUONG_QUY_UOC.canDuoi;
  const can_duoi = wilsonDuoi(dung, doi);
  if (doi === 0) return { trang_thai: "thieu_mau", can_duoi, thieu: soCanThem(0, 0, nguong), ly_do: "khong-bai-doi" };
  if (_dotBien === "co-mau-30" && doi < 30) return { trang_thai: "thieu_mau", can_duoi, thieu: 30 - doi, ly_do: "co-mau" };
  if (lamSaiChuNeu > 0 && _dotBien !== "bo-rao-lam-sai") {
    return { trang_thai: "duoi_nguong", can_duoi, thieu: null, ly_do: "lam-sai-chu-neu" };
  }
  if (can_duoi >= nguong) return { trang_thai: "dat", can_duoi, thieu: null, ly_do: null };
  if (wilsonDuoi(doi, doi) < nguong) {
    return { trang_thai: "thieu_mau", can_duoi, thieu: soCanThem(dung, doi, nguong), ly_do: "dung-het-chua-qua" };
  }
  return { trang_thai: "duoi_nguong", can_duoi, thieu: null, ly_do: "duoi-nguong" };
}

/** Chữ «cần thêm N bài đúng» cho trạng thái thieu_mau. */
export const chuThieu = (x) => (x.trang_thai === "thieu_mau" && x.thieu != null ? `cần thêm ${x.thieu} bài đúng` : "");
