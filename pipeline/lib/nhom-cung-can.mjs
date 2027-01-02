// nhom-cung-can.mjs — GT19 gia-tot-khong-lap-can: nhận ra nhiều tin bán S03 đang rao cùng một căn (hàm thuần, không DB, không model — luật 7).
// Thiết kế: docs/superpowers/specs/2026-12-26-gia-tot-khong-lap-can-design.md §2 · ngưỡng Mạnh duyệt ở Cổng Phạm vi 27/12.
// Đây KHÔNG phải «Gắn căn» (CONTEXT.md): nhóm chỉ để màn Căn giá tốt hiện một dòng, không nối nhà, không nâng bậc dữ liệu.
//
// GT21 gom-tin-thue-cung-can: thêm tin thuê, dấu ảnh chung và mã trục. Thiết kế: docs/superpowers/specs/2026-12-30-gom-tin-thue-cung-can-design.md §3.
//
// Hai tin là cùng căn khi hợp nhau (cùng chỗ, loại nhà, phòng ngủ, giá, diện tích; không trái dấu loại nào) và có một dấu nhận.
// Thiếu trường ở một bên không phải là trái nhau. Tin chỉ vào nhóm khi hợp với MỌI tin đang ở trong nhóm, nên không bắc cầu.
import { lopMa, MA_DAY_DU } from "./gom-tin-ma.mjs";

/** Giá và diện tích: lệch tối đa so với số lớn hơn. Chữ: độ giống 3-gram từ tối thiểu. */
export const NGUONG = Object.freeze({ gia: 0.05, dienTich: 0.03, chu: 0.8 });
/** Một ảnh nằm ở nhiều tin hơn mức này là ảnh quảng cáo hay ảnh mẫu, không nói lên căn nào. */
export const ANH_TOI_DA = 6;

/**
 * @typedef {object} TinGom
 * @property {string} offerId @property {string|null} duAn @property {string|null} phuong @property {string|null} loaiNha
 * @property {number|null} pn @property {number|null} gia @property {number|null} m2
 * @property {Set<string>} maCan @property {Set<string>} maHang @property {string|null} toa @property {string|null} truc
 * @property {Set<number>} tang @property {Set<string>} phanKhu @property {Set<string>} huong
 * @property {string[]} chu chữ các bài đã qua normText, bài cũ nhất trước
 * Các trường dưới vắng thì coi như trống:
 * @property {"sale"|"rent_lt"} [loaiTin] mặc định tin bán
 * @property {string|null} [nguoi] người rao @property {string|null} [hien] khoá của mọi trường màn hiện ra, gồm giá và m² làm tròn
 * @property {Set<string>} [anh] mã băm các tệp ảnh của tin @property {Set<string>} [anhChung] phần của `anh` dùng làm bằng chứng được (gomCungCan điền)
 */

// ---- Mã hàng: một chữ cái và 5–6 chữ số mà sàn môi giới gắn vào bài; người chép bài giữ nguyên ----
const MA_HANG = /(?<![\p{L}\p{N}.\-])([A-Z])(\d{5,6})(?![\p{L}\p{N}]|[.,\-]\d)/gu;
/** Mốc thời gian viết dính vào chữ trông như mã: T122026, Q42026, Q4.2026, LS2026 (lãi suất tới 2026), N2026. Nhiều bài cùng ghi một mốc nên không
 *  bao giờ là dấu của căn. Căn thật ở tầng 20, số 20–39 của toà một chữ («A2026») cũng bị bỏ: mất một dấu còn hơn gộp nhầm. */
const MOC_THOI_GIAN = /^(?:T(?:0?[1-9]|1[0-2])20\d{2}|[A-Z]{1,4}(?:0?[1-9]|1[0-2])?20[23]\d|Q(?:UY|UI)?[1-4][.\-]20[23]\d)$/;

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
    if (MOC_THOI_GIAN.test(ma)) continue;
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

// ---- Mã căn: tách thành toà, tầng, trục để so đúng mức ----
const TOA = "[A-Z]{1,3}\\d{1,3}(?:[A-Z]\\d)?";
const DU_CAN = [new RegExp(`^(${TOA}(?:[._-]\\d{2})?)[._-](\\d{1,2})[._-]?(\\d{2}[A-Z]?)$`), /^([A-Z]{1,3}\d{1,2}(?:[A-Z]\d)?) ?(\d{2})[._-](\d{2}[A-Z]?)$/]; // S9.0812, S1.03.08.12 · S9 08.12, S923.05
const CO_TRUC = new RegExp(`^(${TOA}(?:[._-]\\d{2})?)[._ -]?(?:[X*]{2}|[X*]\\.|\\d[X*])[._-]?(\\d{2})$`); // S9.XX12, S9 3X12

