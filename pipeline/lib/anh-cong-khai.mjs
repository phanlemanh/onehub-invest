// anh-cong-khai.mjs — AC1 anh-tin-cong-khai vòng 1: phần thuần của ảnh đầu công khai — ảnh thu nhỏ không siêu dữ liệu, tên tệp và
// khoá công khai ngẫu nhiên, cổng ảnh bằng model (CHỈ LOẠI — luật 7: model gate kèm audit; đóng khi lỗi).
// Không đọc DB, không gọi mạng: lời gọi model tiêm vào qua `goiModel` (bản chạy thật: pipeline/anh-cong-khai.mjs → agent).
import { createHash, randomBytes } from "node:crypto";

import sharp from "sharp";

import { MEDIA_CHECK_RESULT } from "./vocab.generated.mjs";

// Bộ dò tên nguồn (AC2). Nạp động có đường lùi: bộ test AC1 (anh-cong-khai.test.mjs, chiều đỏ ACT-AC-3) chép tệp này vào một thư
// mục con của lib/ để dựng bản phá — ở đó «./mask-source-names.mjs» không có, «../» mới trỏ đúng tệp gốc. Lỗi khác vẫn ném.
const { findSourceNames } = await import(new URL("./mask-source-names.mjs", import.meta.url).href).catch((e) => {
  if (e?.code !== "ERR_MODULE_NOT_FOUND") throw e;
  return import(new URL("../mask-source-names.mjs", import.meta.url).href);
});

/** Cạnh dài của ảnh thu nhỏ; ảnh có cạnh ngắn dưới CANH_NGAN_MIN px là `qua_nho`. */
export const CANH_DAI = 480;
export const CANH_NGAN_MIN = 200;
/** Ba model được phép nhận ảnh (Mạnh chốt 06/11, ADR-0007 sửa đổi): Haiku, DeepSeek V4.1 Flash, GLM-5.3 Flash. */
export const MODEL_DUOC_PHEP = Object.freeze(["haiku", "deepseek", "glm"]);
/** Kết quả của cổng (trục media_check_result) — hằng sinh từ sổ pipeline/mappings.yaml, không viết tay. */
export const KET_QUA = MEDIA_CHECK_RESULT;
/** Kết luận không xét lại ở lượt sau; `loi_model` là lỗi tạm nên xét lại. */
export const KET_LUAN = Object.freeze([KET_QUA.giay_to, KET_QUA.lo_nguon, KET_QUA.qua_nho, KET_QUA.loi_doc]);
/** Câu hỏi cố định của cổng — thân gửi model chỉ có câu này và ảnh thu nhỏ. */
export const CAU_HOI_CONG = `Ảnh này sẽ hiện công khai trên thẻ một tin rao bất động sản. Chỉ nhìn ảnh, không đoán. Trả đúng một object JSON trên một dòng:
{"giay_to": true|false, "lo_nguon": true|false, "quote": "<căn cứ>"}
giay_to = ảnh là giấy tờ: sổ đỏ, sổ hồng, hợp đồng, giấy tờ tuỳ thân, giấy có chữ ký hay con dấu, ảnh chụp màn hình tin nhắn.
lo_nguon = ảnh có logo, tên ứng dụng chat, mạng xã hội hay trang rao, hay đường dẫn web.
quote = chữ hay vật nhìn thấy làm căn cứ cho cờ true (≤ 80 ký tự); hai cờ đều false thì quote là chuỗi rỗng "".
Trả đúng object ấy, không thêm chữ nào ngoài object.`;

/** AC2 che-nguon-chua-khoa-anh: trần số lần sinh lại khi chuỗi sinh trùng tên nguồn. */
export const TRAN_SINH = 64;
const NGAU_NHIEN = () => randomBytes(16).toString("base64url");

/** Sinh `<16 byte ngẫu nhiên base64url><duoi>` tới khi bộ dò tên nguồn không trúng (cả đuôi). Không truyền từ điển (`undefined`):
 *  sinh một lần, không soát — chỉ cho lối gọi trần của bộ test AC1; lệnh dựng luôn truyền từ điển đọc từ DB. Từ điển rỗng → ném. */
function sinhSach(entries, ngauNhien, duoi) {
  if (entries === undefined) return `${ngauNhien()}${duoi}`;
  if (!Array.isArray(entries) || entries.length === 0) throw new Error("anh-cong-khai: từ điển tên nguồn rỗng — không sinh khoá");
  for (let i = 0; i < TRAN_SINH; i++) {
    const s = `${ngauNhien()}${duoi}`;
    if (findSourceNames(s, entries).length === 0) return s;
  }
  throw new Error(`anh-cong-khai: sinh lại ${TRAN_SINH} lần vẫn trùng tên nguồn`);
}

