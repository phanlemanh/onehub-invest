// dac-trung-s06.mjs — HD5: đọc đặc trưng nhà của một tin S06 (stg_chotot_ads) thành phát biểu trường. Hàm thuần.
// Mỗi phần tử {field, value, rule_id}: rule_id = khoá nguồn đã đọc (căn cứ của phát biểu). Giá trị rác không thành phát
// biểu: số ≤ 0, chữ rỗng, chữ ở trường số, mặt tiền/chiều dài > 200 m, số tầng > 100, WC > 50, toạ độ ngoài khung Việt Nam.
import { ASSERTION_FIELD, DIRECTION_FACES, DOCUMENTS_AVAILABLE, FURNISHED_LEVEL } from "./vocab.generated.mjs";
import { chuaDaySo } from "./sdt-trong-chuoi.mjs";

/** Khung toạ độ Việt Nam (gồm đảo): vĩ 8–24, kinh 102–110. */
const KHUNG_VN = { vi: [8, 24], kinh: [102, 110] };
const TRAN = { met: 200, tang: 100, wc: 50 };
// DA5: mã căn chỉ gồm chữ số 0 hay đúng «1», số nhà chỉ gồm chữ số 0 là rác (điều kiện bật của hàng DA5).
const MA_CAN_RAC = /^(0+|1)$/;
const SO_NHA_RAC = /^0+$/;

/** Số từ giá trị nguồn: số JSON, hoặc chuỗi số (dấu phẩy thập phân, đuôi «m»/«tầng» cho phép). Không đọc được → null. */
export function docSo(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const m = /^\s*(\d+(?:[.,]\d+)?)\s*(?:m|mét|tầng|t)?\s*$/i.exec(v);
  return m ? Number(m[1].replace(",", ".")) : null;
}

// DS1: chuỗi mở đầu bằng địa danh hành chính không phải tên đường. Xã, TP, Thành phố, Tỉnh chỉ bỏ khi có dấu phẩy, để giữ
// «Xã Đàn», «Tỉnh lộ 10», «TP Giao Lưu».
const DIA_DANH = /^(?:(?:phường|quận|huyện|thị trấn|thị xã)(?!\p{L})|[pq]\.)/iu;
const DIA_DANH_CO_PHAY = /^(?:xã|tp\.?|thành phố|tỉnh(?!\s+lộ))(?!\p{L})[^,]*,/iu;
// Nguồn đôi khi trả street_name đã mã hoá (base64 dài 44 ký tự, không khoảng trắng): không phải tên đường.
const MA_HOA = /^[A-Za-z0-9+/_-]{32,}={0,2}$/;

/** Tên đường từ `payload.street_name`: NFC, cắt đầu cuối, gộp khoảng trắng; giữ tiền tố «Đường», số nhà và phần sau phẩy vì
 *  `khoaDuong` xử các dạng đó khi so. Không phải chữ, rỗng, hay chỉ là địa danh → null. */
export function docDuong(v) {
  if (typeof v !== "string") return null;
  const t = v.normalize("NFC").trim().replace(/\s+/g, " ");
  if (!t || DIA_DANH.test(t) || DIA_DANH_CO_PHAY.test(t)) return null;
  if (MA_HOA.test(t)) return null;
  if (chuaDaySo(t)) return null;
  return t;
}

// TS1 (169): tầng, hướng, nội thất, pháp lý. Nội thất, pháp lý, hướng cửa đọc CHỮ nguồn của chính tin (nhãn ở
// feature_params.compare.items, rồi params), không đọc mã số: cùng mã 3 nội thất là «Hoàn thiện cơ bản» ở tin bán, «Nhà trống» ở tin
// thuê; mã pháp lý 4 là «Hợp đồng đặt cọc» ở căn hộ, «Không có sổ» ở nhà. Bảng chữ → mã khớp bảng «Giá trị viết trước» của hồ sơ
// thuoc-tinh-nguon-s06 (test E1 đối chiếu, lệch là đỏ).
const NHOM_CAN_HO = 1010;
const HUONG_CHU = new Map([
  ["Hướng Đông", DIRECTION_FACES.east], ["Hướng Tây", DIRECTION_FACES.west], ["Hướng Nam", DIRECTION_FACES.south],
  ["Hướng Bắc", DIRECTION_FACES.north], ["Hướng Đông Bắc", DIRECTION_FACES.northeast], ["Hướng Đông Nam", DIRECTION_FACES.southeast],
  ["Hướng Tây Bắc", DIRECTION_FACES.northwest], ["Hướng Tây Nam", DIRECTION_FACES.southwest],
]);
// Mã ban công của căn hộ không có chữ nguồn ở tin nào: giải theo bảng mã của hướng cửa (Hỏi-1 Cổng Phạm vi, Mạnh 05/12).
const HUONG_MA = [null, DIRECTION_FACES.east, DIRECTION_FACES.west, DIRECTION_FACES.south, DIRECTION_FACES.north,
  DIRECTION_FACES.northeast, DIRECTION_FACES.southeast, DIRECTION_FACES.northwest, DIRECTION_FACES.southwest];