/** Mức của mã: 2 đủ căn · 1 toà và trục · 0 chỉ toà. Mã đủ căn không tách được (A1205, LK1234) chỉ so nguyên chuỗi. */
function tachMa(ma) {
  const du = DU_CAN.map((re) => re.exec(ma)).find(Boolean);
  if (du) return { khoa: `${du[1]}|${Number(du[2])}|${du[3]}`, muc: 2, toa: du[1], tang: Number(du[2]), truc: du[3] };
  const tr = CO_TRUC.exec(ma);
  if (tr) return { khoa: ma, muc: 1, toa: tr[1], tang: null, truc: tr[2] };
  return { khoa: ma, muc: MA_DAY_DU.has(lopMa(ma)) ? 2 : 0, toa: ma, tang: null, truc: null };
}
const RONG = Object.freeze(new Set());
const laThue = (t) => t.loaiTin === "rent_lt";
const MA_MOI_GIOI = /^[A-Z]{2,4}\d{4,6}$/;
/** «S503» là S5.03, «S503.0812» là S5.03.0812, «S5.030812» cũng vậy. */
const chamToa = (ma) => ma.replace(/^([A-Z]{1,3}\d{1,2})(0[1-9])(?=$|[._-]\d{4}$)/, "$1.$2").replace(/^([A-Z]{1,3}\d{1,2}[._-]\d{2})(\d{4})$/, "$1.$2");
/**
 * Bài thuê viết liền tên toà («S503» là toà S5.03, «BS1003» là BS10.03) và hay kèm mã tin môi giới. Đưa tên toà về dạng có chấm, chuyển mã môi giới sang
 * mã hàng: chung mã ấy là dấu nhận, nhưng không gỡ được chỗ trái ở toà hay số căn. Tin bán trả nguyên. @param {TinGom} t @returns {TinGom}
 */
export function chuanMaThue(t) {
  if (!laThue(t)) return t;
  const ma = [...t.maCan].filter((x) => !MOC_THOI_GIAN.test(x)).map(chamToa), moiGioi = ma.filter((x) => MA_MOI_GIOI.test(x));
  return { ...t, maLien: new Set(moiGioi), maCan: new Set(ma.filter((x) => !MA_MOI_GIOI.test(x))), maHang: new Set([...t.maHang, ...moiGioi]) };
}

/**
 * Ảnh không làm bằng chứng được: nằm ở hơn `ANH_TOI_DA` tin, hoặc ở hai tin khác số phòng ngủ (số phòng trống không tính là khác).
 * @param {Iterable<{ pn: number|null, anh?: Set<string> }>} moiTin mọi tin S03, có nhãn hay không @returns {Set<string>}
 */
export function anhDungTran(moiTin) {
  const dem = new Map();
  for (const t of moiTin) for (const a of t.anh ?? RONG) {
    const x = dem.get(a) ?? { tin: 0, pn: new Set() };
    x.tin++;
    if (t.pn != null) x.pn.add(t.pn);
    dem.set(a, x);
  }
  return new Set([...dem].filter(([, x]) => x.tin > ANH_TOI_DA || x.pn.size > 1).map(([a]) => a));
}

/** Tập ba-từ-liền của một bản chữ, cùng cách với `doGiong` (gom-tin-hai-tang.mjs); chữ rỗng thì null. */
function baTu(chu) {
  const w = chu.split(" ").filter(Boolean);
  if (!chu.trim()) return null;
  return new Set(w.length < 3 ? [w.join(" ")] : w.slice(2).map((x, i) => `${w[i]} ${w[i + 1]} ${x}`));
}
/** Phần tính sẵn của mỗi tin: một tin so với hàng trăm tin khác nên tách mã và chữ đúng một lần. */
const tinhSan = new WeakMap();
function san(t) {
  if (!tinhSan.has(t)) tinhSan.set(t, { ma: [...t.maCan].filter((ma) => !MOC_THOI_GIAN.test(ma)).map(tachMa), ban: t.chu.map(baTu).filter(Boolean) });
  return tinhSan.get(t);
}