/** 16 byte ngẫu nhiên base64url (22 ký tự) — không suy được từ tin, nội dung hay URL; không trùng tên nguồn nào của `entries`. */
export function khoaCongKhai(entries, { ngauNhien = NGAU_NHIEN } = {}) {
  return sinhSach(entries, ngauNhien, "");
}
/** Tên tệp trong thùng: khoá ngẫu nhiên riêng + «.webp», soát cả chuỗi kèm đuôi. */
export function tenTep(entries, { ngauNhien = NGAU_NHIEN } = {}) {
  return sinhSach(entries, ngauNhien, ".webp");
}
export const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

/** Ba cách viết của một băm: hex, base64, base64url. */
const cachViet = (buf) => [buf.toString("hex"), buf.toString("base64"), buf.toString("base64url")];
/**
 * Soát một khoá công khai (AC-5): khoá suy được khi nó trùng, là đoạn con, hay chứa trọn (≥ 8 ký tự) một trong các chuỗi nguồn —
 * `media.media_key`; `media.media_url` và băm sha256/sha1/md5 của nó ở cả ba cách viết; `media_anh_kiem.noi_dung_sha256` (hex) và
 * cùng byte ấy viết base64/base64url. Trả danh sách vi phạm, mỗi mục nêu TÊN CỘT suy ra được; rỗng = khoá mờ.
 * @param {string} khoa
 * @param {{ media_key?: string|null, media_url?: string|null, noi_dung_sha256?: string|null }} nguon
 * @returns {string[]}
 */
export function soatKhoaCongKhai(khoa, { media_key = null, media_url = null, noi_dung_sha256 = null } = {}) {
  const loi = [];
  const k = String(khoa ?? "");
  if (!/^[A-Za-z0-9_-]{22}$/.test(k)) loi.push("khuôn: khoá công khai không phải 22 ký tự base64url");
  const suy = (cot, ds) => {
    if (ds.some((s) => s && (s === k || s.includes(k) || (s.length >= 8 && k.includes(s))))) loi.push(`khoá công khai suy được từ ${cot}`);
  };
  suy("media.media_key", [media_key]);
  if (media_url != null) {
    const u = String(media_url);
    suy("media.media_url", [u, ...["sha256", "sha1", "md5"].flatMap((a) => cachViet(createHash(a).update(u).digest()))]);
  }
  if (noi_dung_sha256) suy("media_anh_kiem.noi_dung_sha256", cachViet(Buffer.from(noi_dung_sha256, "hex")));
  return loi;
}

/**
 * Ảnh thu nhỏ WebP, cạnh dài CANH_DAI, giữ tỉ lệ, xoay theo EXIF Orientation rồi bỏ TOÀN BỘ siêu dữ liệu (EXIF, GPS, XMP, ICC —
 * sharp chỉ giữ khi gọi withMetadata/keepExif/keepIccProfile, ở đây không gọi). Ảnh không đọc được → `loi_doc`; cạnh ngắn dưới
 * CANH_NGAN_MIN → `qua_nho`.
 * @param {Buffer} buf
 * @returns {Promise<{webp: Buffer, width: number, height: number} | {loi: "qua_nho"|"loi_doc"}>}
 */
export async function thuNho(buf) {
  let meta;
  try {
    meta = await sharp(buf, { failOn: "error" }).metadata();
  } catch {
    return { loi: KET_QUA.loi_doc };
  }
  const xoay = (meta.orientation ?? 1) >= 5; // 5–8: ảnh đứng xoay 90°, cạnh đổi chỗ
  const rong = xoay ? meta.height : meta.width, cao = xoay ? meta.width : meta.height;
  if (!rong || !cao) return { loi: KET_QUA.loi_doc };
  if (Math.min(rong, cao) < CANH_NGAN_MIN) return { loi: KET_QUA.qua_nho };
  try {
    const { data, info } = await sharp(buf, { failOn: "error" })
      .rotate()
      .resize({ width: CANH_DAI, height: CANH_DAI, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 75 })
      .toBuffer({ resolveWithObject: true });
    return { webp: data, width: info.width, height: info.height };
  } catch {
    return { loi: KET_QUA.loi_doc };
  }
}

