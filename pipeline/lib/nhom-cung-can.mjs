// nhom-cung-can.mjs — GT19 gia-tot-khong-lap-can: nhận ra nhiều tin bán S03 đang rao cùng một căn (hàm thuần, không DB, không model — luật 7).
// Thiết kế: docs/superpowers/specs/2026-12-26-gia-tot-khong-lap-can-design.md §2 · ngưỡng Mạnh duyệt ở Cổng Phạm vi 27/12.
// Đây KHÔNG phải «Gắn căn» (CONTEXT.md): nhóm chỉ để màn Căn giá tốt hiện một dòng, không nối nhà, không nâng bậc dữ liệu.
//
// Hai tin là cùng căn khi hợp nhau (cùng chỗ, loại nhà, phòng ngủ, giá, diện tích; không trái dấu loại nào) và có một dấu nhận.
// Thiếu trường ở một bên không phải là trái nhau. Tin chỉ vào nhóm khi hợp với MỌI tin đang ở trong nhóm, nên không bắc cầu.
import { doGiong } from "./gom-tin-hai-tang.mjs";
import { lopMa, MA_DAY_DU } from "./gom-tin-ma.mjs";

/** Giá và diện tích: lệch tối đa so với số lớn hơn. Chữ: độ giống 3-gram từ tối thiểu. */
export const NGUONG = Object.freeze({ gia: 0.05, dienTich: 0.03, chu: 0.8 });
/** Số bản chữ mỗi tin đem so (bài cũ nhất trước): tin đăng lại nhiều lần có nhiều bản gần như nhau. */
const SO_BAN_CHU = 4;

/**
 * @typedef {object} TinGom
 * @property {string} offerId @property {string|null} duAn @property {string|null} phuong @property {string|null} loaiNha
 * @property {number|null} pn @property {number|null} gia @property {number|null} m2
 * @property {Set<string>} maCan @property {Set<string>} maHang @property {string|null} toa @property {string|null} truc
 * @property {Set<number>} tang @property {Set<string>} phanKhu @property {Set<string>} huong
 * @property {string[]} chu chữ các bài đã qua normText, bài cũ nhất trước
 */

// ---- Mã hàng: một chữ cái và 5–6 chữ số mà sàn môi giới gắn vào bài; người chép bài giữ nguyên ----
const MA_HANG = /(?<![\p{L}\p{N}.\-])([A-Z])(\d{5,6})(?![\p{L}\p{N}]|[.,\-]\d)/gu;
const THANG_NAM = /^T(0?[1-9]|1[0-2])20\d{2}$/; // T122026, T62027

/** «S90812» trong bài có nhắc toà «S9» là toà + tầng + số căn viết liền, không phải mã hàng. */
function laMaCanVietLien(ma, chuHoa) {
  const toa = ma.slice(0, -4), tang = Number(ma.slice(-4, -2));
  return tang >= 1 && tang <= 60 && new RegExp(`(?<![\\p{L}\\p{N}])${toa}(?![\\p{L}\\p{N}])`, "u").test(chuHoa);
}

/** Mã hàng trong một bài, viết hoa, không trùng, sắp xếp. @param {string} chu chữ đã qua gatSo (gạt URL, SĐT) @returns {string[]} */
export function maHang(chu) {
  const s = String(chu ?? "").normalize("NFKC").toUpperCase();
  const ra = new Set();
  for (const m of s.matchAll(MA_HANG)) {
    const ma = m[1] + m[2];
    if (THANG_NAM.test(ma)) continue;
    if (laMaCanVietLien(ma, s)) continue;
    ra.add(ma);
  }
  return [...ra].sort();
}

const HUONG = [[/\bdong\s*nam\b|\bdn\b/, "DN"], [/\bdong\s*bac\b|\bdb\b/, "DB"], [/\btay\s*nam\b|\btn\b/, "TN"], [/\btay\s*bac\b|\btb\b/, "TB"]];

/** Hướng ghi sau «hướng», «ban công», «bc» (bốn hướng chéo — nhà chung cư gần như chỉ rao bốn hướng này). @returns {string[]} */
export function huongTrongChu(chu) {
  const s = String(chu ?? "").normalize("NFKC").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
  const ra = new Set();
  for (const m of s.matchAll(/(?:huong|ban cong|bc)\s*:?\s*([a-z \-/|:]{2,24})/g)) for (const [re, k] of HUONG) if (re.test(m[1])) ra.add(k);
  return [...ra].sort();
}

// ---- So hai tin ----
const chung = (a, b) => [...a].some((x) => b.has(x));
const roi = (a, b) => a.size > 0 && b.size > 0 && !chung(a, b);
const khac = (a, b) => a != null && b != null && a !== b;
/** «S9» và «S9.0812» không trái nhau: mã này là phần đầu của mã kia. */
const noiTiep = (ngan, dai) => dai.startsWith(ngan) && /^[.\-X]/.test(dai.slice(ngan.length));
const roiMa = (a, b) => a.size > 0 && b.size > 0 && ![...a].some((x) => [...b].some((y) => x === y || noiTiep(x, y) || noiTiep(y, x)));
/** Thiếu số ở một bên thì không so được, coi là lệch. Phần cộng rất nhỏ chặn sai số dấu phẩy động ở đúng biên. */
const lech = (a, b, p) => a == null || b == null || Math.abs(a - b) > p * Math.max(Math.abs(a), Math.abs(b)) * (1 + 1e-12);