// ---- So hai tin ----
const chung = (a, b) => [...a].some((x) => b.has(x));
const roi = (a, b) => a.size > 0 && b.size > 0 && !chung(a, b);
const khac = (a, b) => a != null && b != null && a !== b;
/** «S9» và «S9.08» không trái nhau: tên này là phần đầu của tên kia. */
const noiTiep = (ngan, dai) => dai.startsWith(ngan) && /^[._\-X ]/.test(dai.slice(ngan.length));
const hopMa = (x, y) => (x.toa === y.toa || noiTiep(x.toa, y.toa) || noiTiep(y.toa, x.toa)) && !khac(x.tang, y.tang) && !khac(x.truc, y.truc);
const mucCao = (ds) => Math.max(...ds.map((x) => x.muc));
/** So ở mức chi tiết nhất mà cả hai bên cùng có: chung tên toà không gỡ được chỗ trái ở số căn. */
function roiMa(a, b) {
  if (!a.length || !b.length) return false;
  const muc = Math.min(mucCao(a), mucCao(b));
  return !a.some((x) => x.muc >= muc && b.some((y) => y.muc >= muc && hopMa(x, y)));
}
/** Thiếu số ở một bên thì không so được, coi là lệch. Phần cộng rất nhỏ chặn sai số dấu phẩy động ở đúng biên. */
const lech = (a, b, p) => a == null || b == null || Math.abs(a - b) > p * Math.max(Math.abs(a), Math.abs(b)) * (1 + 1e-12);

const chuDau = (ma) => /^[A-Z]*/.exec(ma)[0];
/** Cách đọc một mã viết liền thành số căn: «GS21215» là toà GS2, tầng 12, căn 15. Bốn số đọc được hai cách: «BS1612» là BS16 căn 12, hoặc BS1 tầng 6 căn 12. */
function docMaLien(ma) {
  const chu = chuDau(ma), so = ma.slice(chu.length), truc = so.slice(-2), can = (toa, tang) => ({ khoa: ma, muc: 2, toa: chu + toa, tang, truc });
  return so.length === 4 ? [can(so.slice(0, 2), null), can(so[0], Number(so[1]))] : [can(so.slice(0, -4), Number(so.slice(-4, -2)))];
}
/**
 * Hai tin trái nhau ở mã căn. Tin thuê: «GS21215» cùng hình với mã môi giới, nên mỗi bên có một mã viết liền riêng là hai căn; và khi một trong hai tin
 * còn ghi toà cùng chữ đầu (GS2, GS3.0812) thì mã viết liền được đọc là số căn rồi so như mã có chấm, khác toà cũng là trái.
 */
function traiMaCan(a, b) {
  const [p, q] = [a.maLien ?? RONG, b.maLien ?? RONG], [A, B] = [san(a).ma, san(b).ma];
  if ([...p].some((x) => !q.has(x)) && [...q].some((x) => !p.has(x))) return true;
  const doc = (lien) => [...lien].filter((ma) => [...A, ...B].some((x) => chuDau(x.toa) === chuDau(ma))).flatMap(docMaLien);
  return roiMa([...A, ...doc(p)], [...B, ...doc(q)]);
}

const DAU_LOAI = [
  ["ma-can", traiMaCan],
  ["toa", (a, b) => khac(a.toa, b.toa)],
  ["truc", (a, b) => khac(a.truc, b.truc)],
  ["tang", (a, b) => roi(a.tang, b.tang)],
  ["phan-khu", (a, b) => roi(a.phanKhu, b.phanKhu)],
  ["huong", (a, b) => roi(a.huong, b.huong)],
  ["ma-hang", (a, b) => roi(a.maHang, b.maHang)],
];

/** Tên các dấu loại mà hai tin trái nhau. @param {TinGom} a @param {TinGom} b @returns {string[]} */
export const traiNhau = (a, b) => DAU_LOAI.filter(([, f]) => f(a, b)).map(([ten]) => ten);

/** Bán hay thuê, chỗ và loại nhà: so bằng tuyệt đối nên chia tin thành các ngăn rời nhau. Không rõ cả dự án lẫn phường thì không vào ngăn nào. */
const ngan = (t) => (t.duAn != null ? JSON.stringify([laThue(t), "da", t.duAn, t.loaiNha]) : t.phuong != null ? JSON.stringify([laThue(t), "p", t.phuong, t.loaiNha]) : null);
/** Chỉ tin thuê: ở tin bán, ảnh chung hay là mặt bằng, tờ quảng cáo dùng cho nhiều căn. */
const chungAnh = (a, b) => laThue(a) && chung(a.anhChung ?? RONG, b.anhChung ?? RONG);
/** Cả hai cùng thiếu m² thì không có gì để trái; một bên thiếu thì chỉ ảnh chung mới nối được. */
const hopM2 = (a, b) => (a.m2 == null && b.m2 == null) || ((a.m2 == null || b.m2 == null) ? chungAnh(a, b) : !lech(a.m2, b.m2, NGUONG.dienTich));