const NOI_THAT_CHU = new Map([
  ["Nội thất cao cấp", FURNISHED_LEVEL.noi_that_cao_cap], ["Nội thất đầy đủ", FURNISHED_LEVEL.noi_that_day_du],
  ["Hoàn thiện cơ bản", FURNISHED_LEVEL.hoan_thien_co_ban], ["Bàn giao thô", FURNISHED_LEVEL.ban_giao_tho], ["Nhà trống", FURNISHED_LEVEL.nha_trong],
]);
const PHAP_LY_CHU = new Map([
  ["Đã có sổ", DOCUMENTS_AVAILABLE.da_co_so], ["Đang chờ sổ", DOCUMENTS_AVAILABLE.dang_cho_so], ["Sổ hồng riêng", DOCUMENTS_AVAILABLE.so_hong_rieng],
  ["Hợp đồng đặt cọc", DOCUMENTS_AVAILABLE.hop_dong_dat_coc], ["Hợp đồng mua bán", DOCUMENTS_AVAILABLE.hop_dong_mua_ban],
  ["Không có sổ", DOCUMENTS_AVAILABLE.khong_co_so], ["Sổ chung / công chứng vi bằng", DOCUMENTS_AVAILABLE.so_chung_vi_bang],
  ["Giấy tờ viết tay", DOCUMENTS_AVAILABLE.giay_to_viet_tay], ["Giấy tờ khác", DOCUMENTS_AVAILABLE.giay_to_khac],
]);

/** Chữ nguồn của khoá `khoa` trên chính tin: nhãn trong feature_params.compare.items, không có thì params. Vắng → null. */
export function chuNguon(p, khoa) {
  for (const ds of [p?.feature_params?.compare?.items, p?.params]) {
    if (!Array.isArray(ds)) continue;
    const x = ds.find((it) => it && it.id === khoa && typeof it.value === "string");
    if (x) return x.value.normalize("NFC").trim().replace(/\s+/g, " ") || null;
  }
  return null;
}

const chu = (v) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");
const soChu = (n) => String(Number(n));

/** TS1: bốn trường thuộc tính → mọi rule_id mà `docDacTrungS06` có thể ghi cho trường đó (khoá nguồn đã đọc). */
export const LUAT_TS1 = Object.freeze({
  [ASSERTION_FIELD.floor_raw]: ["payload.floornumber"],
  [ASSERTION_FIELD.direction_faces]: ["payload.balconydirection", "payload.direction"],
  [ASSERTION_FIELD.furnished]: ["payload.furnishing_sell", "payload.furnishing_rent"],
  [ASSERTION_FIELD.documents_available]: ["payload.property_legal_document"],
});

/**
 * TS1, khuôn DS1 («nguon-bo-trong»): cặp (trường, rule_id) phải rút ở một tin khi lượt này bộ đọc không còn ra trường đó — nguồn
 * bỏ khoá, hay chữ không còn đọc được. `replaceOwn` chỉ thay khi có giá trị mới, nên thiếu bước này thì phát biểu cũ sống mãi và
 * cột chuẩn lệch đếm trên bản thô hiện tại (E3; tin S06:135123897, 08/12). Trường còn ra giá trị thì không rút gì.
 * @param {{field: string}[]} out kết quả `docDacTrungS06` của chính tin ở lượt này
 * @returns {{field: string, rule_id: string}[]}
 */
export function luatRutBoTrong(out) {
  const co = new Set(out.map((d) => d.field));
  return Object.entries(LUAT_TS1)
    .filter(([field]) => !co.has(field))
    .flatMap(([field, ids]) => ids.map((rule_id) => ({ field, rule_id })));
}

/**
 * @param {{payload?: object, toilets?: number|null, latitude?: number|null, longitude?: number|null, category?: number}} ad
 * @param {{nhom?: number}} [opts] nhóm danh mục nguồn của tin (1010 căn hộ); vắng thì lấy `ad.category`.
 * @returns {{field: string, value: string, rule_id: string}[]}
 */