const DAU_LOAI = [
  ["ma-can", (a, b) => roiMa(a.maCan, b.maCan)],
  ["toa", (a, b) => khac(a.toa, b.toa)],
  ["truc", (a, b) => khac(a.truc, b.truc)],
  ["tang", (a, b) => roi(a.tang, b.tang)],
  ["phan-khu", (a, b) => roi(a.phanKhu, b.phanKhu)],
  ["huong", (a, b) => roi(a.huong, b.huong)],
  ["ma-hang", (a, b) => roi(a.maHang, b.maHang)],
];

/** Tên các dấu loại mà hai tin trái nhau. @param {TinGom} a @param {TinGom} b @returns {string[]} */
export const traiNhau = (a, b) => DAU_LOAI.filter(([, f]) => f(a, b)).map(([ten]) => ten);

/** Chỗ và loại nhà: so bằng tuyệt đối nên chia tin thành các ngăn rời nhau. Không rõ cả dự án lẫn phường thì không vào ngăn nào. */
const ngan = (t) => (t.duAn != null ? JSON.stringify(["da", t.duAn, t.loaiNha]) : t.phuong != null ? JSON.stringify(["p", t.phuong, t.loaiNha]) : null);

/** Hợp nhau: không có gì cản hai tin là một căn. */
function hopNhau(a, b) {
  return ngan(a) !== null && ngan(a) === ngan(b) && !khac(a.pn, b.pn) && !lech(a.gia, b.gia, NGUONG.gia) && !lech(a.m2, b.m2, NGUONG.dienTich)
    && traiNhau(a, b).length === 0;
}
const chungMaCan = (a, b) => [...a.maCan].some((m) => b.maCan.has(m) && MA_DAY_DU.has(lopMa(m)));
function giongChu(a, b) {
  let max = 0;
  for (const x of a.chu.slice(0, SO_BAN_CHU)) for (const y of b.chu.slice(0, SO_BAN_CHU)) max = Math.max(max, doGiong(x, y));
  return max;
}

/** Dấu nhận hai tin là cùng căn, hoặc null. @param {TinGom} a @param {TinGom} b @returns {"ma-can"|"ma-hang"|"chu"|null} */
export function cungCan(a, b) {
  if (!hopNhau(a, b)) return null;
  if (chungMaCan(a, b)) return "ma-can";
  if (chung(a.maHang, b.maHang)) return "ma-hang";
  if (giongChu(a, b) >= NGUONG.chu) return "chu";
  return null;
}

/**
 * Gom tin cùng căn. Cặp mạnh xét trước (chung mã, rồi chữ giống giảm dần, rồi mã tin); kết quả không phụ thuộc thứ tự đưa vào.
 * @param {TinGom[]} tin
 * @returns {Map<string, string>} mã tin → mã nhóm (mã tin nhỏ nhất của nhóm); tin đứng một mình không có mặt
 */
export function gomCungCan(tin) {
  const ds = [...tin].sort((a, b) => (a.offerId < b.offerId ? -1 : a.offerId > b.offerId ? 1 : 0));
  const theoNgan = new Map();
  ds.forEach((t, i) => { const k = ngan(t); if (k !== null) theoNgan.set(k, [...(theoNgan.get(k) ?? []), i]); });
  const cap = [];
  for (const ix of theoNgan.values()) {
    for (let p = 0; p < ix.length; p++) for (let q = p + 1; q < ix.length; q++) {
      const dau = cungCan(ds[ix[p]], ds[ix[q]]);
      if (dau) cap.push({ i: ix[p], j: ix[q], ma: dau !== "chu", giong: giongChu(ds[ix[p]], ds[ix[q]]) });
    }
  }
  cap.sort((x, y) => Number(y.ma) - Number(x.ma) || y.giong - x.giong || x.i - y.i || x.j - y.j);
  const nhomCua = ds.map((t) => [t]);
  for (const { i, j } of cap) {
    const A = nhomCua[i], B = nhomCua[j];
    if (A === B) continue;
    if (!A.every((x) => B.every((y) => hopNhau(x, y)))) continue;
    A.push(...B);
    ds.forEach((_, k) => { if (nhomCua[k] === B) nhomCua[k] = A; });
  }
  const ra = new Map();
  ds.forEach((t, k) => {
    if (nhomCua[k].length > 1) ra.set(t.offerId, nhomCua[k].reduce((m, x) => (x.offerId < m ? x.offerId : m), t.offerId));
  });
  return ra;
}
