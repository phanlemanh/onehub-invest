// dead-man.mjs — bảng điều kiện thuần của job dead-man (VH4). Không I/O: đầu vào là thân route `/api/v1/ops/dead-man`, giờ
// lượt và tập khoá issue `canh-bao` đang mở; đầu ra là tập khoá phải mở. Chỉ import node:* hay đường tương đối (job chạy
// trên runner GitHub không `npm ci`).

/** Ngưỡng — MỘT chỗ duy nhất (AC-4). Facts: theo số đo chu kỳ đẩy (design doc «Số đo trước khi chọn»). */
export const NGUONG_DM = Object.freeze({ factsPhut: 90, s03Phut: 60 });

export const KHOA_DM = Object.freeze({ facts: "dm-facts", s03: "dm-s03", docHong: "dm-doc-hong" });

/** Issue của bộ đẩy VH1 cùng sự cố: đang mở thì job này không mở bản trùng. */
const CUNG_SU_CO = Object.freeze({ [KHOA_DM.facts]: "facts-cu", [KHOA_DM.s03]: "s03" });

export class LoiKhuon extends Error {}

const ngay = (v, ten) => {
  if (v === null) return null;
  if (typeof v !== "string" || !Number.isFinite(Date.parse(v))) throw new LoiKhuon(`${ten}: không phải chuỗi giờ ISO`);
  return new Date(v);
};

const dungKhoa = (o, khoa, ten) => {
  if (!o || typeof o !== "object" || Array.isArray(o)) throw new LoiKhuon(`${ten}: không phải object`);
  const co = Object.keys(o);
  const thua = co.filter((k) => !khoa.includes(k));
  const thieu = khoa.filter((k) => !co.includes(k));
  if (thua.length) throw new LoiKhuon(`${ten}: khoá thừa ${thua.join(", ")}`);
  if (thieu.length) throw new LoiKhuon(`${ten}: thiếu khoá ${thieu.join(", ")}`);
};

/** Thân route → giá trị đã kiểm. Thiếu khoá, thừa khoá, sai kiểu → ném LoiKhuon gọi tên khoá. */
export function docThan(json) {
  dungKhoa(json, ["pushed_at", "s03"], "thân");
  dungKhoa(json.s03, ["connected", "down_since"], "s03");
  const { connected } = json.s03;
  if (connected !== null && typeof connected !== "boolean") throw new LoiKhuon("s03.connected: không phải boolean hay null");
  return { pushedAt: ngay(json.pushed_at, "pushed_at"), connected, downSince: ngay(json.s03.down_since, "s03.down_since") };
}

const phutTu = (d, bayGio) => (bayGio.getTime() - d.getTime()) / 60000;

/**
 * Xét một lượt. `do` = khoá thoả điều kiện; `boQua` = khoá trong `do` không mở vì issue VH1 cùng sự cố đang mở;
 * `khongXet` = khoá không đọc được lượt này: dm-s03 khi facts cũ, hoặc khi S03 chưa chắc đã nối lại (connected khác true)
 * mà chưa thoả điều kiện mở. Issue đang mở thì giữ, không đóng, không mở; dm-s03 chỉ đóng khi connected === true.
 * dm-facts: pushed_at vắng hay tuổi > factsPhut. dm-s03: facts tươi ∧ connected === false ∧ down_since cũ hơn s03Phut
 * (facts cũ thì trạng thái S03 trên cloud đã cũ, không đọc).
 */
export function xet({ than, bayGio, issueMo = new Set() }) {
  const ra = new Set();
  const tuoiPhut = than.pushedAt ? phutTu(than.pushedAt, bayGio) : null;
  let s03Phut = null;
  const factsCu = tuoiPhut === null || tuoiPhut > NGUONG_DM.factsPhut;
  if (factsCu) ra.add(KHOA_DM.facts);
  else if (than.connected === false && than.downSince) {
    s03Phut = phutTu(than.downSince, bayGio);
    if (s03Phut > NGUONG_DM.s03Phut) ra.add(KHOA_DM.s03);
  }
  const boQua = new Set([...ra].filter((k) => issueMo.has(CUNG_SU_CO[k])));
  const s03ChuaBiet = factsCu || (than.connected !== true && !ra.has(KHOA_DM.s03));
  const khongXet = new Set(s03ChuaBiet ? [KHOA_DM.s03] : []);
  return { do: ra, boQua, khongXet, tuoiPhut, s03Phut };
}