export function docDacTrungS06(ad, { nhom } = {}) {
  const p = ad?.payload ?? {};
  const out = [];
  const them = (field, value, rule_id) => out.push({ field, value, rule_id });

  const duong = docDuong(p.street_name);
  if (duong) them(ASSERTION_FIELD.street_raw, duong, "payload.street_name");

  // DA5: *_display của S06 là cờ hiển thị (chỉ 0, 1 — đo 12/11), không phải giá trị: chỉ đọc trường thật.
  const soNha = chu(p.street_number);
  if (soNha && !SO_NHA_RAC.test(soNha)) them(ASSERTION_FIELD.street_number, soNha, "payload.street_number");

  const maCan = chu(p.unitnumber);
  if (maCan && !MA_CAN_RAC.test(maCan)) them(ASSERTION_FIELD.unit_number, maCan, "payload.unitnumber");

  // DA5: toà của tin từ trường block của nguồn — chữ thô (BuildingName), chuẩn hoá toà ở danh bạ.
  const toa = chu(p.block).normalize("NFC").replace(/\s+/g, " ");
  if (toa) them(ASSERTION_FIELD.block_raw, toa, "payload.block");

  const ngang = docSo(p.width);
  const dai = docSo(p.length);
  const ngangOk = ngang != null && ngang > 0 && ngang <= TRAN.met;
  const daiOk = dai != null && dai > 0 && dai <= TRAN.met;
  if (ngangOk) them(ASSERTION_FIELD.frontage_length, soChu(ngang), "payload.width");
  if (ngangOk && daiOk) them(ASSERTION_FIELD.lot_size_dimensions, `${soChu(ngang)} x ${soChu(dai)}`, "payload.width+payload.length");

  const tang = docSo(p.floors);
  if (tang != null && Number.isInteger(tang) && tang > 0 && tang <= TRAN.tang) them(ASSERTION_FIELD.stories, soChu(tang), "payload.floors");

  const wc = docSo(ad?.toilets);
  if (wc != null && Number.isInteger(wc) && wc > 0 && wc <= TRAN.wc) them(ASSERTION_FIELD.bathrooms, soChu(wc), "toilets");

  const vi = docSo(ad?.latitude);
  const kinh = docSo(ad?.longitude);
  if (vi != null && kinh != null && vi >= KHUNG_VN.vi[0] && vi <= KHUNG_VN.vi[1] && kinh >= KHUNG_VN.kinh[0] && kinh <= KHUNG_VN.kinh[1]) {
    them(ASSERTION_FIELD.latitude, soChu(vi), "latitude");
    them(ASSERTION_FIELD.longitude, soChu(kinh), "longitude");
  }

  // AC-1: tầng 1–100, chữ số không đệm.
  const tangCan = docSo(p.floornumber);
  if (tangCan != null && Number.isInteger(tangCan) && tangCan >= 1 && tangCan <= TRAN.tang) {
    them(ASSERTION_FIELD.floor_raw, soChu(tangCan), "payload.floornumber");
  }

  // AC-2, AC-3: căn hộ ghi hướng ban công (luật GN1); căn hộ chỉ có hướng cửa không phát biểu. Nhà, đất, mặt bằng đọc chữ hướng cửa.
  const laCanHo = Number(nhom ?? ad?.category) === NHOM_CAN_HO;
  if (laCanHo) {
    const ma = chu(p.balconydirection);
    const huong = /^[1-8]$/.test(ma) ? HUONG_MA[Number(ma)] : null;
    if (huong) them(ASSERTION_FIELD.direction_faces, huong, "payload.balconydirection");
  } else if (p.direction != null) {
    const huong = HUONG_CHU.get(chuNguon(p, "direction"));
    if (huong) them(ASSERTION_FIELD.direction_faces, huong, "payload.direction");
  }

  // AC-4: nội thất theo chữ của khoá nguồn có mặt (tin thuê phòng trọ dùng furnishing_rent).
  for (const khoa of ["furnishing_sell", "furnishing_rent"]) {
    if (p[khoa] == null) continue;
    const ma = NOI_THAT_CHU.get(chuNguon(p, khoa));
    if (ma) { them(ASSERTION_FIELD.furnished, ma, `payload.${khoa}`); break; }
  }

  // AC-5: pháp lý theo chữ; chữ trùng mã số («1», «3») hay chữ lạ không thành phát biểu.
  if (p.property_legal_document != null) {
    const ma = PHAP_LY_CHU.get(chuNguon(p, "property_legal_document"));
    if (ma) them(ASSERTION_FIELD.documents_available, ma, "payload.property_legal_document");
  }
  return out;
}