/** Hợp nhau: không có gì cản hai tin là một căn. */
function hopNhau(a, b) {
  return ngan(a) !== null && ngan(a) === ngan(b) && !khac(a.pn, b.pn) && !lech(a.gia, b.gia, NGUONG.gia) && hopM2(a, b)
    && traiNhau(a, b).length === 0;
}
const chungMaCan = (a, b) => san(a).ma.some((x) => x.muc === 2 && san(b).ma.some((y) => y.khoa === x.khoa));
/** Cùng người rao và mọi trường màn hiện ra giống hệt. */
const giongHet = (a, b) => a.nguoi != null && a.nguoi === b.nguoi && a.hien != null && a.hien === b.hien;
/** «C3L2.XX05»: có tên toà và trục, che tầng. «XX05» đứng một mình không có toà nên không thuộc mức này. */
const chungMaTruc = (a, b) => san(a).ma.some((x) => x.muc === 1 && san(b).ma.some((y) => y.muc === 1 && y.khoa.replace(/[ ._-]/g, "") === x.khoa.replace(/[ ._-]/g, "")));
/** Chữ giống đủ làm dấu nhận khi cả hai có m²; thiếu m² thì phải cùng người, giống hệt trên màn, và không phải hai bộ ảnh rời nhau. */
const chuDuDung = (a, b) => (a.m2 != null && b.m2 != null) || (giongHet(a, b) && !roi(a.anh ?? RONG, b.anh ?? RONG));
/** Độ giống Jaccard cao nhất giữa các bản chữ của hai tin, 0..1; bằng đúng `doGiong` trên từng cặp bản. @param {TinGom} a @param {TinGom} b */
export function giongChu(a, b) {
  let max = 0;
  for (const x of san(a).ban) for (const y of san(b).ban) {
    const [be, lon] = x.size < y.size ? [x, y] : [y, x];
    if (be.size / lon.size <= max) continue; // không thể hơn mức đã có
    let trung = 0;
    for (const w of be) if (lon.has(w)) trung++;
    max = Math.max(max, trung / (be.size + lon.size - trung));
  }
  return max;
}

/** Dấu nhận hai tin là cùng căn, hoặc null. @param {TinGom} a @param {TinGom} b @returns {"ma-can"|"ma-hang"|"anh"|"truc"|"chu"|null} */
export function cungCan(a, b) {
  if (!hopNhau(a, b)) return null;
  if (chungMaCan(a, b)) return "ma-can";
  if (chung(a.maHang, b.maHang)) return "ma-hang";
  if (chungAnh(a, b)) return "anh";
  if (!laThue(a) && giongHet(a, b) && chungMaTruc(a, b)) return "truc";
  // Tin thuê không nhận bằng chữ: một bài thuê hay gom nhiều căn, chữ giống nói cùng một bài chứ không nói cùng một căn.
  if (laThue(a) || !chuDuDung(a, b)) return null;
  if (giongChu(a, b) >= NGUONG.chu) return "chu";
  return null;
}

/** Cặp mạnh hơn nối trước. */
const SUC = { "ma-can": 2, "ma-hang": 2, anh: 1, truc: 1, chu: 0 };
/**
 * Gom tin cùng căn. Cặp mạnh xét trước (chung mã, rồi ảnh hay trục, rồi chữ giống giảm dần, rồi mã tin); kết quả không phụ thuộc thứ tự đưa vào.
 * @param {TinGom[]} tin
 * @param {{ moiTin?: Iterable<{ pn: number|null, anh?: Set<string> }> }} [opts] tập đếm ảnh dùng tràn: mọi tin S03, không chỉ các tin đem gom
 * @returns {Map<string, string>} mã tin → mã nhóm (mã tin nhỏ nhất của nhóm); tin đứng một mình không có mặt
 */
export function gomCungCan(tin, { moiTin = tin } = {}) {
  const tran = anhDungTran(moiTin);
  const ds = tin.map((t) => (t.anh?.size || laThue(t) ? { ...chuanMaThue(t), anhChung: new Set([...(t.anh ?? RONG)].filter((a) => !tran.has(a))) } : t)).sort((a, b) => (a.offerId < b.offerId ? -1 : a.offerId > b.offerId ? 1 : 0));
  const theoNgan = new Map();
  ds.forEach((t, i) => { const k = ngan(t); if (k !== null) theoNgan.set(k, [...(theoNgan.get(k) ?? []), i]); });
  const cap = [];
  for (const ix of theoNgan.values()) {
    for (let p = 0; p < ix.length; p++) for (let q = p + 1; q < ix.length; q++) {
      const dau = cungCan(ds[ix[p]], ds[ix[q]]);
      if (dau) cap.push({ i: ix[p], j: ix[q], suc: SUC[dau], giong: giongChu(ds[ix[p]], ds[ix[q]]) });
    }
  }
  cap.sort((x, y) => y.suc - x.suc || y.giong - x.giong || x.i - y.i || x.j - y.j);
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
