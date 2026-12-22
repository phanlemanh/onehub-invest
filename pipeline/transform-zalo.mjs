// transform-zalo.mjs — parse tin rao VN + dedup + canonical offers (G1).
// Pipeline 5 bước: clean → parse regex → confidence → dedup → offers.
// Parser đo coverage: % tin có đủ (giá + diện tích + phường) cho confidence=high.
// Export parsePost/matchPhuong cho bench-extraction dùng chung (C2) — nguồn
// chân lý của parser là một, bench và transform không được fork logic.
import { mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { khoaNhomThat } from "./lib/eval-labels.mjs";
import { auditRejected, loadStgPosts } from "./lib/test-posts.mjs";
import { docBiDanhAnToan, docPhuongHopLe, docThiTruongCoPhuong, docThiTruongCoXa } from "./lib/osm.mjs";
import { matchXaCuCoTienTo } from "./lib/dvhc.mjs";
import { writeOffers } from "./lib/write-offers.mjs";
import { ganSdtQuaNguoi } from "./lib/gan-sdt-qua-nguoi.mjs";
import { co095, co170, retractRule, subjectKey, phatBieuDacDiemChu, phatBieuLoaiHinh, phatBieuPhongNgu, phatBieuTang, phatBieuToaTruc, rutLoaiHinhCu, rutTangCu } from "./lib/assert.mjs";
import { docDacDiemChu } from "./lib/dac-diem-chu.mjs";
import { assignStickyIds } from "./lib/offer-key.mjs";
import { baiAnhThanhBaiDoc } from "./lib/bai-anh-thanh-tin.mjs";
import { LUAT_DV6, LY_DO_RUT, RULE_ID as RULE_ID_THE, coBangThe, docNhanDuAn, docTheDaDuyet, phatBieuDiaChiNhom, rutTheCu, traLaiDV6 } from "./lib/dia-chi-the-nhom.mjs";
import { normText } from "./lib/norm-text.mjs";
import { congTacGom, congTacDoiGia } from "./lib/gom-tin.mjs";
import { congTacGoTay, giuKhoaNap } from "./lib/gom-tin-cong-tac.mjs";
import { mucTinCay, dungGiaTin, co176, donVetDoiGia, ghiLichSuGia, SQL_LICH_SU } from "./lib/lich-su-gia.mjs";
import { gomHaiTang, gomDoiGia } from "./lib/gom-tin-hai-tang.mjs";
import { docTuDienPhanKhu } from "./lib/gom-tin-phan-khu.mjs";
import { ASSERTION_METHOD, CONFIDENCE, ENRICH_FIELD, FLOOR_BAND, KIND, PROPERTY_TYPE } from "./lib/vocab.generated.mjs";

const DB_URL =
  process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

const slugify = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const stripPrefix = (s) => s.replace(/^(Quận|Huyện|Phường|Thị xã|Thị trấn|Xã)\s+/, "");

/** Số VN: "2.9"/"2,9" (thập phân, 1-2 chữ số) giữ nguyên; "2.900" (nhóm 3)
 *  là ngăn cách nghìn → bỏ separator. Comma cũng là thập phân chuẩn VN. */
export function parseVnNumber(raw) {
  if (/^\d+[.,]\d{1,2}$/.test(raw)) return parseFloat(raw.replace(",", "."));
  return parseFloat(raw.replace(/[.,]/g, ""));
}

// Cách môi giới viết giá (hồ sơ s03-cam-mau-so-lieu, bản nghiên cứu s03-boc-tach-cau-truc-3010 §3.2).
// "2.650 tỷ", "3,349 tỷ": một–hai chữ số + đúng ba chữ số sau dấu, kèm chữ tỷ — môi giới viết triệu, không phải 2.650 tỷ.
const GIA_TY_NHOM_NGHIN = /^\d{1,2}[.,]\d{3}$/;
// "2ty450", "3ty2", "2 tỷ 450" — phần lẻ không được là số phòng, diện tích, triệu hay số đếm của căn ("8 tỷ 4 tầng",
// "3 tỷ 2 ô tô tránh" — Ngoài-1, Ngoài-4 nâng phạm vi ở Cổng Bằng chứng 30/10).
const GIA_TY_LE = /(?<![\p{L}\d.,])(\d{1,3})\s*t(?:ỷ|y)\s*(\d{1,3})(?![\d.,])(?!\s*(?:pn|phòng|wc|tr|triệu|m\b|m2|m²|%|n\b|ng|tầng|lầu|trệt|ô\s*tô|oto|căn|mặt))/giu;
// "5tr5", "8tr5" (không dấu cách giữa tr và phần lẻ).
// PL43 D: «1t920», «2t45 btp».
const GIA_T_LE = /(?<![\p{L}\d.,])(\d{1,2})t(\d{2,3})(?![\p{L}\d.,])/giu;
const SAU_BAN_T_LE = /^\s*\(?\s*(?:btp|bao\s*phí|bao\s*thuế|net|nét|thu\s*về)(?![\p{L}])/iu;
const GIA_TR_LE = /(?<![\p{L}\d.,])(\d{1,3})tr(\d{1,2})(?![\d.,])(?!\s*(?:pn|wc|m\b|m2|m²))/giu;
// PL44 (s03-loc-gia-thue-sai). P1: «6tr5,», «5tr3.» — dấu câu ngay sau phần lẻ không chặn; chỉ chặn khi sau dấu là chữ số
// («2tr5.000»). P2: «1tỷ480 Nội thất», «2ty620 nét» — chữ «n» đầu một từ không phải «N n(gủ)»; chỉ «n» đứng riêng mới chặn.
// Bản cũ giữ nguyên ở trên (luật PL43 làm gốc khi cờ tắt; test cũ đột biến đúng chuỗi của chúng).
const GIA_TR_LE_PL44 = /(?<![\p{L}\d.,])(\d{1,3})tr(\d{1,2})(?!\d|[.,]\d)(?!\s*(?:pn|wc|m\b|m2|m²))/giu;
const GIA_TY_LE_PL44 = /(?<![\p{L}\d.,])(\d{1,3})\s*t(?:ỷ|y)\s*(\d{1,3})(?![\d.,])(?!\s*(?:pn|phòng|wc|tr|triệu|m\b|m2|m²|%|n(?![\p{L}])|ng|tầng|lầu|trệt|ô\s*tô|oto|căn|mặt))/giu;
// Số dính chữ cái («S702 triệu») không phải giá; cờ g để bỏ qua số ngữ cảnh rồi xét số kế (khopGia).
const GIA_TY = /(?<![\p{L}\d])(?<!\d[.,])(\d+(?:[.,]\d+)*)\s*t(?:ỷ|y|\b)(?![a-zA-Zà-ỹÀ-Ỹ])/giu;
const GIA_TRIEU_SO = /(?<![\p{L}\d])(?<!\d[.,])(\d[\d.,]*)\s*(?:tr|triệu)(?!\/m)(?:\s*\/\s*th(?:áng)?)?/giu;
// "7.000.000" — đồng, đủ hai nhóm nghìn, không theo sau là đơn vị hay "/m" (đơn giá — Ngoài-2).
const GIA_DONG = /(?<![\d.,])(\d{1,3}(?:\.\d{3}){2,})(?![\d.,])(?!\s*(?:tỷ|ty|tr|triệu|m\b|m2|m²|đ\/m|\/\s*m[2²]|\/\s*m\b))/gi;
// "45.000.000/m2", "45.000.000đ/m2" — đơn giá viết bằng đồng: giá/m², không phải tổng giá (Ngoài-2).
const GIA_DONG_M2 = /(?<![\d.,])(\d{1,3}(?:\.\d{3}){2,})(?![\d.,])\s*(?:đ|vnđ|vnd)?\s*\/\s*m(?:2|²)?(?![\p{L}\p{N}])/iu;
// "Giá: 4,000 (thu về)" — số nhóm nghìn đứng sau nhãn giá, không đơn vị: triệu.
const GIA_NHAN_TRIEU = /giá(?:\s*bán)?\s*:?\s*(\d{1,3}[.,]\d{3})(?![\d.,])(?!\s*(?:tỷ|ty|tr|triệu|m\b|m2|m²|đ|vnd))/i;

// Vá hẹp SV1 (hồ sơ s03-va-doc-tin, audit 02/11 §3). Số đứng sau những chữ này là khoản khác, không phải giá chào: «cắt 450tr»,
// «vốn 1,4 tỷ», «đã vào 800tr». Sau «còn», «giá», «bán», «chỉ» thì lại là giá: «cắt lỗ còn 3 tỷ». «Không vay», «bán vay» không nêu khoản vay nào: «ko vay 2ty1», «bán vay full 2.350ty» vẫn là giá.
const KHONG_PHAI_GIA = /(?<![\p{L}])(?:cắt|lỗ|lõm|âm|giảm|hạ|chênh|lời|đã\s*vào|đã\s*đóng|đã\s*thanh\s*toán|(?<!(?<![\p{L}])(?:không|ko|k|chưa|bán)\s+)vay|cọc|vốn|trả\s*trước|gốc|tiến\s*độ|bớt|hỗ\s*trợ|chiết\s*khấu|dòng\s*tiền|thu\s*nhập|lãi|tài\s*chính|ngân\s*sách|tc|ttc|tts|htls)(?![\p{L}])[^\d\n]{0,18}$/iu;
const LAI_LA_GIA = /(?<![\p{L}])(?:còn|giá|bán|chỉ)\s*[:：]?\s*$/iu;
/** Số ở vị trí i trong chữ là khoản khác, không phải giá chào (AC-4). */
function laSoNguCanh(so, i) {
  const truoc = so.slice(Math.max(0, i - 25), i);
  if (LAI_LA_GIA.test(truoc)) return false;
  // Cửa sổ rộng hơn đoạn regex xét, để chặn «không», «bán» trước «vay» không bị cắt mất.
  if (KHONG_PHAI_GIA.test(so.slice(Math.max(0, i - 40), i))) return true;
  return false;
}
/** Khớp đầu tiên của `re` (có cờ g) không phải số ngữ cảnh. */
function khopGia(re, so) {
  for (const m of so.matchAll(re)) if (!laSoNguCanh(so, m.index)) return m;
  return null;
}
// Nhãn giá ngay trước số: «Giá:», «Giá bán:», «GIÁ;», «Giá thuê», «Giá chỉ». «Đơn giá», «giá gốc» không phải.
const NHAN_GIA = /(?<!đơn\s)(?<![\p{L}])gi[áa](?:\s*(?:bán|thuê|chốt|chào|net|nét|chỉ(?:\s*từ|\s*còn)?|cho\s*thuê))*\s*[:：;=\-–]?\s*(?:chỉ\s*)?$/iu;
const SAU_THU_VE = /^\s*\(?\s*(?:net|nét|thu\s*về|thu\s*vè|thu\s*nét|thu\s*net|btp|bao\s*thuế|all\s*in)(?![\p{L}])/iu;
// Giá che số: «4.9xx», «3,0x tỷ», «3,2** tỷ», «36xx», «18XX tỷ». Số không dấu phải đủ hai chữ số; không dính chữ cái hay chữ số
// («PR6xx20», «Be2.2x12» là mã căn).
const GIA_CHE = /(?<![\p{L}\d])(?<!\d[.,])(\d{1,2}[.,]\d{1,2}|\d{2})([xX*]{1,3})(?![\p{L}\d*])/gu;

/** Giá che số ra số sàn (đồng), hoặc null. Chữ số môi giới viết ra là phần chắc chắn; phần che không đoán (hồ sơ: một cột giá). */
function docGiaChe(so) {
  for (const m of so.matchAll(GIA_CHE)) {
    if (laSoNguCanh(so, m.index)) continue;
    const sau = so.slice(m.index + m[0].length);
    const coTy = /^\s*t(?:ỷ|ỉ|y)(?![\p{L}])/iu.test(sau);
    const coNhan = NHAN_GIA.test(so.slice(Math.max(0, m.index - 30), m.index));
    if (!coTy && !coNhan && !SAU_THU_VE.test(sau)) continue;
    if (/[.,]/.test(m[1])) return Math.round(parseFloat(m[1].replace(",", ".")) * 1e9);
    return parseInt(m[1], 10) * 10 ** m[2].length * 1e6;
  }
  return null;
}

// Số trần không đơn vị mà môi giới hiểu là triệu hay tỷ. Nhóm 1 = số.
const SO_TRAN = /(?<![\p{L}\d])(?<!\d[.,])(\d{1,2}[.,]\d{1,3}|\d{4,5})(?![\p{L}\d.,²%])(?!\s*(?:tỷ|tỉ|ty|tr|triệu|m\b|m2|m²|đ|vnd|\/))/giu;
const GIA_CO_NHAN_SO = NHAN_GIA;

/** Giá không đơn vị (AC-7), hẹp: phải có nhãn giá ngay trước, hoặc «net», «thu về», «btp» ngay sau; không có thì không đọc.
 *  «2800», «2.800», «1,950» là triệu (từ 1 tỷ). «4.1», «2.65» là tỷ ở tin bán; «8.5» là triệu ở tin thuê. */
function docGiaKhongDonVi(so, kind) {
  for (const m of so.matchAll(SO_TRAN)) {
    if (laSoNguCanh(so, m.index)) continue;
    const truoc = so.slice(Math.max(0, m.index - 30), m.index);
    const coNhan = GIA_CO_NHAN_SO.test(truoc);
    const sauNet = SAU_THU_VE.test(so.slice(m.index + m[0].length));
    if (!coNhan && !sauNet) continue;
    const raw = m[1];
    if (/^\d{1,2}[.,]\d{3}$/.test(raw) || /^\d{4,5}$/.test(raw)) {
      // Chưa biết loại mà có dấu («Giá: 2,900»): để `suyLoai` đọc theo bối cảnh nhóm, như bản nền.
      if (kind == null && !sauNet && /[.,]/.test(raw)) return null;
      const trieu = parseInt(raw.replace(/[.,]/g, ""), 10);
      // Tin thuê viết theo nghìn đồng, không dấu: «Giá 12000» là 12 triệu một tháng; «4,000» ở tin thuê không rõ nên để trống.
      if (kind === KIND.rent_lt && !sauNet) return /^\d{4,5}$/.test(raw) ? trieu * 1e3 : null;
      if (trieu >= 1000 && trieu < 100000) return trieu * 1e6;
      continue;
    }
    const v = parseFloat(raw.replace(",", "."));
    if (kind === KIND.rent_lt) return v < 100 ? Math.round(v * 1e6) : null;
    if ((kind === KIND.sale || sauNet) && v >= 1 && v < 100) return Math.round(v * 1e9);
  }
  return null;
}

/** Số đứng trước chữ tỷ, ra đơn vị tỷ: "2.650" → 2,65 · "2400" (từ 1.000, không dấu) → 2,4 · còn lại như parseVnNumber. */
export function soTy(raw) {
  if (GIA_TY_NHOM_NGHIN.test(raw)) return parseFloat(raw.replace(",", "."));
  const v = parseVnNumber(raw);
  if (/^\d{4,}$/.test(raw) && v >= 1000) return v / 1000;
  return v;
}

// Diện tích viết thiếu chữ 2 ("64m", "DT:43.2m"): chỉ nhận 15–500 m², và không phải bề ngang/khoảng cách đứng trước.
const BE_NGANG = /(ngang|mặt tiền|\bmt\b|rộng|dài|sâu|hẻm|ngõ|đường|lộ giới|cách)/i;
const MET_TRAN = /(\d+(?:[.,]\d+)?)\s*m(?![\p{L}\p{N}²])/giu;

/** Diện tích từ "<số>m" đứng một mình, hoặc null. */
export function dienTichMetTran(so) {
  for (const m of so.matchAll(MET_TRAN)) {
    const v = parseFloat(m[1].replace(",", "."));
    if (!(v >= 15 && v <= 500)) continue;
    const truoc = so.slice(Math.max(0, m.index - 12), m.index);
    if (BE_NGANG.test(truoc)) continue;
    return v;
  }
  return null;
}

/** Diện tích có đơn vị: "65m2", "65m²", rồi "<số>m" đứng một mình. */
function dienTichCoDonVi(so) {
  const area = so.match(/(\d+(?:[.,]\d+)?)\s*m[²2]/i);
  return area ? parseFloat(area[1].replace(",", ".")) : dienTichMetTran(so);
}

// «Diện tích: 45.7» không đơn vị (GC1). Bỏ dấu cách rồi ký tự kế không được là chữ hay số: «65 triệu», «3pn2wc», «20 x 30» không
// qua; dải và kích thước cũng không. Chỉ nhãn đầy đủ: «dt» còn là doanh thu và nằm trong «hdt».
const NHAN_DIEN_TICH = /(?:diện\s*tích|dien\s*tich)\s*[:=\-–]?\s*(\d{1,3}(?:[.,]\d{1,2})?)(?![\d.,]*\d)(?!\s*[-–~\/x×]\s*\d)[ \t]*(?:$|[^\p{L}\p{N}\s])/imu;

/** Diện tích sau nhãn, không đơn vị, cùng khoảng 15–500 m² với dienTichMetTran; hoặc null. */
export function dienTichSauNhan(so) {
  const m = so.match(NHAN_DIEN_TICH);
  if (!m) return null;
  const v = parseFloat(m[1].replace(",", "."));
  return v >= 15 && v <= 500 ? v : null;
}

/** SĐT di động VN từ text tin rao: "0973034567", "0973 034 567",
 * "0973.034.567", "+84973…". Chuẩn hoá về dạng 0xxxxxxxxx(x); chỉ nhận đầu
 * số mobile (3,5,7,8,9) — môi giới gần như luôn dùng mobile, lọc luôn giúp
 * tránh vớ phải số nhà/mã nào đó. Guard (?<!\d)(?!\d) để không cắt giữa dãy
 * số dài (mã bưu chính, số tài khoản…). */
const PHONE_RE = /(?<!\d)(?:\+84|0)(?:[.\-\s]?\d){8,10}(?!\d)/g;
const URL_RE = /https?:\/\/\S+|www\.\S+/gi;

/** Chữ bài để đọc số (N1): mọi URL và mọi dãy dạng SĐT thay bằng một dấu cách — URL ảnh mang «6tY», «/2650/»
 *  từng thành giá, SĐT thành diện tích. SĐT người đăng vẫn đọc từ chữ gốc (extractPhones). */
export function gatSo(text) {
  const t = (text ?? "").replace(URL_RE, " ");
  return t.replace(PHONE_RE, (m, i) => (laDuoiNhomNghin(t, m, i) ? m : " "));
}

/** Khớp SĐT ở vị trí i thật ra là đuôi nhóm nghìn của một số tiền («3.|000.000.000» — hồ sơ s03-gia-ty-chan-dong): đứng
 *  ngay sau «chữ số + dấu chấm/phẩy» và gồm đủ các nhóm 3 chữ số nối bằng cùng dấu ấy. SĐT nối SĐT («…567,0912345678») và
 *  SĐT sau «m2,» không có dạng nhóm 3 chữ số nên vẫn bị gạt. */
function laDuoiNhomNghin(t, m, i) {
  const dau = t[i - 1];
  if ((dau !== "." && dau !== ",") || !/\d/.test(t[i - 2] ?? "")) return false;
  const nhom = dau === "." ? /^\d{3}(?:\.\d{3})+$/ : /^\d{3}(?:,\d{3})+$/;
  if (coDuoiSoNgan(t, m, i, nhom)) return true;
  return nhom.test(m);
}

/** Thân số tiền đứng riêng ngay trước dấu: 1–3 chữ số không dính chữ cái hay dấu chấm/phẩy («Bán 3.» — không phải «50m2.»). */
const THAN_SO_TIEN = /(?:^|[^\p{L}\d.,])\d{1,3}$/u;

/** Khớp kéo sang số ngắn đứng sau giá («3.|000.000.000\n50» trong «3.000.000.000\n50m2» — hồ sơ s03-gia-ty-sau-khoang-trang):
 *  đuôi nhóm nghìn có nhóm cuối «000», rồi khoảng trắng/xuống dòng và 1–2 chữ số (không thể là SĐT), sau một thân số tiền
 *  đứng riêng. SĐT 3-3-3 kèm đuôi («LH 2.098.765.432 1», «50m2.098.765.000 1») trượt một trong hai điều kiện nên vẫn bị gạt. */
function coDuoiSoNgan(t, m, i, nhom) {
  const duoi = /\s\d{1,2}$/.exec(m);
  if (!duoi) return false;
  const than = m.slice(0, duoi.index);
  return nhom.test(than) && than.endsWith("000") && THAN_SO_TIEN.test(t.slice(0, i - 1));
}

/** Bộ bóc SĐT (SD2) — tách khỏi PHONE_RE để chữ đọc giá (gatSo) không đổi. Tiền tố 0 · +84 · 84 rồi đúng 9 chữ số, mỗi
 *  chữ số đứng sau tối đa hai ký tự tách (chấm, gạch, cách, tab, «•», «·» — xuống dòng không nối số). «(+84)», «(84)»,
 *  «(0dd)» mở ngoặc trước khi khớp. */
const TACH_SDT = "[.\\- \\t•·]";
const SDT_RE = new RegExp(`(?<!\\d)(?:\\+84|84|0)(?:${TACH_SDT}{0,2}\\d){9}(?!\\d)`, "g");
/** Ngay sau một khớp: ký tự tách rồi đúng một chữ số lẻ — số 11 chữ số viết tách («0912 345 678 9»), bỏ cả khớp. */
const DUOI_SO_LE = new RegExp(`^${TACH_SDT}{1,2}\\d(?!\\d)`);

/** Chữ để bóc SĐT: gạt URL (tên tệp ảnh mang dãy số giống SĐT), mở ngoặc mã quốc gia và đầu số. */
function chuBocSdt(text) {
  return (text ?? "")
    .replace(URL_RE, " ")
    .replace(/\(\s*\+?84\s*\)/g, "+84")
    .replace(/\(\s*(0\d{2})\s*\)/g, "$1");
}

export function extractPhones(text) {
  const t = chuBocSdt(text);
  const raw = [...t.matchAll(SDT_RE)].filter((m) => !DUOI_SO_LE.test(t.slice(m.index + m[0].length))).map((m) => m[0]);
  const seen = new Set();
  const out = [];
  for (const r of raw) {
    let digits = r.replace(/\D/g, "");
    if (digits.startsWith("84")) digits = "0" + digits.slice(2);
    if (digits.length !== 10) continue;
    if (!/^[35789]/.test(digits.slice(1))) continue;
    const e164 = "+84" + digits.slice(1); // SD3 (Hỏi-A): một dạng E.164 cho mọi chỗ lưu
    if (seen.has(e164)) continue;
    seen.add(e164);
    out.push(e164);
    if (out.length >= 3) break; // tin rao hiếm khi có >3 SĐT thật
  }
  return out;
}

/** SĐT của tin (SD2): số nằm trong nhiều bài nhất của tin; hoà thì xét bài theo thứ tự neo (posted_at sớm nhất, hoà thì
 *  post_id nhỏ nhất — cùng «post neo» của lib/offer-key.mjs) và lấy số hoà đầu tiên trong bài sớm nhất có nó.
 *  @param {{post_id: string, posted_at: string|Date, phones: string[]|null}[]} bai @returns {string|null} */
export function chonSdtTin(bai) {
  const dem = new Map();
  for (const b of bai) for (const p of new Set(b.phones ?? [])) dem.set(p, (dem.get(p) ?? 0) + 1);
  if (!dem.size) return null;
  const max = Math.max(...dem.values());
  const neo = [...bai].sort((a, b) => new Date(a.posted_at) - new Date(b.posted_at) || (a.post_id < b.post_id ? -1 : a.post_id > b.post_id ? 1 : 0));
  for (const b of neo) for (const p of b.phones ?? []) if (dem.get(p) === max) return p;
  return null;
}

/**
 * seller_ref của tin S03/S05 (HD4, audit 30/10 H15): người gửi (`sender_id`) của bài neo — posted_at sớm nhất, hoà thì
 * post_id nhỏ nhất, cùng thứ tự neo của chonSdtTin. Bài không có người gửi thì xét bài kế. Không rơi về author_hash: đó là
 * mã agent thu, một giá trị cho cả nguồn.
 * @param {{ post_id: string, posted_at: string|Date, sender_id?: string|null }[]} bai
 */
export function chonNguoiGuiTin(bai) {
  const neo = [...bai].sort((a, b) => new Date(a.posted_at) - new Date(b.posted_at) || (a.post_id < b.post_id ? -1 : a.post_id > b.post_id ? 1 : 0));
  for (const b of neo) {
    const ai = typeof b.sender_id === "string" ? b.sender_id.trim() : "";
    if (ai) return ai;
  }
  return null; // không bài nào có người gửi
}

/** Số tin mà hợp các số trên mọi bài của tin có ≥ 2 số khác nhau (dòng log «tin nhiều SĐT»). */
export function demTinNhieuSdt(nhom) {
  return nhom.filter((o) => new Set(o.baiSdt.flatMap((b) => b.phones ?? [])).size >= 2).length;
}

// Phòng ngủ viết tắt: «2N», «1N+», «2n1wc», «3n2vs», «2 ngủ». Chữ theo sau không được là chữ cái: «2 năm», «3 nữ», «5 ngày». Dấu
// cộng («1N+») chưa có chỗ lưu. Studio là 0 phòng ngủ.
const PN_TAT = /(?<![\p{L}\d.,])([1-9])\s*(?:n|ngủ|ngu)(?![\p{L}])/iu;
// «1+»: một phòng ngủ cộng; chỉ tính khi đứng riêng, không phải phép cộng số.
const PN_CONG = /(?<![\p{L}\d.,+])([1-3])\+(?![\p{L}\d+])(?!\s*\d)/u;
const STUDIO = /(?<![\p{L}])(?:studio|stu)(?![\p{L}])/iu;

// Mã căn: toà + tầng + trục. Thứ tự: đủ tầng và trục → viết liền → tầng che → lộ một chữ số → toà + trục (bộ đọc audit 02/11 §10).
// Giữ nguyên chữ môi giới (UnitNumber); «S801» viết liền không tầng chưa kiểm cách tách nên không đọc.
const TOA = "([A-Z]{1,3}\\d{1,2}(?:[A-Z]\\d)?)";
const MA_DANG = [
  // Bốn phần: toà có đuôi số («S1.03», «S605» viết liền) + tầng + trục; đứng đầu để dạng ba phần không cắt cụt mã.
  new RegExp(`(?<![\\p{L}\\p{N}_])([A-Z]{1,3}\\d{1,2}[.\\-_]\\d{2}|[A-Z]{1,3}\\d{3})[.\\-_]\\d{2}[.\\-_]\\d{2}[A-Z]?(?![\\p{L}\\p{N}])`, "giu"),
  new RegExp(`(?<![\\p{L}\\p{N}_])${TOA}[.\\-_ ]?\\d{2}[.\\-_]\\d{2}[A-Z]?(?![\\p{L}\\p{N}])`, "giu"),
  new RegExp(`(?<![\\p{L}\\p{N}_])${TOA}(?:\\.\\d{2}\\.?|[.\\-_])\\d{4}(?![\\p{L}\\p{N}])`, "giu"),
  new RegExp(`(?<![\\p{L}\\p{N}_])${TOA}(?:\\.\\d{2})?[.\\-_ ]?(?:[xX*]{2}|[xX*]\\.)[.\\-_]?\\d{2}(?!\\d)`, "giu"),
  new RegExp(`(?<![\\p{L}\\p{N}_])${TOA}[.\\-_ ]?\\d[xX*][.\\-_]?\\d{2}(?!\\d)`, "giu"),
];
// Toà có đuôi số («S1.03», «R1.01»): cả cụm là tên toà của khu đó, không phải toà + trục.
const TOA_DUOI_SO = new RegExp(`(?<![\\p{L}\\p{N}_])([A-Z]{1,3}\\d{1,2}[.\\-_]\\d{2})(?![\\p{L}\\p{N}.\\-])`, "giu");
// Không phải toà: tháng «T4», quận «Q9», và các chữ của mô tả căn.
const KHONG_PHAI_TOA = /^(?:T|Q|PN|WC|VS|N|M|DT|TR|BR|W|HD|HH)\d/i;
const TOA_RIENG = /(?<![\p{L}])(?:toà|tòa|toa)\s*:?\s*([A-Z]{1,3}\d{1,2}[A-Z]?\d?)(?![\p{L}\p{N}])/giu;
// Mã trông như toà ở phần còn lại của bài: chữ HOA + 1–3 số. Chỉ để biết bài có nhắc toà khác, không đọc thành toà.
const MA_TOA_KHAC = /(?<![\p{L}\p{N}_.\-])[A-Z]{1,3}\d{1,3}(?:[A-Z]\d?)?(?![\p{L}\p{N}])/gu;

/** Toà duy nhất khi so không phân biệt hoa thường, giữ nguyên chữ của lần đầu; không có hoặc nhiều toà thì null. */
const motToa = (ds) => (new Set(ds.map((t) => t.toUpperCase())).size === 1 ? ds[0] : null);

/** Các mã căn trong chữ bài, theo dạng khớp đầu tiên của MA_DANG. */
function maTrongBai(so) {
  for (const re of MA_DANG) {
    const thay = [...so.matchAll(re)].filter((m) => !KHONG_PHAI_TOA.test(m[1]));
    if (thay.length) return thay;
  }
  return [];
}

// ---- Tầng của căn (hồ sơ tang-tren-tin-s03, DV4; bộ đọc lấy từ phần tầng của SV2, audit 02/11 §10) ----
// Số tầng chỉ khi có từ dẫn «tầng», «lầu»: «T<số>» trần đa phần là tháng, thứ, tên toà (đo 11/11: 0/40 bài mẫu là tầng),
// «tang» không dấu dễ là «tăng». Không đọc khi số đứng trước («nhà 5 tầng» là số tầng của nhà), nhiều tầng («tầng 2-3»,
// «tầng 1 và 2»), hay số theo sau là diện tích.
const DUOI_KHONG_PHAI_TANG = "(?![\\d\\p{L}]|[.,]\\d|\\s*(?:m\\b|m2|tầng|tum|và|,\\s*\\d|-\\s*\\d))";
// Số đứng riêng ngay trước «tầng» («nhà 5 tầng 2 mặt») chặn; đuôi mã căn («S1.12.08 tầng 15») thì không.
const TRUOC_TANG = "(?<![\\p{L}]|(?<![\\p{L}\\p{N}.\\-_])\\d{1,2}\\s*)";
const TANG_SO = new RegExp(`${TRUOC_TANG}(?:tầng|lầu)\\s*[:\\-]?\\s*(\\d{1,4})${DUOI_KHONG_PHAI_TANG}`, "iu");
const TANG_SO_BO_CHAN = /(?<![\p{L}]|\d\s*)(?:tầng|lầu)\s*[:-]?\s*(\d{1,4})(?![\d\p{L}])/iu; // chỉ cho ca đột biến
const T_TRAN = /(?<![\p{L}\d])T(\d{1,2})(?![\d/])/u; // chỉ cho ca đột biến
const TANG_DAI = /(?<![\p{L}])(?:tầng\s*(trung\s*cao|trung|cao|thấp|vừa)|(trung)\s*tầng)(?![\p{L}]|\s*(?:cấp|tâm))/iu;

/** Dải tầng về đúng ba mã: «trung cao» ra cao, «vừa» ra trung. */
function maDai(m) {
  const k = (m[1] ?? m[2]).toLowerCase().replace(/\s+/gu, " ");
  if (k === "cao" || k === "trung cao") return FLOOR_BAND.upper;
  return k === "thấp" ? FLOOR_BAND.lower : FLOOR_BAND.middle;
}

/** Tầng trong mã căn: hai chữ số trước trục ở dạng đủ («S1.12.08», «GH3-1203»); mã che tầng thì null. */
function tangTuMa(m) {
  const so = m[0].slice(m[1].length).match(/(\d{2})[.\-_]?\d{2}[A-Z]?$/iu)?.[1];
  return so && Number(so) > 0 ? String(Number(so)) : null;
}

// Bài rổ hàng: từ hai dòng liệt kê (gạch đầu dòng hay số thứ tự) mỗi dòng nêu một loại căn («- 2PN …», «1. Căn hộ 2N1 …») — nhiều
// căn trong một bài, tầng không thuộc riêng tin nào (đo trên mẫu đọc tay 11/11: 5/18 ca lệch là rổ chỉ có một mã căn).
const DONG_CAN = /^[ \t]*(?:[-–•*+✅🔸🔹▪️]|\d{1,2}[.)])[ \t]*.*?(?<![\p{L}\d])(?:\d\s*(?:pn|n\+?|ng)|studio|stu|căn\s*hộ|duplex|penthouse)(?![\p{L}])/gimu;
const laRoHang = (so) => (so.match(DONG_CAN) ?? []).length >= 2;

// GT8 (ro-quang-cao-ngoai-so-tin): nhãn bài S03 TRƯỚC khi gom. Luật xác định (luật 7); ba model audit 10/11 chỉ là thước (AC-2).
// Cụm giá: số + tỷ/triệu, chuẩn hoá về tỷ; «3 tỷ 250» đọc là 3,25 tỷ. Đếm cụm KHÁC nhau.
const KHUON_GIA_BAI = /(\d+(?:[.,]\d+)?)\s*(tỷ|tỉ|ty|triệu|trieu|tr)(?![\p{L}])(?:\s*(\d{1,3})(?!\d)(?!\s*(?:m|tr|triệu|pn|n\b)))?/giu;
function demCumGia(so) {
  const s = new Set();
  for (const m of so.matchAll(KHUON_GIA_BAI)) {
    let v = Number(m[1].replace(",", "."));
    if (!Number.isFinite(v) || v <= 0) continue;
    if (/^t(ỷ|ỉ|y)$/iu.test(m[2])) { if (m[3]) v += Number(m[3]) / 10 ** m[3].length; }
    else v /= 1000;
    s.add(v.toFixed(3));
  }
  return s.size;
}
// Tín hiệu bảng giá quảng cáo (giá khoảng/sàn, quỹ căn chủ đầu tư, chính sách); cần từ hai tín hiệu khác nhau.
const TIN_HIEU_QC = /(chỉ\s*từ|giá\s*từ|chỉ\s*tt|từ\s*\d+(?:[.,]\d+)?\s*(?:tỷ|tỉ)|quỹ\s*căn|chiết\s*khấu|chính\s*sách|booking|cđt|chủ\s*đầu\s*tư|bảng\s*giá)/giu;
// Một căn nhiều giá: giá cũ → mới, giá/m² cạnh tổng giá, cọc, trả trước.
const MOT_CAN_NHIEU_GIA = /(giảm|hạ|còn|chốt|thương\s*lượng|cọc|cắt\s*lỗ|về\s*giá|đã\s*vào)|\/\s*m2|\/\s*m²|tr\s*\/\s*m/iu;
// Bài rao mở đầu bằng «cho thuê / bán / chuyển nhượng»: chữ «khách …» trong thân là lời dặn, không phải bài tìm.
const MO_DAU_RAO = /^[^\p{L}\d]*(?:cho\s*thuê|cần\s*bán|bán|chuyển\s*nhượng)(?![\p{L}])/iu;
const LUAT_NHAN_BAI = {
  "quang-cao": (so) => new Set([...so.matchAll(TIN_HIEU_QC)].map((m) => m[1].replace(/\s+/gu, " "))).size >= 2 && demCumGia(so) >= 2,
  ro: (so) => {
    if (laRoHang(so)) return true;
    const n = demCumGia(so);
    return n >= 3 && !(n <= 5 && MOT_CAN_NHIEU_GIA.test(so));
  },
  tim: (so, chu) => laYeuCau(chu, LUAT_PL44) && !MO_DAU_RAO.test(so.trimStart()),
};

/**
 * Nhãn bài S03 trước khi gom (GT8): `tim` (bên mua, kể cả có chữ «bán/thuê») · `ro` (rổ hàng nhiều căn) · `quang-cao` (bảng giá theo
 * khoảng) · null (rao một căn hay chưa biết). Thứ tự quảng cáo → rổ → tìm. Nhận chữ đọc (`chuDocS03`, NFKC).
 * `_thuTu`, `_boLuat` chỉ để test đột biến (AC-1).
 * @param {string} chu
 * @returns {"tim"|"ro"|"quang-cao"|null}
 */
export function nhanBaiS03(chu, { _thuTu = ["quang-cao", "ro", "tim"], _boLuat = [] } = {}) {
  const so = gatSo(chu ?? "").toLowerCase();
  for (const nhan of _thuTu) {
    if (_boLuat.includes(nhan)) continue;
    if (LUAT_NHAN_BAI[nhan](so, chu ?? "")) return nhan;
  }
  return null;
}

/** Số tầng hợp lệ (1–999, không đệm) hay null. */
const soTang = (s) => (s && /^\d+$/.test(s) && Number(s) >= 1 && Number(s) <= 999 ? String(Number(s)) : null);

/** Tầng đọc từ chữ bài. Bài nhiều mã căn để trống (chờ PL18 tách căn). Có số thì không ghi dải.
 *  @param {string} text
 *  @param {{ _dotBien?: "bo-chan-nhieu-tang"|"doc-T-tran" }} [opts] `_dotBien` chỉ để ca đột biến của test chứng thước đỏ được
 *  @returns {{ floor: string|null, floorBand: "lower"|"middle"|"upper"|null, trich: string|null }} trich: đoạn khớp nguyên văn trong chữ NFC */
export function docTang(text, { _dotBien } = {}) {
  const rong = { floor: null, floorBand: null, trich: null };
  const so = gatSo(text).normalize("NFC");
  const ma = maTrongBai(so);
  if (new Set(ma.map((m) => m[0].toUpperCase())).size > 1 || laRoHang(so)) return rong;
  const mSo = so.match(_dotBien === "bo-chan-nhieu-tang" ? TANG_SO_BO_CHAN : TANG_SO);
  if (mSo) {
    const floor = soTang(mSo[1]);
    return floor ? { floor, floorBand: null, trich: mSo[0] } : rong;
  }
  if (_dotBien === "doc-T-tran") {
    const t = so.match(T_TRAN);
    if (t && soTang(t[1])) return { floor: soTang(t[1]), floorBand: null, trich: t[0] };
  }
  const tangMa = ma.length ? tangTuMa(ma[0]) : null;
  if (tangMa) return { floor: tangMa, floorBand: null, trich: ma[0][0] };
  const dai = so.match(TANG_DAI);
  return dai ? { floor: null, floorBand: maDai(dai), trich: dai[0] } : rong;
}

/** Toà và trục đọc từ chữ bài (AC-8). Bài nhiều mã (thường nhiều căn) để trống trục, chờ PL18; toà chỉ giữ khi mọi mã cùng toà.
 *  @returns {{ block: string|null, unit: string|null }} */
export function docToaTruc(text) {
  const so = gatSo(text);
  const thay = maTrongBai(so);
  const units = [...new Set(thay.map((m) => m[0].toUpperCase()))];
  let unit = thay[0]?.[0] ?? null;
  if (units.length !== 1) unit = null;
  if (thay.length) return { block: motToa(thay.map((m) => m[1])), unit };
  const duoi = [...so.matchAll(TOA_DUOI_SO)].filter((m) => !KHONG_PHAI_TOA.test(m[1])).map((m) => m[1]);
  const conLai = so.replace(TOA_DUOI_SO, " "); // «toà S1.03» là một toà, không đọc lại «S1» ở các bước sau
  const rieng = [...conLai.matchAll(TOA_RIENG)].map((m) => m[1]);
  if (duoi.length || rieng.length) {
    const khac = (conLai.match(MA_TOA_KHAC) ?? []).filter((m) => !KHONG_PHAI_TOA.test(m));
    return { block: motToa([...duoi, ...rieng, ...khac]), unit: null };
  }
  return { block: motToa(maToaCan(text).filter((m) => !KHONG_PHAI_TOA.test(m))), unit: null };
}

// ---- Bước 2: parse ----
// PL43: mặc định là luật CŨ — khoanh luật mới về đúng transform S03 (runTransformZalo và thước truyền LUAT_PL43 tường minh);
// transform-fb (S05), đường đọc ảnh, yeu-cau.mjs gọi không truyền luật nên giữ hành vi trước PL43.
export function parsePost(text, { giaKhongDonVi = true, luat = LUAT_TRUOC_PL43 } = {}) {
  const out = { kind: null, priceVnd: null, pricePerm2Vnd: null, areaM2: null, bedrooms: null, phuong: null, phone: null, phones: null };

  // Số đọc trên chữ đã gạt URL và SĐT (N1); SĐT người đăng đọc từ chữ gốc ở dưới.
  const so = gatSo(text);

  // loại tin: bán vs thuê. KHÔNG return sớm khi thiếu keyword — môi giới ở
  // nhóm "mua bán" thường không lặp chữ "bán", chỉ ghi giá ("Giá: 6.1 tỷ").
  // Transform tự suy kind theo bối cảnh khi cần; parser cứ parse đủ trường.
  // Ý định không vá ở đây (hồ sơ s03-cam-mau-so-lieu: việc của PL5).
  // PL42 AC-3: «cần/tìm thuê dài hạn» là chính câu tìm — không tính là thuê ở đây để luật Yêu cầu của suyLoai được xét.
  if (/cho thuê|(?<!(?:cần|tìm)\s*)thuê dài hạn/iu.test(so)) out.kind = "rent_lt";
  else if (/bán|chính chủ bán|cần tiền bán|bán gấp/i.test(so)) out.kind = "sale";

  // giá: "45tr/m2", "3.2 tỷ", "2tỷ", "15tr/tháng", "12 triệu/th"
  const perm2 = so.match(/(\d[\d.,]*)\s*(?:tr|triệu)\/m[²2]/i);
  if (perm2) out.pricePerm2Vnd = Math.round(parseVnNumber(perm2[1]) * 1e6);
  const dongM2 = so.match(GIA_DONG_M2);
  if (!out.pricePerm2Vnd && dongM2) out.pricePerm2Vnd = parseInt(dongM2[1].replace(/\./g, ""), 10);

  // "2ty450", "3ty2", "2 tỷ 450": phần sau chữ tỷ là phần lẻ (2,45 tỷ) — xét trước dạng tỷ thường, vì "3ty2" khớp cả hai.
  const tyLe = khopGia(luat.giaTyLe ? GIA_TY_LE_PL44 : GIA_TY_LE, so);
  // (?!..) chặn 't' của chữ thường tiếng Việt ("62m2, tổng …") — \b của JS
  // chỉ theo ASCII nên 'tổ' vẫn tạo boundary giả (bench C2 bắt được).
  const ty = khopGia(GIA_TY, so);
  const che = docGiaChe(so);
  if (che != null) out.priceVnd = che;
  else if (tyLe) out.priceVnd = Math.round(parseFloat(`${tyLe[1]}.${tyLe[2]}`) * 1e9);
  else if (ty) out.priceVnd = Math.round(soTy(ty[1]) * 1e9);
  // D (PL43): «1t920» → 1,92 tỷ. Phần lẻ ba chữ số; hai chữ số chỉ khi ngay sau là «btp/bao phí/net/thu về» («5t5» có thể là
  // 5,5 triệu của tin thuê). Phần lẻ một chữ số («1t9 tầng») không đọc.
  if (out.priceVnd == null && luat.giaTLe) {
    const tLe = khopGia(GIA_T_LE, so);
    if (tLe && (tLe[2].length === 3 || SAU_BAN_T_LE.test(so.slice(tLe.index + tLe[0].length)))) {
      out.priceVnd = Math.round(parseFloat(`${tLe[1]}.${tLe[2]}`) * 1e9);
    }
  }

  if (!out.priceVnd && !out.pricePerm2Vnd) {
    // "5tr5", "8tr5": phần sau chữ tr là phần lẻ (5,5 triệu).
    const trLe = khopGia(GIA_TR_LE, so);
    const trLeDoc = luat.giaTrLe ? khopGia(GIA_TR_LE_PL44, so) : trLe; // dòng trên giữ nguyên văn: cam-mau-s03.test đột biến nó
    const trieu = khopGia(GIA_TRIEU_SO, so);
    if (trLeDoc) out.priceVnd = Math.round(parseFloat(`${trLeDoc[1]}.${trLeDoc[2]}`) * 1e6);
    else if (trieu) out.priceVnd = Math.round(parseVnNumber(trieu[1]) * 1e6);
  }

  if (!out.priceVnd && !out.pricePerm2Vnd) {
    // Không đơn vị: "7.000.000" (đủ hai nhóm nghìn) là đồng; "Giá: 4,000" ở tin bán là triệu (4 tỷ), tin thuê để trống.
    const dong = khopGia(GIA_DONG, so);
    const giaTrieu = out.kind === "sale" ? so.match(GIA_NHAN_TRIEU) : null;
    if (dong) out.priceVnd = parseInt(dong[1].replace(/\./g, ""), 10);
    else if (giaTrieu) out.priceVnd = Math.round(parseVnNumber(giaTrieu[1]) * 1e6);
    else if (giaKhongDonVi) out.priceVnd = docGiaKhongDonVi(so, out.kind);
  }

  // diện tích: "65m2", "65m²", "DT 45m". Số đọc được trên chữ gốc giữ nguyên; còn rỗng mới đọc chữ kiểu Unicode rồi nhãn (GC1).
  // Chỉ diện tích đi qua NFKC: đổi giá kéo theo thước giá và gom tin, việc riêng.
  const soKieu = gatSo((text ?? "").normalize("NFKC"));
  out.areaM2 = dienTichCoDonVi(so) ?? dienTichCoDonVi(soKieu) ?? dienTichSauNhan(soKieu);

  // bedrooms: "2PN", "2 phòng ngủ", "2BR"
  const bd = so.match(/(\d+)\s*(?:PN|phòng ngủ|BR)/i);
  const tat = bd ? null : so.match(PN_TAT);
  if (bd) out.bedrooms = parseInt(bd[1]);
  else if (tat) out.bedrooms = parseInt(tat[1]);
  else if (PN_CONG.test(so)) out.bedrooms = parseInt(so.match(PN_CONG)[1]);
  else if (STUDIO.test(so)) out.bedrooms = 0;

  // SĐT người đăng (nằm sẵn trong text tin rao — nguồn contact chính của P1)
  out.phones = extractPhones(text);
  out.phone = out.phones[0] ?? null;
  out.ma = maToaCan(text);
  Object.assign(out, docToaTruc(text));
  const tang = docTang(text);
  out.floor = tang.floor;
  out.floorBand = tang.floorBand;
  out.trichTang = tang.trich;

  // sanitize: regex "tổng thể" có thể vớ chuỗi lạ → NaN; NaN vô hại hoá
  // thành null để transform bỏ qua thay vì gãy INSERT bigint.
  for (const k of ["priceVnd", "pricePerm2Vnd", "areaM2", "bedrooms"]) {
    if (!Number.isFinite(out[k])) out[k] = null;
  }

  // phường: match tên phường từ text (danh sách sẽ load từ DB)
  out._phuongCandidates = [];
  return out;
}

// ---- Bước 2b: suy loại tin khi chữ bài không ghi «bán/cho thuê» (s03-nhan-loai-tin-rong, RM1) ----
// Mạnh 31/10: nhóm S03 đã tham gia đều là mua bán và cho thuê — bài mặc định là tin rao theo bối cảnh nhóm. Luật xác
// định (luật 7), chỉ chạy khi parsePost để kind rỗng: bài đã có loại không bao giờ đổi. Thứ tự quyết: Yêu cầu → cửa vào
// (giá + dấu hiệu BĐS) → đơn vị giá thuê → tín hiệu bán → mục đích nhóm. Model thay luật này qua KC1/PL5 khi tập nhãn
// vàng xác nhận; luật ở lại làm dự phòng.

/** Nguồn suy loại, theo thứ tự đếm của dòng log. Nguồn «gia-tu-1-ty» (PL43 phần C) không nằm trong danh sách cố định này
 *  (SLT-AC-8 ghim đúng bảy khoá): `demNguonLoai` vẫn đếm nó thành khoá thêm khi có bài đi qua. */
export const NGUON_LOAI = Object.freeze(["chu-bai", "tin-hieu-chu", "don-vi-gia", "the-nhom", "boi-canh-nhom", "yeu-cau", "bo"]);

// Yêu cầu (listing_intent = inquiry, CONTEXT.md): bên mua — «cần mua/thuê/tìm», «tìm mua/thuê/căn/nhà», «khách … xem/tìm/cần»
// trong cùng câu ngắn, «anh chị/ai có căn (gửi)». «Có khách cọc», «đã có khách» là tin rao (không có động từ tìm/xem/cần).
const YEU_CAU_GOC = String.raw`cần\s+(?:mua|thuê|tìm)|tìm\s+(?:mua|thuê|căn|nhà|phòng)|kh[aá]c?h\b[^.!?\n]{0,30}?\b(?:xem|tìm|cần)\b|(?:anh|a)\s*(?:\/\s*)?(?:chị|c)\s+(?:nào\s+)?có\s+căn|ai\s+có\s+căn|có\s+căn\s+gửi`;
// PL42 (yeu-cau-khong-thanh-tin-thue): câu tìm viết tắt — tám mẫu «giữ» của bảng phủ ca trong
// docs/superpowers/specs/2026-11-26-yeu-cau-khong-thanh-tin-thue-design.md. KHÔNG thêm «khách thuê/mua»: bảng phủ ca đếm
// 230 bài nhãn offer khớp («khách thuê cọc…» là tin rao). Viết tắt «N n» kết bằng lookahead chữ có dấu như DAU_HIEU_BDS.
// «tìm» nhận cả dạng không dấu «tim» (cùng hàng «tim thue/mua» của bảng), «studio» nhận cả «stu».
// Loại trừ hẹp (AC-2): «tìm gấp khách…», «em tìm khách…», «em tìm người thuê…» là câu môi giới tìm khách cho căn của mình.
const PN_YC = String.raw`\d+\s*(?:pn|phòng\s*ngủ|wc|n\s*\+?\s*\d?(?![a-zà-ỹđ]))`;
const KHONG_DINH_CHU = String.raw`(?<![\p{L}])`;
const TIM = String.raw`${KHONG_DINH_CHU}t[iì]m`;
const YEU_CAU_PL42 = [
  String.raw`${TIM}\s+(?:gấp\s+)?(?:thu[eê]\s+)?${PN_YC}`, // «tìm (gấp/thuê) + N pn/n/wc»
  String.raw`${TIM}\s+(?:gấp\s+)?stu(?:dio)?s?(?![\p{L}])`, // «tìm (gấp) studio»
  String.raw`${TIM}\s+gấp(?!\s+(?:kh[aá]ch|người))`, // «tìm gấp», trừ «tìm gấp khách thuê» của môi giới
  String.raw`${KHONG_DINH_CHU}tim\s+(?:thu[eê]|mua)(?![\p{L}])`, // «tim thue/mua» không dấu
  String.raw`cần\s+(?:gấp\s+)?(?:studio|${PN_YC})`, // «cần + studio/N pn»
  // Câu xin gửi căn: «ac/ace/anh chị/a c/ai (nào) có (thì) (căn) gửi/nhắn/ib/inbox (cho) em/e». «ac có khách gửi em» (môi
  // giới xin khách) không khớp: sau «có» chỉ nhận «thì», «căn».
  String.raw`${KHONG_DINH_CHU}(?:ace|ac|anh\s*(?:\/\s*)?chị|a\s*(?:\/\s*)?c|ai)\s+(?:nào\s+)?có\s+(?:thì\s+)?(?:căn\s+)?(?:gửi|nhắn|ib|inbox)\s+(?:cho\s+)?(?:em|e)(?![\p{L}])`,
  // «khách e/em cọc hụt/chốt hụt» — «khách e chốt căn này rồi, còn 1 căn…» là tin rao, không khớp.
  String.raw`kh[aá]ch\s+(?:e|em)\s+(?:cọc|chốt)\s+hụt`,
  // «em/mình/e (đang) (cần) tìm», trừ «… tìm (gấp/được) khách/người (thuê)» của môi giới.
  String.raw`${KHONG_DINH_CHU}(?:em|mình|e)\s+(?:đang\s+)?(?:cần\s+)?tìm(?![\p{L}])(?!\s+(?:gấp\s+|được\s+)?(?:kh[aá]ch|người))`,
];
/** Luật Yêu cầu trước PL43 — chỉ để test và thước tiêm luật cũ (`luat.pl43 = LUAT_TRUOC_PL43`). */
const YEU_CAU_TRUOC_PL43 = new RegExp(`(?:${[YEU_CAU_GOC, ...YEU_CAU_PL42].join("|")})`, "iu");

// ---- PL43 (s03-thu-lai-tin-roi-oan): bài có chữ mà regex bỏ sót. Bảng phủ ca và số đo từng phần:
// docs/superpowers/specs/2026-11-28-s03-thu-lai-tin-roi-oan-design.md. Sáu phần bật riêng để test và thước tiêm luật cũ.
// Luật bất biến của hàng: dạng chữ nào mới nhận làm dấu hiệu BĐS (A) thì câu tìm viết bằng dạng ấy vẫn là Yêu cầu (F).
export const LUAT_PL43 = Object.freeze({ dauHieu: true, dienTich: true, tuMotTy: true, giaTLe: true, yeuCauCap: true, khauHieu: true });
export const LUAT_TRUOC_PL43 = Object.freeze({ dauHieu: false, dienTich: false, tuMotTy: false, giaTLe: false, yeuCauCap: false, khauHieu: false });
// PL44 (s03-loc-gia-thue-sai): luật S03 hiện hành = PL43 + bốn phần, bật riêng (cờ vắng = tắt, nên LUAT_PL43 là luật PL43 làm gốc).
// Bảng phủ ca: docs/superpowers/specs/2026-11-28-s03-loc-gia-thue-sai-design.md.
export const LUAT_PL44 = Object.freeze({ ...LUAT_PL43, giaTrLe: true, giaTyLe: true, thueTren100: true, khachNuNam: true });

// F: «ngủ» trong dạng số phòng, «kiếm» như «tìm», «cần stu», «ai/ac có stu|N pn».
const PN_YC_PL43 = String.raw`\d+\s*(?:pn|phòng\s*ngủ|ngủ|wc|n\s*\+?\s*\d?(?![a-zà-ỹđ]))`;
const TIM_PL43 = String.raw`${KHONG_DINH_CHU}(?:t[iì]m|kiếm)`;
const YEU_CAU_CAP = [
  String.raw`${TIM_PL43}\s+(?:gấp\s+)?(?:thu[eê]\s+)?${PN_YC_PL43}`,
  String.raw`${TIM_PL43}\s+(?:gấp\s+)?stu(?:dio)?s?(?![\p{L}])`,
  String.raw`cần\s+(?:gấp\s+)?(?:stu(?:dio)?s?(?![\p{L}])|${PN_YC_PL43})`,
  String.raw`${KHONG_DINH_CHU}(?:ai|ac|ace)\s+(?:nào\s+)?có\s+(?:căn\s+)?(?:stu(?:dio)?s?(?![\p{L}])|${PN_YC_PL43})`,
  // S4 r1 (mẫu AC-6: 3/20 tin ngẫu nhiên là câu tìm lọt): cụm xin hàng của người tìm. Đo trên DB máy thu 28/11, mọi bài bị
  // kéo về Yêu cầu: 0 nhãn offer (hai «offer» của «em cần gấp» là chính câu tìm, model gán sai).
  String.raw`${KHONG_DINH_CHU}(?:ace|ac|ai|anh\s*chị|a\s*c)\s+(?:nào\s+)?có\s+(?:hàng|căn)\s+(?:thì\s+)?(?:gửi|gởi|nhắn|ib|inbox)(?:\s+(?:gấp|cho))?\s+(?:em|e)(?![\p{L}])`,
  String.raw`${KHONG_DINH_CHU}(?:ace|ac)\s+có\s+hàng\s+(?:ib|inbox|gửi|gởi)\s+gấp`,
  String.raw`${KHONG_DINH_CHU}cần\s+nguồn(?![\p{L}])`,
  String.raw`${KHONG_DINH_CHU}có\s+gửi\s+căn(?![\p{L}])`,
  String.raw`${KHONG_DINH_CHU}ai\s+nắm\s+(?:chủ|căn)`,
  String.raw`${TIM_PL43}\s+\d+(?:\s*-\s*\d+)?\s*m(?![\p{L}\d²2])`,
  String.raw`${KHONG_DINH_CHU}(?:em|e|mình)\s+cần\s+gấp(?![\p{L}])`,
  // S4 r3 (vòng 4, Mạnh «Cho chấm thêm»): động từ tìm + (tối đa một chữ chen, như mã toà «BE5») + mọi dạng A nhận thêm, kể cả
  // diện tích trần — «Tìm BE5 Stu…», «Cần 55m…», «Ai có BE5 Stu…». Chữ chen không được là «bán/cho/chuyển/sang/pass/nhượng/khách/
  // người» (môi giới tìm khách). Đo DB máy thu 28/11: kéo 4 bài, 0 nhãn offer.
  String.raw`${KHONG_DINH_CHU}(?:t[iì]m|kiếm|cần|(?:ai|ac|ace)\s+(?:nào\s+)?có)\s+(?:gấp\s+|thu[eê]\s+|mua\s+|căn\s+)?(?:(?!(?:bán|cho|chuyển|sang|pass|nhượng|kh[aá]ch|kh|người)(?![\p{L}]))[\p{L}\p{N}]{1,6}\s+)?(?:stu(?:dio)?s?(?![\p{L}])|${PN_YC_PL43}|\d+(?:[.,]\d+)?\s*m(?![\p{L}\d²2]))`,
  // S4 r2: «khách kiếm/kiêm stu», «Khách em tài chính … muốn mua 1 ngủ» (đo 28/11: 0 nhãn offer).
  String.raw`${KHONG_DINH_CHU}kh[aá]ch\s+(?:kiếm|kiêm)(?![\p{L}])`,
  String.raw`${KHONG_DINH_CHU}kh[aá]ch\s+(?:e|em|mình)(?![\p{L}])[^.!?\n]{0,40}?(?:muốn|cần)\s+(?:mua|thuê)(?![\p{L}])`,
];
// G: khẩu hiệu môi giới «Tìm nhà không khó – có em lo», «Tìm căn khó có em lo» không phải câu tìm (đo 20 offer · 0 inquiry).
const YEU_CAU_GOC_PL43 = YEU_CAU_GOC.replace(String.raw`tìm\s+(?:mua|thuê|căn|nhà|phòng)`, String.raw`tìm\s+(?:mua|thuê|căn|nhà|phòng)(?!\s*(?:không\s*khó|khó))`);
// P4 (PL44): «khách 1 nữ ở 1pn+ …», «KH 1 nữ 1/12 in Stu» là câu tìm. Đứng sau «nhận/ưu tiên/cho/đón/chỉ» thì là điều kiện của
// tin rao («Sẵn stu … nhận khách 1 nữ đi làm») — không khớp. Đo DB máy thu 28/11: 18 bài, 0 nhãn offer.
const YEU_CAU_KHACH = String.raw`(?<![\p{L}])(?<!(?:nhận|ưu\s*tiên|cho|đón|chỉ)\s+)(?:kh|khách)\s+\d+\s+(?:nữ|nam)(?![\p{L}])`;
const dungYeuCau = (cap, khauHieu, khach = false) =>
  new RegExp(`(?:${[khauHieu ? YEU_CAU_GOC_PL43 : YEU_CAU_GOC, ...YEU_CAU_PL42, ...(cap ? YEU_CAU_CAP : []), ...(khach ? [YEU_CAU_KHACH] : [])].join("|")})`, "iu");
const YEU_CAU_THEO = new Map([true, false].flatMap((c) => [true, false].flatMap((k) => [true, false].map((h) => [`${c}|${k}|${h}`, dungYeuCau(c, k, h)]))));
/** Biểu thức Yêu cầu theo luật PL43/PL44 đang bật. */
const yeuCauCua = (p43) => YEU_CAU_THEO.get(`${!!p43.yeuCauCap}|${!!p43.khauHieu}|${!!p43.khachNuNam}`);
const YEU_CAU = yeuCauCua(LUAT_PL44);
const YEU_CAU_MAC_DINH = YEU_CAU;
// Viết tắt «<số>n» (2n, 2n1wc) kết bằng lookahead chữ có dấu, không \b — \b của JS chỉ hiểu ASCII nên «1 năm», «3 nữ»
// từng khớp (s03-cho-vay-khong-phai-bds).
const NHANH_N = String.raw`\d+\s*n\s*\+?\s*\d?(?![a-zà-ỹđ])`; // dùng chung cho hai biểu thức dưới (đột biến CV-AC cắn cả hai)
const LOAI_CAN = String.raw`\d+(?:[.,]\d+)?\s*m[²2]|căn\s*hộ|chung\s*cư|\bccmn\b|shophouse|biệt\s*thự|liền\s*kề|nhà\s*phố|\bduplex\b|penthouse`;
const DAU_HIEU_BDS = new RegExp(String.raw`(?:\d+\s*(?:pn|phòng\s*ngủ|wc|vs)\b|${NHANH_N}|\bstudio\b|${LOAI_CAN})`, "iu");
// A (PL43): cùng luật nhưng kết bằng lookahead chữ có dấu thay \b — «2PN2w», «2pn2wc», «2 phòng ngủ +» từng trượt; thêm «N ngủ»
// và «stu/studio» đứng riêng («Stuff», «studious» không khớp).
const DAU_HIEU_BDS_PL43 = new RegExp(String.raw`(?:\d+\s*(?:pn|phòng\s*ngủ|ngủ|wc|vs)(?![a-zà-ỹđ])|${NHANH_N}|(?<![\p{L}])stu(?:dio)?s?(?![\p{L}])|${LOAI_CAN})`, "iu");
const dauHieuCua = (p43) => (p43.dauHieu ? DAU_HIEU_BDS_PL43 : DAU_HIEU_BDS);
// Tín hiệu bán: giá đơn vị tỷ, «thu về», «cắt lỗ», «hạ giá», «giá tốt», «chuyển nhượng», «bao thuế phí»/«BTP», «sổ hồng/đỏ».
// KHÔNG «CN» trần — trong bài S03 «CN» hay là «chủ nhật» («xem nhà T7-CN»).
const CO_TY = /\d(?:[\d.,]*\d)?\s*t(?:ỷ|y)(?![a-zà-ỹ])/iu;
const TIN_HIEU_BAN = /(?:thu\s*về|cắt\s*lỗ|hạ\s*giá|giá\s*tốt|chuyển\s*nh[ưư][ợơ]ng|bao\s*thuế|\bbtp\b|sổ\s*(?:hồng|đỏ))/iu;
// «tháng» chỉ tính khi đi liền sau giá triệu («14tr tháng», «10 triệu/tháng») — «bàn giao tháng 12» không phải thuê.
const DON_VI_THUE = /(?:\/\s*th(?:áng)?\b|\d\s*(?:tr|triệu)\s*(?:một|mỗi|1)?\s*tháng\b|\bpass\b)/iu;
const GIA_TRIEU = /\d\s*(?:tr|triệu)(?!\s*\/\s*m)/iu;
const TEN_BAN = /(?:chuyển\s*nh[ưư][ợơ]ng|\bbán\b|giỏ\s*hàng|quỹ|giá\s*đáy)/iu;
const TEN_THUE = /cho\s*thuê/iu;
const NHOM_TOI_THIEU = 20;
const NHOM_TI_LE = 0.85;
/** Sàn giá bán suy loại (AC-9): bài suy ra bán mà giá dưới 300 triệu (vd «5.000.000» trong nhóm bán) giữ rỗng. */
const GIA_BAN_SAN = 3e8;

/** Bài là Yêu cầu (bên mua). */
export function laYeuCau(text, luat = LUAT_TRUOC_PL43) {
  return yeuCauCua(luat).test(gatSo(text ?? ""));
}

/** Bài có dấu hiệu BĐS (số phòng, diện tích, loại căn). */
export function coDauHieuBds(text, luat = LUAT_TRUOC_PL43) {
  return dauHieuCua(luat).test(gatSo(text ?? ""));
}

/** Mục đích nhóm theo tên: chỉ bán («chuyển nhượng», «giỏ hàng»…) hay chỉ thuê («cho thuê»); lẫn hoặc không rõ → null. */
export function mucDichTheoTen(ten) {
  if (!ten) return null;
  const ban = TEN_BAN.test(ten), thue = TEN_THUE.test(ten);
  return ban && !thue ? KIND.sale : thue && !ban ? KIND.rent_lt : null;
}

/** Bài mang khoá nhóm đã chuẩn hoá: mọi phép gom theo nhóm đọc khoá này, một nhóm đăng ký hai dạng khoá không bị chia đôi. */
const veKhoaNhom = (p, khoaNhom) => (p.conversation_id == null ? p : { ...p, conversation_id: khoaNhom(p.conversation_id) });

/**
 * Mục đích từng nhóm (khoá conversation_id): theo tên, rồi theo tỉ lệ loại chữ bài trên mọi bài của lượt (lượt nạp lại
 * toàn bộ stg nên là lịch sử nhóm) — ≥ 20 bài chữ bài và ≥ 85% một loại; còn lại «ca-hai».
 * @param {{ conversation_id: string|null, group_name?: string|null, kind: string|null }[]} bai kind = kết quả parsePost
 * @returns {Map<string, KIND.sale|KIND.rent_lt|"ca-hai">}
 */
export function mucDichNhom(bai) {
  const dem = new Map();
  for (const b of bai) {
    const k = b.conversation_id;
    if (!k) continue; // Bài không có khoá không thuộc nhóm nào, như loaiHinhNhom.
    const e = dem.get(k) ?? { ten: b.group_name ?? null, sale: 0, rent_lt: 0 };
    if (!e.ten && b.group_name) e.ten = b.group_name;
    if (b.kind === KIND.sale || b.kind === KIND.rent_lt) e[b.kind]++;
    dem.set(k, e);
  }
  const out = new Map();
  for (const [k, e] of dem) {
    const theoTen = mucDichTheoTen(e.ten);
    if (theoTen) { out.set(k, theoTen); continue; }
    const tong = e.sale + e.rent_lt;
    if (tong >= NHOM_TOI_THIEU && e.sale / tong >= NHOM_TI_LE) out.set(k, KIND.sale);
    else if (tong >= NHOM_TOI_THIEU && e.rent_lt / tong >= NHOM_TI_LE) out.set(k, KIND.rent_lt);
    else out.set(k, "ca-hai");
  }
  return out;
}

/**
 * Suy loại một bài. Bài parsePost đã có kind → giữ nguyên (nguồn chu-bai). Bài bán mà giá không đơn vị («Giá: 4,000 thu về»)
 * thì điền giá theo triệu như parsePost làm cho bài có chữ «bán».
 * @param {ReturnType<typeof parsePost>} pr  (bị sửa priceVnd trong ca giá không đơn vị)
 * @param {string} text
 * @param {KIND.sale|KIND.rent_lt|"ca-hai"|undefined} mucDich
 * @param {KIND.sale|KIND.rent_lt|null} [mucDichThe] ô bán/thuê của thẻ địa chỉ nhóm ĐÃ DUYỆT (TG2), đã được bộ đọc
 *   thẻ ánh xạ từ ban/thue/ca_hai sang sale/rent_lt/null — suyLoai không tự ánh xạ.
 * @param {{ yeuCau?: RegExp }} [luat] `yeuCau` thay biểu thức Yêu cầu CHỈ cho thước PL42 AC-4 (pha luật cũ); đường chạy thật
 *   luôn dùng YEU_CAU của mô-đun.
 * @returns {{ kind: KIND.sale|KIND.rent_lt|null, nguon: string }}
 */
export function suyLoai(pr, text, mucDich, mucDichThe = null, luat = {}) {
  if (pr.kind) return { kind: pr.kind, nguon: "chu-bai" };
  const so = gatSo(text ?? "");
  // Tên trùng hằng mô-đun có chủ ý: dòng xét Yêu cầu ngay dưới là chỗ đột biến nguyên văn của transform-zalo-loai-tin.test.mjs.
  const p43 = luat.pl43 ?? LUAT_PL44;
  const YEU_CAU = luat.yeuCau ?? (luat.pl43 ? yeuCauCua(p43) : YEU_CAU_MAC_DINH);
  if (YEU_CAU.test(so)) return { kind: null, nguon: "yeu-cau" };
  const giaKhongDonVi = pr.priceVnd == null && pr.pricePerm2Vnd == null ? so.match(GIA_NHAN_TRIEU) : null;
  const coGia = pr.priceVnd != null || pr.pricePerm2Vnd != null || giaKhongDonVi != null;
  // B (PL43): diện tích đã đọc (15–500 m², không sau chữ bề ngang) đi cùng giá cũng là dấu hiệu BĐS.
  if (!coGia || !(dauHieuCua(p43).test(so) || (p43.dienTich && pr.areaM2 != null))) return { kind: null, nguon: "bo" };
  const coTy = CO_TY.test(so);
  const giaThue = pr.priceVnd != null && pr.priceVnd < 1e9 && pr.pricePerm2Vnd == null && !coTy && GIA_TRIEU.test(so);
  // Giá theo m² hay giá từ 1 tỷ không bao giờ là thuê (AC-2), dù chữ có «/tháng» hay «pass».
  const giaCoTheThue = pr.pricePerm2Vnd == null && (pr.priceVnd == null || pr.priceVnd < 1e9) && !coTy;
  if (giaThue || (DON_VI_THUE.test(so) && giaCoTheThue)) return { kind: KIND.rent_lt, nguon: "don-vi-gia" };
  if (coTy || TIN_HIEU_BAN.test(so)) {
    if (pr.priceVnd == null && giaKhongDonVi) pr.priceVnd = Math.round(parseVnNumber(giaKhongDonVi[1]) * 1e6);
    if (pr.priceVnd != null && pr.priceVnd < GIA_BAN_SAN) return { kind: null, nguon: "bo" };
    return { kind: KIND.sale, nguon: "tin-hieu-chu" };
  }
  // TG2 (dong-dau-dia-chi-luc-nap, AC-11): ô bán/thuê của thẻ nhóm chen TRƯỚC bối cảnh nhóm nhưng KHÔNG thay nó —
  // trượt cửa giá thì rơi xuống nhánh dưới, nên độ phủ `kind` chỉ giữ nguyên hoặc tăng. Nhánh này không đụng `pr`
  // khi nó còn có thể rơi xuống: nhánh dưới sửa pr.priceVnd theo luật của chính nó.
  if (mucDichThe === KIND.sale || mucDichThe === KIND.rent_lt) {
    // Thẻ THUÊ cần một giá đã đọc được thật. Bài mà bằng chứng giá duy nhất là dạng giá BÁN (giá không đơn vị,
    // «giá 2.900») thì để nhánh dưới xử: chỉ đường bán mới diễn giải dạng ấy, nên cướp bài là tin mất luôn giá
    // (đo 17/11 trên 153.410 bài: 12 bài). Mất giá không rơi vào thước nào của AC-11 vì `kind` vẫn còn.
    if (mucDichThe === KIND.rent_lt && giaCoTheThue && pr.priceVnd != null) return { kind: KIND.rent_lt, nguon: "the-nhom" };
    if (mucDichThe === KIND.sale) {
      const giaBan = pr.priceVnd ?? (giaKhongDonVi ? Math.round(parseVnNumber(giaKhongDonVi[1]) * 1e6) : null);
      if (giaBan == null || giaBan >= GIA_BAN_SAN) {
        if (pr.priceVnd == null) pr.priceVnd = giaBan; // điền giá y như nhánh dưới vẫn điền cho bài bán
        return { kind: KIND.sale, nguon: "the-nhom" };
      }
    }
  }
  if (mucDich === KIND.sale || mucDich === KIND.rent_lt) {
    if (mucDich === KIND.sale && pr.priceVnd == null && giaKhongDonVi) pr.priceVnd = Math.round(parseVnNumber(giaKhongDonVi[1]) * 1e6);
    if (mucDich === KIND.sale && pr.priceVnd != null && pr.priceVnd < GIA_BAN_SAN) return { kind: null, nguon: "bo" };
    if (mucDich === KIND.rent_lt && !giaCoTheThue) return { kind: null, nguon: "bo" };
    return { kind: mucDich, nguon: "boi-canh-nhom" };
  }
  // C (PL43, Mạnh «Theo khuyến nghị cả ba» 27/11): nhóm đăng cả bán lẫn thuê, không chữ «bán», không tín hiệu bán, mà giá đã
  // đọc từ 1 tỷ (không phải giá/m²) — giá từ 1 tỷ không bao giờ là thuê, nên bài ấy là bán. Nhánh cuối, nguồn riêng để đếm; thẻ
  // nhóm THUÊ đã duyệt thì không áp.
  if (p43.tuMotTy && pr.priceVnd != null && pr.priceVnd >= 1e9 && pr.pricePerm2Vnd == null && mucDichThe !== KIND.rent_lt) {
    return { kind: KIND.sale, nguon: "gia-tu-1-ty" };
  }
  return { kind: null, nguon: "bo" };
}

/** Đếm số bài theo nguồn suy loại — đủ mọi khoá của NGUON_LOAI (khoá vắng = 0). */
export function demNguonLoai(nguon) {
  const out = Object.fromEntries(NGUON_LOAI.map((k) => [k, 0]));
  for (const n of nguon) out[n] = (out[n] ?? 0) + 1;
  return out;
}

/**
 * Tầng loại tin của từng bài cho lát nhãn `s03-loai-tin` (AC-10): `chu-bai` — parsePost đã gán loại; `moi-nhan` — suy
 * loại mới nhận; `van-bo` — vẫn không loại (kể cả Yêu cầu). Tính bằng chính parsePost + suyLoai của lượt transform.
 * @param {{ post_id: string, text: string, conversation_id?: string|null, group_name?: string|null }[]} posts
 * @returns {Map<string, "chu-bai"|"moi-nhan"|"van-bo">}
 */
export function tangLoai(posts, { parse = (t) => parsePost(t, { luat: LUAT_PL44 }), khoaNhom = khoaNhomThat, chuDoc = chuDocS03 } = {}) {
  // PL46: cùng chữ đọc NFKC với runTransformZalo — bài chữ kiểu mà transform tự đọc ra loại là «chu-bai», không phải «moi-nhan».
  const docBai = posts.map((p) => { const chu = chuDoc(p.text); return { p: veKhoaNhom(p, khoaNhom), chu, pr: parse(chu) }; });
  const mucDich = mucDichNhom(docBai.map(({ p, pr }) => ({ conversation_id: p.conversation_id, group_name: p.group_name, kind: pr.kind })));
  const out = new Map();
  for (const { p, pr, chu } of docBai) {
    if (pr.kind) { out.set(p.post_id, "chu-bai"); continue; }
    out.set(p.post_id, suyLoai(pr, chu, mucDich.get(p.conversation_id ?? "")).kind ? "moi-nhan" : "van-bo");
  }
  return out;
}

/** Match phường: tên phường xuất hiện trong text. Chọn ứng viên khớp DÀI
 *  NHẤT (không phải đầu tiên) — tránh "Láng" nuốt "Láng Thượng"; thử cả tên
 *  bỏ prefix vì tin rao chỉ ghi tên trần. Normalize NFC hai phía — tên OSM
 *  trong DB trộn NFC/NFD khiến includes() thất bại byte-wise. Slug/tên rỗng
 *  và bare chỉ toàn số/chữ ngược (vd "3" của "Quận 3") skip. */
export function matchPhuong(text, phuongSlugs) {
  const textLower = text.normalize("NFC").toLowerCase();
  let best = null;
  let bestLen = 0;
  for (const [slug, name] of phuongSlugs) {
    if (!slug || !name) continue;
    const variants = [
      name,
      slug.replace(/-/g, " "),
      name.replace(/^(Quận|Huyện|Phường|Thị xã|Thị trấn|Xã)\s+/i, ""),
    ].map((v) => v.normalize("NFC").toLowerCase());
    for (const v of variants) {
      if (v.length < 2 || /^[\d\s]+$/.test(v)) continue;
      if (textLower.includes(v) && v.length > bestLen) {
        best = { slug, name };
        bestLen = v.length;
      }
    }
  }
  return best;
}

const HUONG_GHEP = /^(?:đông|tây)\s*(?:nam|bắc)$/u;

/**
 * Phường theo thị trường (N1): khớp dài nhất như matchPhuong trên danh sách phường của nhiều thị trường; khớp dài nhất
 * rơi vào hai thị trường (tên trùng giữa Hà Nội và TP.HCM) thì không đoán — trả null.
 * @param {string} text
 * @param {{ id: string, name: string, market: string }[]} entries
 * @returns {{ id: string, slug: string, market: string } | null}
 */
export function matchPhuongThiTruong(text, entries) {
  const textLower = text.normalize("NFC").toLowerCase();
  // AC-3: tên phường trùng hướng («Tây Nam») chỉ khớp khi gọi đích danh; không thì là hướng nhà.
  const tenHuongHopLe = (v, chu) => !HUONG_GHEP.test(v) || new RegExp(`(?<![\\p{L}])(?:phường|p\\.|p|xã)\\s*${v}(?![\\p{L}])`, "u").test(chu);
  let best = null;
  let bestLen = 0;
  let tranh = false;
  for (const e of entries) {
    const slug = e.id.slice(e.market.length + 1);
    const variants = [e.name, slug.replace(/-/g, " "), e.name.replace(/^(Quận|Huyện|Phường|Thị xã|Thị trấn|Xã)\s+/i, "")]
      .map((v) => v.normalize("NFC").toLowerCase());
    let len = 0;
    for (const v of variants) {
      if (v.length < 2 || /^[\d\s]+$/.test(v)) continue;
      if (!tenHuongHopLe(v, textLower)) continue;
      if (textLower.includes(v) && v.length > len) len = v.length;
    }
    if (len === 0) continue;
    if (len > bestLen) { best = { id: e.id, slug, market: e.market }; bestLen = len; tranh = false; }
    else if (len === bestLen && best && best.market !== e.market) tranh = true;
  }
  return tranh ? null : best;
}

/**
 * Phường của một bài S03 (PX1): tên hiện hành trên danh sách của tập thị trường (nhóm khai → thị trường đã khai; chưa
 * khai → thị trường có phường OSM, không mở ra 34 tỉnh — Hỏi-2); không khớp thì tên xã cũ an toàn, chỉ khi bài gọi đích
 * danh «phường/xã/P. <tên cũ>» (Hỏi-3); hai thị trường ra hai xã khác nhau → không đoán.
 * @param {string} text
 * @param {string[]|null|undefined} khai thị trường nhóm khai
 * @param {{ entries: (m: string[]) => { id: string, name: string, market: string }[], moiThiTruong: string[], biDanhCua: Map<string, Map<string, string>> }} o
 * @returns {{ ph: { id: string, slug: string, market: string } | null, cach: "ten"|"bi-danh"|null }}
 */
export function ganPhuongS03(text, khai, { entries, moiThiTruong, biDanhCua }) {
  const tap = khai?.length ? khai : moiThiTruong;
  const ph = matchPhuongThiTruong(text, entries(tap));
  if (ph) return { ph, cach: "ten" };
  let thay = null;
  for (const m of tap) {
    const id = matchXaCuCoTienTo(text, biDanhCua?.get(m));
    if (!id) continue;
    if (thay && thay.id !== id) return { ph: null, cach: null };
    thay = { id, slug: id.slice(m.length + 1), market: m };
  }
  return thay ? { ph: thay, cach: "bi-danh" } : { ph: null, cach: null };
}

/**
 * Khu vực của một bài (hồ sơ s03-len-cong). Khớp phường thì lấy phường. Không khớp mà nhóm khai đúng một thị trường có trong `areas`:
 * mã thị trường, `phuong` trống nên confidence không lên high. Chưa khai hay khai nhiều: trống.
 * @param {{ khai?: string[]|null, ph?: { id: string, slug: string }|null, maCoThat: Set<string> }} v
 * @returns {{ areaId: string|null, phuong: string|null }}
 */
export function ganKhuVuc({ khai, ph, maCoThat }) {
  if (ph) return { areaId: ph.id, phuong: ph.slug };
  if (khai?.length === 1 && maCoThat.has(khai[0])) return { areaId: khai[0], phuong: null };
  return { areaId: null, phuong: null };
}

/** Độ tin cậy của tin: sống ở lib/lich-su-gia.mjs (GT6, bộ dựng giá tin dùng chung); xuất lại để bên đọc cũ không đổi. */
export { mucTinCay };

/**
 * Gộp khu vực khi một tin có thêm bài. Tin có phường giữ nguyên (khoá gom đã chứa phường). Tin chỉ cấp thị trường: nhận mã đầu tiên có,
 * hai bài khai hai thị trường thì về trống vì không biết tin thuộc đâu.
 * @param {{ areaId: string|null, phuongRaw: string|null, xungKhuVuc?: boolean }} o bị sửa
 * @param {string|null} areaId
 */
export function gopKhuVuc(o, areaId) {
  if (o.phuongRaw || !areaId || o.xungKhuVuc) return;
  if (o.areaId === null) o.areaId = areaId;
  else if (o.areaId !== areaId) { o.areaId = null; o.xungKhuVuc = true; }
}

const LOAI_CAN_HO = /(căn hộ|chung cư|chcc|studio)/iu;
const LOAI_NHA = /(biệt thự|liền kề|shophouse|nhà phố|nhà mặt|nhà riêng)/iu;
export const LOAI_HINH_VERSION = "transform-zalo@sl1";

/** Loại hình nói rõ trong chữ bài; nói cả hai loại hay chỉ «PN», «căn» thì không nhận. */
export function docLoaiHinh(text) {
  const chu = (text ?? "").normalize("NFC");
  const ch = LOAI_CAN_HO.test(chu), nh = LOAI_NHA.test(chu);
  return ch && !nh ? PROPERTY_TYPE.apartment : nh && !ch ? PROPERTY_TYPE.house : null;
}

/**
 * Loại hình của nhóm theo bài nói rõ loại: ≥ 20 bài và ≥ 85% một loại, cùng ngưỡng với mucDichNhom. Bài không có nhóm không tính.
 * @param {{ conversation_id: string|null, loai: string|null }[]} bai
 * @returns {Map<string, string>}
 */
export function loaiHinhNhom(bai) {
  const dem = new Map();
  for (const { conversation_id: k, loai } of bai) {
    if (!k || !loai) continue;
    const e = dem.get(k) ?? new Map();
    e.set(loai, (e.get(loai) ?? 0) + 1);
    dem.set(k, e);
  }
  const out = new Map();
  for (const [k, e] of dem) {
    const tong = [...e.values()].reduce((a, b) => a + b, 0);
    for (const [loai, n] of e) if (tong >= NHOM_TOI_THIEU && n / tong >= NHOM_TI_LE) out.set(k, loai);
  }
  return out;
}

export { normText };

/**
 * Khoá gom repost của một bài đã đọc (bước 4). Đủ phường và diện tích: chỉ nội dung kind|phường|giá|DT|PN — bài của
 * người khác đăng lại cùng căn vẫn gộp. Thiếu phường hoặc diện tích: nội dung còn lại quá rộng (26/10: 95 bài «cho thuê
 * 12 triệu» của nhiều người thành một tin; 321/324 tin S03 không có phường) nên thêm người đăng — `sender_id`, rồi SĐT
 * trong bài, không có cả hai thì chữ bài đã chuẩn hoá. Khoá này chỉ để gom; offer_id vẫn theo post (PL14, offer-key.mjs).
 * @param {{ kind: string, phuong?: string|null, priceVnd: number|null, pricePerm2Vnd: number|null, areaM2: number|null,
 *           bedrooms: number|null, phone?: string|null }} pr
 * @param {{ sender_id?: string|null, text?: string|null }} post
 */
export function repostKey(pr, post) {
  const noiDung = `${pr.kind}|${pr.phuong ?? "?"}|${pr.priceVnd ?? pr.pricePerm2Vnd}|${pr.areaM2 ?? "?"}|${pr.bedrooms ?? "?"}`;
  // SV1: trục tách căn ở cả nhánh đủ phường + DT, để một tin không phát biểu hai trục.
  if (pr.phuong && pr.areaM2 != null) return pr.unit ? `${noiDung}|${pr.unit.toUpperCase()}` : noiDung;
  const nguoi = post.sender_id ? `sender:${post.sender_id}` : pr.phone ? `phone:${pr.phone}` : `text:${normText(post.text)}`;
  // N1: mã toà/căn tách các căn khác nhau của một môi giới cùng giá/PN (đo 30/10: một offer gom 40 bài).
  // SV1: thêm trục mới đọc để hai căn khác trục không chung tin; viết hoa để cùng trục khác hoa thường vẫn chung.
  const ma = [...new Set([...(pr.ma ?? []), ...(pr.unit ? [pr.unit] : [])].map((m) => m.toUpperCase()))].sort();
  return `${noiDung}|${ma.join(",") || "?"}|${nguoi}`;
}

// Mã toà/căn trong chữ bài: chữ HOA 1–3 + 1–2 số (S10, BS8, PR2, LD2), kèm đuôi căn ".03", "-1203", "xx13".
const MA_TOA_CAN = /(?<![\p{L}\p{N}])([A-Z]{1,3}\d{1,2}(?:[.\-]\d{2,4}|x{2}\d{2})?)(?![\p{L}\p{N}])/gu;

/** Mã toà/căn đọc từ chữ đã gạt URL, sắp xếp, không trùng; bỏ "T<số>" (thường là mốc «T4/2027»). Chỉ để gom, không nối. */
export function maToaCan(text) {
  const ma = [...gatSo(text).matchAll(MA_TOA_CAN)].map((m) => m[1]).filter((m) => !/^T\d{1,2}$/.test(m));
  return [...new Set(ma)].sort();
}

// Chốt khoảng giá (N1, Hỏi-2 = a): số phi lý không thành offer. Không đổi loại tin — ý định là việc của PL5.
const GIA_THUE_TRAN = 1e9;
const GIA_BAN_TRAN = 100e9;

// Đơn vị tháng, năm đi liền số tiền từ 1 tỷ («1 tỷ/tháng»): vẫn là thuê phi lý, không đổi loại. «/tháng» gắn với số khác là tiền thuê
// hiện tại của bài bán («đang cho thuê 7tr/tháng. Giá bán: 2,7 tỷ»).
const THEO_THANG = /(?:\d\s*(?:tỷ|tỉ|ty)\s*\d{0,3}|\d{1,3}(?:\.\d{3}){3,}\s*(?:đồng|đ|vnđ|vnd)?|\d{4,}\s*(?:triệu|tr))\s*(?:\/\s*(?:th(?:áng)?|năm|(?:một|1)\s*(?:tháng|năm))|(?:một|mỗi|1)\s*(?:tháng|năm))(?![\p{L}])/iu;

// P3 (PL44): tin thuê giá trên 100 triệu, dưới 1 tỷ mà không có «N tr/triệu» đi liền đơn vị tháng là tin BÁN đọc nhầm («cắt 700tr
// thanh toán tiến độ», «thu 150 tr», «chủ làm nội thất 400 triệu») — không thành tin (Mạnh duyệt bỏ thẳng, Cổng Phạm vi 28/11).
// Đơn vị tháng nhận cả «/thang», «/th», «/thg», «1 tháng», «mỗi tháng», và giá viết bằng đồng («150.000.000đ/tháng» — S4 vòng 1
// Ngoài, GS phán sửa trong hàng): tin thuê biệt thự, shophouse thật giữ nguyên.
const GIA_THUE_TREN = 1e8;
const THUE_THANG = /(?:\d(?:[.,]\d+)?\s*(?:tr|triệu)|\d{1,3}(?:[.,]\d{3}){2,}\s*(?:đồng|đ|vnđ|vnd)?)\s*(?:\/\s*(?:(?:một|mỗi|1)\s*)?th(?:áng|ang|g)?|(?:(?:một|mỗi|1)\s*)?th(?:áng|ang|g))(?![\p{L}])/iu;

/** Bài thuê giá từ 1 tỷ không ghi đơn vị tháng là bài bán có chữ «cho thuê» («đang cho thuê», AC-5): đổi loại thay vì vứt.
 *  PL44 P3: bài thuê 100 triệu–1 tỷ không đơn vị tháng mang `pr.giaPhiLy` để lyDoGiaPhiLy gạt. */
export function chinhLoaiThueTy(pr, text, luat = LUAT_PL44) {
  if (luat.thueTren100 && pr.kind === KIND.rent_lt && pr.priceVnd > GIA_THUE_TREN && pr.priceVnd < GIA_THUE_TRAN
    && !THUE_THANG.test(gatSo(text))) pr.giaPhiLy = "thue-tren-100-trieu";
  if (pr.kind !== KIND.rent_lt || pr.priceVnd == null || pr.priceVnd < GIA_THUE_TRAN) return;
  if (!THEO_THANG.test(gatSo(text))) pr.kind = KIND.sale;
}

/** Lý do một bài đã đọc có giá phi lý, hoặc null. */
export function lyDoGiaPhiLy(pr) {
  if (pr.priceVnd == null) return null;
  if (pr.giaPhiLy) return pr.giaPhiLy;
  if (pr.kind === "rent_lt" && pr.priceVnd >= GIA_THUE_TRAN) return "thue-tu-1-ty";
  if (pr.kind === "sale" && pr.priceVnd > GIA_BAN_TRAN) return "ban-tren-100-ty";
  return null;
}

/**
 * Thị trường khai của từng nhóm S03 ở sổ nhóm (collection_units, PL12): group_key (= stg_zalo_posts.conversation_id) →
 * market_codes. Sổ chưa có (DB chưa áp 048) → bảng rỗng, mọi nhóm đi nhánh «chưa khai». Tra được cả theo khoá nguyên văn của
 * từng dòng lẫn theo khoá thật; hai dòng của một nhóm khác thị trường thì khoá thật theo dòng khoá trần.
 * @param {import("pg").Client} client
 * @returns {Promise<Map<string, string[]>>}
 */
export async function docThiTruongNhom(client, khoaNhom = khoaNhomThat) {
  const { rows: co } = await client.query("SELECT to_regclass('collection_units') IS NOT NULL AS ok");
  if (!co[0].ok) return new Map();
  const { rows } = await client.query(
    "SELECT group_key, market_codes FROM collection_units WHERE source_code = 'S03' AND cardinality(market_codes) > 0 ORDER BY unit_code",
  );
  const out = new Map(rows.map((r) => [r.group_key, r.market_codes]));
  for (const r of rows) {
    const khoa = khoaNhom(r.group_key);
    if (!out.has(khoa)) out.set(khoa, r.market_codes);
  }
  return out;
}

/**
 * Thân transform S03 — người gọi giữ transaction (main bọc BEGIN…COMMIT; test và thước dư
 * lượng bọc BEGIN…ROLLBACK). Post thử bị gạt ở đầu đọc (lib/test-posts.mjs, PL2).
 * @param {import("pg").Client} client
 */
// `parse` chỉ để thước giả lập đổi rule parser (PL14 NL-AC-4); đường chạy thật luôn dùng parsePost.
// `suyLoaiTin: false` tắt bước suy loại (RM1) — chỉ cho thước đối chiếu trước/sau; đường chạy thật luôn bật.
// `khoaNhom` chỉ để thước truyền hàm đột biến (nhom-hai-lan-s03-xu-goc); đường chạy thật luôn dùng khoaNhomThat.
// `luatYeuCau` (RegExp) thay biểu thức Yêu cầu của suyLoai CHỈ cho thước PL42 AC-4 (pha luật cũ → mới → cũ); đường chạy thật
// không truyền, luôn dùng luật mới của mô-đun.
/** Phiên bản bộ đọc tầng (DV4) — method_version của phát biểu tầng. */
export const TANG_VERSION = "transform-zalo@dv4";
/** CG12 (huong-view-noi-that): bản bộ luật chữ view, nội thất, pháp lý, hướng ban công. */
export const DAC_DIEM_VERSION = "transform-zalo@cg12";

/**
 * Chữ đọc của một bài S03 (PL46): NFKC đưa chữ kiểu Unicode («𝐁𝐀́𝐍», «𝟴𝘁𝗿», toàn khổ) về chữ thường để mọi luật đọc
 * khớp. Chỉ dùng để DIỄN GIẢI; chữ lưu `stg_zalo_posts.text`, chữ hiển thị và khoá gom theo chữ (`repostKey`) giữ chữ gốc.
 * Đo 29/11 trên 276.219 bài thường: NFKC đổi kết quả đọc của 5 bài (design doc PL46).
 */
export function chuDocS03(text) {
  return (text ?? "").normalize("NFKC");
}

/**
 * Đọc một bài S03 như transform: chữ đọc rồi parser. `chuDoc` để thước và test tiêm luật cũ `(t) => t ?? ""`.
 * @returns {{ chu: string, pr: ReturnType<typeof parsePost> }}
 */
export function docBaiS03(text, { parse = parsePost, chuDoc = chuDocS03, luat = LUAT_PL44 } = {}) {
  const chu = chuDoc(text);
  return { chu, pr: parse(chu, { luat }) };
}

/**
 * Bước loại tin của một bài S03 trong runTransformZalo (PL46 tách ra để test đo chính đường của transform): suy loại trên chữ đọc
 * `chu`, rồi chỉnh tin thuê giá tỷ. Sửa `pr` (kind, priceVnd); trả nguồn loại cho `demNguonLoai`.
 * @returns {string}
 */
export function suyLoaiBaiS03(pr, chu, { mucDich, mucDichThe = null, luatYeuCau = null, luatPl43 = LUAT_PL44, suyLoaiTin = true } = {}) {
  let nguon;
  if (suyLoaiTin) {
    const r = suyLoai(pr, chu, mucDich, mucDichThe, luatYeuCau ? { yeuCau: luatYeuCau, pl43: luatPl43 } : { pl43: luatPl43 });
    pr.kind = r.kind;
    nguon = r.nguon;
  } else nguon = pr.kind ? "chu-bai" : "bo";
  if (pr.kind) chinhLoaiThueTy(pr, chu, luatPl43);
  return nguon;
}

// `docBaiAnh` (GT9) thay móc bài ảnh CHỈ cho thước: `null` là lượt bỏ móc (AC-1, AC-5 so tin, cột, phát biểu với nó), hàm của bản
// sao lib là lượt đột biến; đường chạy thật không truyền, luôn dùng baiAnhThanhBaiDoc.
export async function runTransformZalo(client, { parse = parsePost, suyLoaiTin = true, khoaNhom = khoaNhomThat, ganSo = ganSdtQuaNguoi, luatYeuCau = null, luatPl43 = LUAT_PL44, chuDoc = chuDocS03, chuKhoaGom = null, nhanBai = nhanBaiS03, ghiTin = writeOffers, docBaiAnh = baiAnhThanhBaiDoc, gom, doiGia, bangDoi } = {}) {
  // GT8: `nhanBai` gắn nhãn bài trước khi gom (tim → Yêu cầu; ro, quang-cao → không thành tin). Test tiêm để đo chiều đỏ;
  // `ghiTin` thay writeOffers CHỈ cho test trên client giả (AC-3) — đường chạy thật dùng writeOffers.
  // PL46: `chuKhoaGom` chỉ để test AC-5 tiêm đột biến «khoá gom băm chữ khác chữ gốc»; đường chạy thật để null (khoá gom theo chữ gốc).
  // Phường theo thị trường của nhóm (N1): nhóm S03 khai market_codes ở sổ nhóm (collection_units, PL12) chỉ đối chiếu
  // phường của các thị trường đó; nhóm chưa khai (Hỏi-1, Mạnh duyệt 30/10) đối chiếu mọi thị trường có phường.
  const moiThiTruong = await docThiTruongCoPhuong(client);
  // PX1: danh sách tên phủ mọi thị trường có xã khớp tên được (nhóm khai tỉnh khác 4 thành phố); nhóm chưa khai vẫn chỉ
  // đối chiếu moiThiTruong (Hỏi-2). Chưa áp 084 → docThiTruongCoXa = docThiTruongCoPhuong, không bí danh.
  const coXa = await docThiTruongCoXa(client);
  const areas = await docPhuongHopLe(client, coXa);
  const biDanhCua = await docBiDanhAnToan(client, coXa);
  const entriesCua = new Map(); // khoá thị trường đã sắp → danh sách phường
  const entries = (markets) => {
    const k = [...markets].sort().join(",");
    if (!entriesCua.has(k)) {
      const set = new Set(markets);
      entriesCua.set(k, areas.filter((a) => set.has(a.parent_id)).map((a) => ({ id: a.id, name: a.name, market: a.parent_id })));
    }
    return entriesCua.get(k);
  };
  const thiTruongNhom = await docThiTruongNhom(client, khoaNhom);
  const { rows: dongTT } = await client.query("SELECT id FROM areas WHERE region_type = 'market'");
  const maCoThat = new Set(dongTT.map((r) => r.id));

  // TG2 (dong-dau-dia-chi-luc-nap): thẻ địa chỉ nhóm ĐÃ DUYỆT. Đọc trước vòng parse vì ô bán/thuê của thẻ đi vào suyLoai.
  // DB chưa áp 108 + 109 thì bỏ trọn bước đóng dấu, lượt vẫn chạy (AC-7).
  const coThe = await coBangThe(client);
  if (!coThe) console.warn("transform-zalo: DB chưa có bảng thẻ địa chỉ nhóm (migration 108 + 109), bỏ bước đóng dấu thẻ ở lượt này");
  const { the: theNhom, oBo } = coThe ? await docTheDaDuyet(client, khoaNhom) : { the: new Map(), oBo: null };
  const phuongChu = new Set(); // bài mà chữ bài đã nêu phường — thẻ không đè ô phường của chúng

  // Load staging posts (mới nhất per post_id). Chỉ nguồn Zalo — posts
  // Facebook (agent_id apify-facebook) do transform-fb.mjs xử lý (S05).
  // Post thử (zalo-mock, e2e, nhóm TEST) bị gạt tại đây — L19.
  const { posts: baiTho, rejected } = await loadStgPosts(client, "zalo");
  const posts = baiTho.map((p) => veKhoaNhom(p, khoaNhom));
  const baiDoiKhoa = posts.filter((p, i) => p.conversation_id !== baiTho[i].conversation_id).length;
  console.log(`posts: ${posts.length} (gạt ${rejected.total} post thử ${JSON.stringify(rejected.by_marker)})`);

  // ---- Bước 2+3: parse + confidence ----
  const parsed = [];
  let nFull = 0, nPartial = 0, nFail = 0;
  const loaiGiaPhiLy = { "thue-tu-1-ty": 0, "ban-tren-100-ty": 0, "thue-tren-100-trieu": 0 };
  // Đọc mọi bài trước: mục đích nhóm (bước 2b) tính trên loại chữ bài của cả nhóm.
  // PL46: mọi hàm diễn giải nhận chữ đọc NFKC (`chu`); `p.text` giữ chữ gốc cho khoá gom và chữ lưu.
  const docBai = posts.map((p) => ({ p, ...docBaiS03(p.text, { parse, chuDoc, luat: luatPl43 }) }));
  const mucDich = mucDichNhom(docBai.map(({ p, pr }) => ({ conversation_id: p.conversation_id, group_name: p.group_name, kind: pr.kind })));
  const loaiNhom = loaiHinhNhom(docBai.map(({ p, chu }) => ({ conversation_id: p.conversation_id, loai: docLoaiHinh(chu) })));
  const nguon = [];
  const baiYeuCau = []; // PL46: bài mà bước loại tin xếp nguồn «yeu-cau» — thước AC-7 đếm trên đầu ra này
  let baiRo = 0, baiQuangCao = 0;
  for (const { p, pr, chu } of docBai) {
    // GT8: nhãn bài TRƯỚC suy loại và gom. Bài tìm (kể cả có chữ «bán/thuê») về Yêu cầu; rổ hàng, bảng giá quảng cáo không
    // thành tin rao một căn — tin cũ dựng từ chúng nghỉ `het_trong_luot` ở lượt này (PL14), không xoá.
    const nhan = nhanBai(chu);
    if (nhan === "tim") { pr.kind = null; nguon.push("yeu-cau"); baiYeuCau.push(p.post_id); nFail++; continue; }
    if (nhan === "ro" || nhan === "quang-cao") { nguon.push(nhan); if (nhan === "ro") baiRo++; else baiQuangCao++; continue; }
    const nguonBai = suyLoaiBaiS03(pr, chu, { mucDich: mucDich.get(p.conversation_id ?? ""), mucDichThe: theNhom.get(p.conversation_id ?? "")?.mucDich ?? null,
      luatYeuCau, luatPl43, suyLoaiTin });
    nguon.push(nguonBai);
    if (nguonBai === "yeu-cau") baiYeuCau.push(p.post_id);
    if (!pr.kind) { nFail++; continue; }
    const lyDo = lyDoGiaPhiLy(pr);
    if (lyDo) { loaiGiaPhiLy[lyDo]++; continue; }
    const khai = thiTruongNhom.get(p.conversation_id);
    const { ph } = ganPhuongS03(chu, khai, { entries, moiThiTruong, biDanhCua });
    const kv = ganKhuVuc({ khai, ph, maCoThat });
    if (kv.areaId) { pr.areaId = kv.areaId; pr.phuong = kv.phuong; }
    if (kv.phuong != null) phuongChu.add(p.post_id);
    const loaiChu = docLoaiHinh(chu);
    pr.loaiHinh = loaiChu ?? loaiNhom.get(p.conversation_id) ?? null;
    pr.nguonLoaiHinh = loaiChu ? "chu" : pr.loaiHinh ? "nhom" : null;
    // tính price_perm2 nếu thiếu
    if (!pr.pricePerm2Vnd && pr.priceVnd && pr.areaM2) {
      pr.pricePerm2Vnd = Math.round(pr.priceVnd / pr.areaM2);
    }
    const hasPrice = pr.priceVnd !== null || pr.pricePerm2Vnd !== null;
    const hasArea = pr.areaM2 !== null;
    const hasPhuong = pr.phuong !== null;
    pr.confidence = mucTinCay({ hasPrice, hasArea, hasPhuong });
    if (pr.confidence === CONFIDENCE.high) nFull++;
    else if (pr.confidence !== CONFIDENCE.low) nPartial++;
    else if (hasPrice) nPartial++;
    parsed.push({ ...pr, post: p });
  }
  console.log(`parse: ${nFull} high, ${nPartial} medium, ${nFail} fail — coverage ${(nFull / posts.length * 100).toFixed(1)}%`);
  console.log(`giá phi lý (không thành offer): ${JSON.stringify(loaiGiaPhiLy)}`);
  const nguonLoai = demNguonLoai(nguon);
  console.log(`loại tin theo nguồn: ${JSON.stringify(nguonLoai)}`);
  console.log(`bài không thành tin (GT8): rổ ${baiRo} · quảng cáo ${baiQuangCao}`);

  // <<<GT9 bai-anh-thanh-tin: bài chỉ có ảnh đã đọc vào danh sách trước bước gom; công tắc tắt thì không làm gì.
  const baiAnh = docBaiAnh ? await docBaiAnh(client, { posts, parsed }) : { parsed: [] };
  parsed.push(...baiAnh.parsed);
  // GT9>>>

  // ---- Bước 4: gom repost theo khoá nội dung (repostKey); offer_id cấp ở bước 5 ----
  // GT5 (khoa-gom-hai-tang): công tắc ops_audit `gom-tin:hai-tang`, mặc định tắt → khoá repostKey cũ nguyên văn. Bật → gom hai tầng
  // (bản chữ → tin, lib/gom-tin-hai-tang.mjs). `gom` ("bat"|"tat") chỉ cho test và probe; vắng thì đọc công tắc.
  const gomBat = (gom ?? (await congTacGom(client))) === "bat";
  const tinCuaBai = new Map(); // post_id → số thứ tự tin hai tầng (chỉ khi bật)
  // GT6 (doi-gia-cung-can): công tắc `gom-tin:doi-gia` chỉ có tác dụng khi gom hai tầng bật; DB chưa áp 176 thì chạy như tắt.
  // `doiGia` ("bat"|"tat") chỉ cho test và probe; vắng thì đọc công tắc.
  let doiGiaBat = false;
  if (gomBat && (doiGia ?? (await congTacDoiGia(client))) === "bat") {
    doiGiaBat = await co176(client);
    if (!doiGiaBat) console.warn("transform-zalo: chưa áp 176 — bỏ đổi giá (GT6) ở lượt này");
  }
  if (gomBat) {
    const tuDien = await docTuDienPhanKhu(client);
    let tin = gomHaiTang(parsed.filter((pr) => pr.confidence !== "low"), { tuDien, gatSo });
    const soGt5 = tin.length;
    if (doiGiaBat) tin = gomDoiGia(tin, { tuDien, gatSo });
    tin.forEach((t, i) => { for (const it of t.items) tinCuaBai.set(it.post.post_id, i); });
    console.log(`gom hai tầng: BẬT · ${tinCuaBai.size} bài · từ điển phân khu ${tuDien.length} cụm`);
    if (doiGiaBat) console.log(`đổi giá (GT6): BẬT · ${soGt5} tin hai tầng → ${tin.length} tin · ${tin.filter((t) => t.doiGia).length} tin gộp · ${tin.filter((t) => t.giaM2Rieng).length} tin chỉ ghi giá/m² đứng riêng`);
  }
  const dedup = new Map();
  for (const pr of parsed) {
    if (pr.confidence === "low") continue;
    const khoaGom = gomBat ? `gt5|${tinCuaBai.get(pr.post.post_id)}` : repostKey(pr, chuKhoaGom ? { ...pr.post, text: chuKhoaGom(pr.post.text) } : pr.post);
    const key = createHash("sha256").update(khoaGom).digest("hex").slice(0, 16);
    const offerId = `offer_${key}`;
    let o = dedup.get(offerId);
    if (!o) {
      o = {
        offerId, kind: pr.kind, areaId: pr.areaId ?? null,
        priceVnd: pr.priceVnd, areaM2: pr.areaM2, pricePerm2: pr.pricePerm2Vnd,
        bedrooms: pr.bedrooms, phuongRaw: pr.phuong, confidence: pr.confidence,
        firstSeen: pr.post.posted_at, lastSeen: pr.post.posted_at, nReposts: 1,
        postIds: [pr.post.post_id], posts: [{ post_id: pr.post.post_id, posted_at: pr.post.posted_at, sender_id: pr.post.sender_id, block: pr.block, unit: pr.unit, loaiHinh: pr.loaiHinh, nguonLoaiHinh: pr.nguonLoaiHinh, floor: pr.floor, floorBand: pr.floorBand, trichTang: pr.trichTang, dacDiem: docDacDiemChu(pr.post.text) }],
        phone: null, baiSdt: [], sellerName: null, sellerNameAt: null, items: [pr],
      };
      dedup.set(offerId, o);
    } else {
      o.nReposts++;
      o.items.push(pr);
      gopKhuVuc(o, pr.areaId ?? null);
      o.postIds.push(pr.post.post_id);
      o.posts.push({ post_id: pr.post.post_id, posted_at: pr.post.posted_at, sender_id: pr.post.sender_id, block: pr.block, unit: pr.unit, loaiHinh: pr.loaiHinh, nguonLoaiHinh: pr.nguonLoaiHinh, floor: pr.floor, floorBand: pr.floorBand, trichTang: pr.trichTang, dacDiem: docDacDiemChu(pr.post.text) });
      if (new Date(pr.post.posted_at) < new Date(o.firstSeen)) o.firstSeen = pr.post.posted_at;
      if (new Date(pr.post.posted_at) > new Date(o.lastSeen)) o.lastSeen = pr.post.posted_at;
    }
    o.baiSdt.push({ post_id: pr.post.post_id, posted_at: pr.post.posted_at, phones: pr.phones });
    // seller_name (N1): tên hiển thị của bài mới nhất có tên — người bán trên tin rao là tầng C (ADR-0007 sửa đổi 23/10).
    const ten = (pr.post.sender_name ?? "").trim();
    if (ten && (o.sellerNameAt === null || new Date(pr.post.posted_at) >= new Date(o.sellerNameAt))) {
      o.sellerName = ten;
      o.sellerNameAt = pr.post.posted_at;
    }
  }
  // Giá, diện tích, độ tin cậy của tin dựng từ mọi bài khi gom hai tầng bật (lib/lich-su-gia.mjs): diện tích của bài mới nhất có ghi
  // (lỗi GT5 vòng 5, Mạnh chọn sửa ở GT6 18/12 — chạy theo công tắc hai tầng); giá của bài mới nhất, tín hiệu, chuỗi lịch sử chỉ khi
  // GT6 bật. Tắt hai tầng: giữ nguyên giá trị của bài đầu như cũ.
  if (gomBat) {
    for (const o of dedup.values()) {
      const g = dungGiaTin(o.items, { doiGia: doiGiaBat, hasPhuong: o.phuongRaw != null });
      Object.assign(o, { priceVnd: g.priceVnd, areaM2: g.areaM2, pricePerm2: g.pricePerm2, confidence: g.confidence });
      if (doiGiaBat) o.gia = g;
    }
  }
  console.log(`dedup: ${dedup.size} unique offers (từ ${parsed.filter(p => p.confidence !== "low").length} tin có giá)`);
  // SĐT của tin chọn trên mọi bài (SD2), không lấy số đầu của bài đầu.
  for (const o of dedup.values()) o.phone = chonSdtTin(o.baiSdt);
  console.log(`tin nhiều SĐT: ${demTinNhieuSdt([...dedup.values()])}`);

  // ---- Bước 5: ghi canonical ----
  // Upsert + đối soát offer cũ (writeOffers, migration 039) thay cho DELETE toàn nguồn:
  // đề xuất enrich + thẻ duyệt sống qua lần nạp lại (_acceptance/enrich-hau-ky).
  const sellerAgg = new Map(); // phone_hash → {n, first, last}
  const rows = [];
  // Khoá dính (PL14, migration 044): nhóm theo nội dung chỉ để gom repost; offer_id lấy theo post — nhóm thừa kế khoá
  // của tin có chung nhiều post nhất, nhóm mới băm 'S03|<post neo>'. Đổi giá/DT/PN/parser không đổi offer_id.
  const nhom = [...dedup.values()];
  // GT5: lượt bật đọc tin cũ (đang sống) của từng bài TRƯỚC khi ghi, để xuất bảng đổi theo bài sau khi cấp khoá.
  const tinCu = gomBat ? new Map((await client.query(
    `SELECT unnest(post_ids) AS post_id, offer_id FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL`)).rows
    .map((r) => [r.post_id, r.offer_id])) : null;
  const khoa = await assignStickyIds(client, "S03", nhom.map((o) => ({ posts: o.posts })));
  nhom.forEach((o, i) => { o.offerId = khoa[i].offer_id; o.osk = khoa[i].originating_system_key; });
  if (gomBat) {
    const doi = nhom.flatMap((o) => o.posts.filter((p) => (tinCu.get(p.post_id) ?? null) !== o.offerId)
      .map((p) => `${p.post_id}\t${tinCu.get(p.post_id) ?? ""}\t${o.offerId}`));
    const tep = bangDoi ?? `${dirname(fileURLToPath(import.meta.url))}/logs/gom-tin-doi-${new Date().toISOString().replace(/[:.]/g, "")}.tsv`;
    mkdirSync(dirname(tep), { recursive: true });
    writeFileSync(tep, `post_id\toffer_id_cu\toffer_id_moi\n${doi.map((d) => `${d}\n`).join("")}`);
    console.log(`gom hai tầng: bảng đổi theo bài ${doi.length} dòng → ${tep}`);
  }
  for (const o of nhom) {
    const phoneHash = o.phone
      ? createHash("sha256").update(o.phone).digest("hex").slice(0, 32)
      : null;
    rows.push({
      offer_id: o.offerId, originating_system_key: o.osk, area_id: o.areaId, kind: o.kind, price_vnd: o.priceVnd,
      area_m2: o.areaM2, price_perm2: o.pricePerm2, phuong_raw: o.phuongRaw,
      confidence: o.confidence, first_seen: o.firstSeen, last_seen: o.lastSeen,
      n_reposts: o.nReposts, post_ids: o.postIds, price_tier: "P1", seller_phone: o.phone,
      seller_phone_hash: phoneHash, seller_ref: chonNguoiGuiTin(o.posts), seller_name: o.sellerName,
      // GT6: ba cột tín hiệu chỉ khi bật; tắt thì không thêm khoá, cột giữ nguyên.
      ...(doiGiaBat ? { original_list_price: o.gia.originalListPrice, previous_list_price: o.gia.previousListPrice,
        price_change_timestamp: o.gia.priceChangeTimestamp } : {}),
    });
    if (phoneHash) {
      const s = sellerAgg.get(phoneHash) ?? { n: 0, first: o.firstSeen, last: o.lastSeen };
      s.n++;
      if (new Date(o.firstSeen) < new Date(s.first)) s.first = o.firstSeen;
      if (new Date(o.lastSeen) > new Date(s.last)) s.last = o.lastSeen;
      sellerAgg.set(phoneHash, s);
    }
  }
  await auditRejected(client, "S03", rejected);
  // Bài đã có phát biểu luật của bộ khác giữ nguyên: writeOffers thay theo (chủ thể, trường, phương pháp) nên sẽ rút nhầm dòng đó.
  const baiDoc = nhom.flatMap((o) => o.posts);
  const { rows: boKhac } = await client.query(
    `SELECT DISTINCT subject_key FROM field_assertions
      WHERE retracted_at IS NULL AND field = $1 AND method = $2 AND method_version IS DISTINCT FROM $3`,
    [ENRICH_FIELD.property_type, ASSERTION_METHOD.e1_rule, LOAI_HINH_VERSION],
  );
  const chuTheKhac = new Set(boKhac.map((r) => r.subject_key));
  const dongLoai = phatBieuLoaiHinh("S03", baiDoc, LOAI_HINH_VERSION).filter((d) => !chuTheKhac.has(d.subject_key));
  const rutLoai = await rutLoaiHinhCu(client, dongLoai.map((d) => d.subject_key), LOAI_HINH_VERSION);
  console.log(`loại hình: ${dongLoai.length} phát biểu, rút ${rutLoai}`);
  // DV4 (tang-tren-tin-s03): tầng qua phát biểu khi DB đã áp 095; chưa áp thì CHECK chặn nên bỏ phần tầng, lượt vẫn chạy.
  const coTang = await co095(client);
  if (!coTang) console.warn("transform-zalo: DB chưa áp migration 095, bỏ phát biểu tầng ở lượt này");
  const dongTang = coTang ? phatBieuTang("S03", baiDoc, TANG_VERSION) : [];
  // TG2: đóng dấu thẻ đã duyệt lên bài của tin. offer_project đếm MỌI dòng dự án còn sống của mọi bài trong tin, không xét
  // luật hay lớp — nên dòng DV6 và dòng của thẻ cùng sống trên một bài mà khác giá trị là tin thành xung đột ngay. Thứ tự:
  // sinh dòng → rút dòng DV6 trên đúng bài vừa được ghi DỰ ÁN → rút dòng cũ của chính luật này → ghi cùng lượt writeOffers.
  let dongThe = [];
  const theNhomDem = { nhom: theNhom.size, dong: 0, o_bo: oBo, rut_ban: 0, rut_luot: 0, rut_dv6: 0, tra_lai_dv6: 0, dv6_khong_muon: 0, nguon: null };
  if (coThe) {
    const nhomCua = new Map(posts.map((p) => [p.post_id, p.conversation_id ?? null]));
    const tinCua = new Map(nhom.flatMap((o) => o.posts.map((p) => [p.post_id, o.offerId])));
    // Dòng dự án SỐNG trên bài của lượt, đọc TRƯỚC khi rút gì: của luật khác (để không đóng dấu một tin mà bài khác của nó
    // đang mang dự án khác) và của mọi luật kể cả luật này (để duyệt thêm một thẻ bất đồng không làm tin mất dự án đang có).
    const moiChuThe = baiDoc.map((p) => subjectKey("S03", p.post_id));
    // Dòng TG2 của bản thẻ không còn hiệu lực (thẻ sửa, bác) sẽ bị rút «the-doi-ban» cuối lượt — không tính là «dự án đang có»,
    // không thì hoà giải «giữ dự án hiện tại» lượt này bỏ dấu cả tin, lượt sau mới đóng: chạy lại đổi tập dòng sống (S4-r3).
    // Dòng bản cũ mà thẻ bản mới vẫn cho đúng giá trị ấy (sửa ô phường, giữ dự án) hay lấy từ chữ bài thì vẫn là «đang có» —
    // không thì sửa một ô không liên quan làm tin chéo nhóm đang giữ dự án nhờ nhánh này mất dự án (S4-r3, AC-5).
    const banHieuLuc = [...theNhom.values()].map((t) => `${t.card_code}|${t.version}`);
    const giaTriHieuLuc = [...theNhom.values()].filter((t) => t.duAn != null).map((t) => `${t.card_code}|${t.duAn}`);
    const theHieuLuc = [...theNhom.values()].map((t) => t.card_code);
    const sinh = async () => {
      const { rows: songRows } = await client.query(
        `SELECT split_part(subject_key, ':', 2) AS p, array_agg(value) AS v,
                array_agg(value) FILTER (WHERE rule_id IS DISTINCT FROM $2) AS khac
           FROM field_assertions
          WHERE retracted_at IS NULL AND field = 'project_node_id' AND subject_key = ANY ($1::text[])
            AND (rule_id IS DISTINCT FROM $2
                 OR (evidence->>'the') || '|' || (evidence->>'ban') = ANY ($3::text[])
                 OR (evidence->>'the') || '|' || value = ANY ($4::text[])
                 OR (evidence->>'nguon_o' = 'chu_bai' AND evidence->>'the' = ANY ($5::text[])))
          GROUP BY 1`, [moiChuThe, RULE_ID_THE, banHieuLuc, giaTriHieuLuc, theHieuLuc]);
      return phatBieuDiaChiNhom({
        bai: baiDoc.map((p) => ({ post_id: p.post_id, conversation_id: nhomCua.get(p.post_id) ?? null, posted_at: p.posted_at, tin: tinCua.get(p.post_id) })),
        the: theNhom, nhanDuAn, phuongChu,
        duAnKhac: new Map(songRows.filter((x) => x.khac).map((x) => [x.p, x.khac])),
        duAnHienTai: new Map(songRows.map((x) => [x.p, x.v])),
      });
    };
    const nhanDuAn = await docNhanDuAn(client);
    let r = await sinh();
    // AC-8 (khuôn S4-r3): bài nay KHÔNG nhận dự án từ thẻ mà dòng DV6 của nó đã bị lượt trước rút → ghi dòng DV6 ĐANG muốn
    // (DV6 tính lại), rồi sinh lại để hoà giải mức tin thấy giá trị vừa trả. Lặp tới điểm dừng: lần sinh lại có thể bỏ dấu của
    // bài khác trong cùng tin (tin giờ có dự án khác), bài ấy lại thành ứng viên. Mỗi bài trả xong có dòng DV6 sống nên không
    // thành ứng viên lần nữa — vòng dừng; trần 5 lần chỉ để chặn lỗi lập trình.
    const khongMuon = new Set();
    const tinLuot = nhom.map((o) => ({ offer_id: o.offerId, post_ids: o.posts.map((p) => p.post_id) }));
    const boNho = {}; // đầu vào DV6 đọc một lần cho cả vòng (không đổi giữa các lần)
    let hoiTu = false;
    for (let lan = 0; lan < 5; lan++) {
      const coDuAn = new Set(r.dong.filter((d) => d.field === "project_node_id").map((d) => d.subject_key));
      const tra = await traLaiDV6(client, moiChuThe.filter((k) => !coDuAn.has(k)), { tin: tinLuot, boNho });
      theNhomDem.tra_lai_dv6 += tra.chen;
      for (const k of tra.khongMuon) khongMuon.add(k);
      if (!tra.chen) { hoiTu = true; break; }
      r = await sinh();
    }
    if (!hoiTu) console.warn("transform-zalo: vòng trả dòng DV6 chạm trần 5 lần mà chưa dừng — lỗi lập trình, báo người; lượt vẫn ghi");
    theNhomDem.dv6_khong_muon = khongMuon.size;
    dongThe = r.dong;
    const baiDuAn = [...new Set(r.dong.filter((d) => d.field === "project_node_id").map((d) => d.subject_key))];
    for (const rule of LUAT_DV6) {
      theNhomDem.rut_dv6 += await retractRule(client, baiDuAn, "project_node_id", rule, LY_DO_RUT.thayDV6);
    }
    const rut = await rutTheCu(client, { dong: r.dong, moiChuThe, the: theNhom });
    Object.assign(theNhomDem, { dong: r.dong.length, rut_ban: rut.rutBan, rut_luot: rut.rutLuot, nguon: r.demTheoNguon, tin: r.demTin });
    console.log(`thẻ nhóm: ${theNhom.size} thẻ đã duyệt, ${r.dong.length} phát biểu ${JSON.stringify(r.demTheoNguon)}, ` +
      `hoà giải tin ${JSON.stringify(r.demTin)}, rút ${rut.rutBan} theo bản thẻ + ${rut.rutLuot} theo lượt + ${theNhomDem.rut_dv6} dòng DV6, ` +
      `ghi lại ${theNhomDem.tra_lai_dv6} dòng DV6 theo ý định DV6 (${theNhomDem.dv6_khong_muon} bài DV6 không còn muốn), ` +
      `ô bỏ ${JSON.stringify(oBo)}`);
  }
  // CG12: view, nội thất, pháp lý, hướng ban công từ chữ bài — chỉ khi DB đã áp 170 (chưa áp thì CHECK chặn, lượt vẫn chạy như cũ).
  const coDacDiem = await co170(client);
  const dongDacDiem = coDacDiem ? phatBieuDacDiemChu("S03", baiDoc, DAC_DIEM_VERSION) : [];
  console.log(coDacDiem ? `đặc điểm từ chữ: ${dongDacDiem.length} phát biểu` : "đặc điểm từ chữ: chưa áp 170 — bỏ qua");
  // PL15: phòng ngủ đi qua phát biểu (mỗi post một), năm cột do bộ phân xử dựng — không ghi thẳng.
  // GT6: lượt bật tự ghi lịch sử giá theo bài, nên trigger 059 (history_doi_gia) bỏ qua trong giao dịch này (biến phiên cục bộ).
  // Lượt tắt dọn vết của lượt bật trước (tín hiệu, dòng có khoá bài), để tắt công tắc là đường lùi sạch.
  if (doiGiaBat) await client.query(SQL_LICH_SU.tatTrigger);
  else {
    const vet = await donVetDoiGia(client);
    if (vet.tinHieu || vet.dong) console.log(`đổi giá (GT6): TẮT · dọn vết lượt bật: ${vet.tinHieu} tin có tín hiệu, ${vet.dong} dòng lịch sử theo bài`);
  }
  const { reconcile } = await ghiTin(client, "S03", rows, {
    assertions: [...phatBieuPhongNgu("S03", nhom, "transform-zalo@045"), ...phatBieuToaTruc("S03", baiDoc, "transform-zalo@sv1"), ...dongLoai, ...dongTang, ...dongThe, ...dongDacDiem],
  });
  if (coTang) {
    const rutTang = await rutTangCu(client, baiDoc.map((p) => subjectKey("S03", p.post_id)), dongTang.map((d) => `${d.subject_key}|${d.field}`), TANG_VERSION);
    if (rutTang) await client.query("SELECT resolve_offer_fields($1::text[])", [rows.map((r) => r.offer_id)]);
    console.log(`tầng: ${dongTang.length} phát biểu, rút ${rutTang}`);
  }
  // enrich-nguoi-s03: writeOffers vừa upsert seller_phone về số riêng của tin, nên tin đang mang số qua người đăng được gán lại
  // ngay trong giao dịch này — không có khoảng tin rơi về «Chưa có số» cho cloud-sync chép. Số mới do lượt sau dungNguoi.
  // `ganSo` thay bộ gán CHỈ cho đối chứng của thước.
  await ganSo(client, { rieng: new Map(rows.map((r) => [r.offer_id, r.seller_phone])) });
  if (doiGiaBat) {
    const { them, sua, rut } = await ghiLichSuGia(client, nhom.map((o) => ({ offer_id: o.offerId, postIds: o.postIds, lichSu: o.gia.lichSu })));
    console.log(`đổi giá: ${nhom.filter((o) => o.gia.lichSu.length).length} tin có đổi giá · ${them} dòng lịch sử mới · sửa ${sua} · rút ${rut}`);
  }
  console.log(`đối soát: ${JSON.stringify({ ...reconcile, pairs: undefined })}`);
  console.log(`offers ghi: ${dedup.size} (SĐT: ${sellerAgg.size} người bán)`);
  return { offers: rows.length, rejected, reconcile, loaiGiaPhiLy, nguonLoai, bai_yeu_cau: baiYeuCau, bai_ro: baiRo, bai_quang_cao: baiQuangCao, bai_doi_khoa: baiDoiKhoa, the_nhom: theNhomDem };
}

/** Thị trường có phường và danh sách phường của chúng, để đối chiếu tên phường trong chữ bài. */
export async function docDanhSachPhuong(client) {
  const moiThiTruong = await docThiTruongCoPhuong(client);
  const areas = await docPhuongHopLe(client, moiThiTruong);
  return { moiThiTruong, phuong: areas.map((a) => ({ id: a.id, name: a.name, market: a.parent_id })) };
}

/**
 * Các bước sau khi lượt nạp đã COMMIT, mỗi bước giao dịch riêng; lỗi của một bước, kể cả lỗi nạp mã (mô-đun nạp tại đây), chỉ là
 * một dòng `JOB WARN [<bước>]`, bước sau vẫn chạy:
 *   PL20 ghép toà → GCQ2 toà từ quy ước nhóm (phải SAU ghép toà: chữ bài thắng) → PL36 ghép trục, căn (đọc toà đã gắn) →
 *   PL37 toà, phân khu «theo tin đăng» (chỉ tin chưa gắn nút, nên đứng cuối).
 * `thay`, `trongGiaoDich`, `_dotBien: "dao-thu-tu"` chỉ cho thước itest (thay bước bằng hàm giả ghi thứ tự gọi; SAVEPOINT; đảo thứ tự).
 */
export async function buocSauNap(client, { log = console.warn, thay = {}, trongGiaoDich = false, _dotBien } = {}) {
  const ghepToa = async () => {
    try {
      const { buocGhepToa } = { ...(await import("./lib/ghep-tin-danh-muc-ghi.mjs")), ...thay };
      await buocGhepToa(client);
    } catch (e) {
      console.warn(`JOB WARN [ghep-toa] ${e.message}`);
    }
  };
  const toaQuyUoc = async () => {
    try {
      const { buocToaQuyUoc } = { ...(await import("./lib/toa-quy-uoc-nhom.mjs")), ...thay };
      await buocToaQuyUoc(client, { log, trongGiaoDich });
    } catch (e) {
      log(`JOB WARN [quy-uoc-nhom-toa] ${e.message}`);
    }
  };
  const ghepCan = async () => {
    try {
      const { buocGhepCan } = { ...(await import("./lib/ghep-tin-truc-can-ghi.mjs")), ...thay };
      await buocGhepCan(client);
    } catch (e) {
      console.warn(`JOB WARN [ghep-can] ${e.message}`);
    }
  };
  // GC2: diện tích suy ra dạng dải cho tin căn hộ thiếu m², ngay sau bước gắn trục; lỗi chỉ là một dòng cảnh báo (hàm tự bắt lỗi của
  // bước, lỗi nạp mô-đun bắt ở đây). ghiDai tự mở và đóng giao dịch riêng, nên không chạy khi người gọi đang giữ giao dịch.
  const dienTich = async () => {
    if (trongGiaoDich) return;
    try {
      const { buocDienTichSuyRa } = { ...(await import("./lib/dien-tich-suy-ra.mjs")), ...thay };
      await buocDienTichSuyRa(client);
    } catch (e) {
      console.warn(`JOB WARN [dien-tich-suy-ra] ${e.message}`);
    }
  };
  const nguyenVan = async () => {
    try {
      const { buocNguyenVan } = { ...(await import("./lib/nguyen-van-theo-tin-ghi.mjs")), ...thay };
      const { dien, xoa } = await buocNguyenVan(client, { tuGiaoDich: !trongGiaoDich });
      console.log(`[nguyen-van] dien ${dien} · xoa ${xoa}`);
    } catch (e) {
      console.warn(`JOB WARN [nguyen-van] ${e.message}`);
    }
  };
  for (const b of _dotBien === "dao-thu-tu" ? [toaQuyUoc, ghepToa, ghepCan, dienTich, nguyenVan] : [ghepToa, toaQuyUoc, ghepCan, dienTich, nguyenVan]) await b();
}

async function main() {
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  try {
    await client.query("BEGIN");
    try {
      await giuKhoaNap(client);
      for (const { action, id } of await congTacGoTay(client)) console.warn(`transform-zalo: công tắc ${action} đang bật bằng dòng ops_audit ${id} không do cong-tac-gom-tin.mjs ghi — chưa qua kiểm điều kiện`);
      await runTransformZalo(client);
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK").catch(() => {});
      throw e;
    }
    await buocSauNap(client);
  } finally {
    await client.end();
  }
}

const isMain =
  process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main().catch((e) => { console.error(e); process.exit(1); });