/** Căn cứ ghi vào `quote` của dòng `loi_model`. */
export const CAN_CU_LOI = Object.freeze({ sai_khuon: "model trả sai khuôn", goi_loi: "lỗi gọi model" });
/** AC5 khuon-tra-loi-cong-anh: căn cứ cố định của dòng `cong_khai` khi model trả quote rỗng cho ảnh sạch. */
export const CAN_CU_SACH = "không thấy giấy tờ hay dấu nguồn";

/** Kết quả model đúng khuôn: hai cờ boolean thật, khoá quote là chuỗi; quote rỗng (hay chỉ khoảng trắng) chỉ đúng khuôn khi hai
 * cờ đều false (AC5 — câu hỏi dạy ghi "" cho ảnh sạch); có cờ true thì quote phải khác rỗng (căn cứ của kết luận loại — luật 7).
 * Mọi khoá lạ, thiếu khoá hay kiểu khác → sai khuôn. `null` làm `Object.keys` ném — `kiemCong` gọi hàm này trong `try`, nên ném
 * cũng là sai khuôn; mảng rơi ở phép khoá (khoá "0") hay phép cờ (mảng rỗng). */
function dungKhuon(t) {
  return typeof t === "object"
    && Object.keys(t).every((k) => [KET_QUA.giay_to, KET_QUA.lo_nguon, "quote"].includes(k))
    && typeof t.giay_to === "boolean" && typeof t.lo_nguon === "boolean" && typeof t.quote === "string"
    && (t.quote.trim() !== "" || quoteRongHopLe(t));
}
/** Trần tiền chung từ chối lời gọi (HT87): cả lượt dừng, ảnh đã xét giữ kết quả. `ma` là mã thoát của lệnh: 4 hết trần, 7 không xét được trần. */
export class LoiDungLuot extends Error {
  constructor(lop, chu) { super(`${lop}: ${chu}`); this.name = "LoiDungLuot"; this.ma = lop === "het-tran-chung" ? 4 : 7; }
}
/** Quote rỗng hợp lệ khi và chỉ khi hai cờ đều false (bộ test AC5 chiều đỏ thay đúng lời gọi trong dungKhuon). */
const quoteRongHopLe = (t) => t.giay_to === false && t.lo_nguon === false;

/**
 * Cổng ảnh: hỏi model một câu cố định trên ảnh thu nhỏ. Chỉ «không giấy tờ, không lộ nguồn» ra `cong_khai`; lỗi gọi hay trả sai
 * khuôn → `loi_model` (đóng khi lỗi, không công khai). Model ngoài ba model được phép bị từ chối TRƯỚC khi gọi.
 * @param {Buffer} webp ảnh thu nhỏ
 * @param {{ goiModel: (than: {model: string, cau_hoi: string, anh_webp_base64: string}) => Promise<unknown>, model: string, runId: string }} o
 * @returns {Promise<{ket_qua: string, lo_nguon: boolean|null, quote: string|null, model: string, run_id: string}>}
 */
export async function kiemCong(webp, { goiModel, model, runId }) {
  if (!MODEL_DUOC_PHEP.includes(model)) throw new Error(`cổng ảnh: model «${model}» ngoài ba model được phép (${MODEL_DUOC_PHEP.join(", ")})`);
  // Dòng lỗi cũng mang quote làm căn cứ (AC-4 «mỗi dòng có quote», luật 7): chữ cố định nêu loại lỗi, không chép thông điệp lỗi
  // (thông điệp gateway có thể mang địa chỉ).
  const dong = (ket_qua, tra = null, canCu = null) => ({ ket_qua, lo_nguon: tra ? tra.lo_nguon : null, quote: tra?.quote?.trim() ? String(tra.quote).slice(0, 200) : canCu, model, run_id: runId });
  let tra;
  try {
    tra = await goiModel({ model, cau_hoi: CAU_HOI_CONG, anh_webp_base64: webp.toString("base64") });
  } catch (e) {
    if (e instanceof LoiDungLuot) throw e; // chưa gửi gì: ảnh này chưa được xét, không ghi loi_model
    return dong(KET_QUA.loi_model, null, CAN_CU_LOI.goi_loi);
  }
  // Phép kiểm khuôn bọc try riêng: giá trị lạ làm nó ném (null, đối tượng có getter ném) cũng là sai khuôn, không ném khỏi cổng.
  let khuon;
  try { khuon = dungKhuon(tra); } catch { khuon = false; }
  if (!khuon) return dong(KET_QUA.loi_model, null, CAN_CU_LOI.sai_khuon);
  if (tra.giay_to) return dong(KET_QUA.giay_to, tra);
  if (tra.lo_nguon) return dong(KET_QUA.lo_nguon, tra);
  return dong(KET_QUA.cong_khai, tra, CAN_CU_SACH);
}
