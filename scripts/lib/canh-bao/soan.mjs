// soan.mjs — nội dung issue chỉ từ KHUÔN ĐÓNG (AC-4): mã điều kiện, tên điều kiện, mã S0x, giờ VN + UTC, ngưỡng, lý do
// heartbeat, tín hiệu (từ vựng cố định), dòng runbook. Không bao giờ chép dòng log thô.
import { NGUONG } from "./dieu-kien.mjs";

export const TEN_DIEU_KIEN = Object.freeze({
  s03: "Kênh S03 đứt",
  "l5b-db": "Postgres máy thu không nghe",
  "facts-cu": "Facts vận hành không đẩy lên cloud",
  "model-hong": "Lời gọi model hỏng hàng loạt",
  "auth-fail": "Nguồn hỏng đăng nhập",
  "job-fail": "Job nền thất bại",
  "khoa-luot-hong": "Khoá lượt bộ đẩy cảnh báo hỏng",
});

const NGUONG_CHU = Object.freeze({
  s03: `L6 a/b/d, hoặc heartbeat DOWN liền ≥ ${NGUONG.s03NgayPhut}′ ban ngày (07–22 giờ VN) / ≥ ${NGUONG.s03DemPhut}′ ban đêm`,
  "l5b-db": `dòng L5b trong ${NGUONG.l5bPhut}′ gần nhất`,
  "facts-cu": `lần đẩy facts thành công cuối quá ${NGUONG.factsPhut}′`,
  "model-hong": `≥ ${NGUONG.modelSanGoi} lời gọi và ≥ ${NGUONG.modelTiLeMo * 100}% lỗi trong ${NGUONG.modelCuaSoPhut}′`,
  "auth-fail": `dòng AUTH FAIL [S0x] trong ${NGUONG.authHoiGio} giờ gần nhất`,
  "job-fail": "dòng JOB FAIL mới của job đã bật cảnh báo",
  "khoa-luot-hong": "khoá lượt không mở được vì lỗi khác «đã có lượt khác»",
});

const VIEC_CHU = Object.freeze({ mo: "mở", nhac: `nhắc (còn đỏ sau ${NGUONG.nhacGio} giờ)`, dong: "đã hồi — đóng" });
export const TU_TIN_HIEU = Object.freeze(["L6(a)", "L6(b)", "L6(d)", "heartbeat-DOWN", "L5b", "facts", "ai_calls", "AUTH-FAIL", "JOB-FAIL", "KHOA-LUOT"]);
export const RUNBOOK = "docs/ops/de-xuat-van-hanh-on-dinh-1411.md §6";

export const goc = (khoa) => (khoa.startsWith("auth-fail-") ? "auth-fail" : khoa.startsWith("job-fail:") ? "job-fail" : khoa);

const RE_KHOA = String.raw`(?:s03|l5b-db|facts-cu|model-hong|auth-fail-S\d{2}|job-fail:[a-z0-9-]+|khoa-luot-hong)`;
const RE_MA_LOI = /^[A-Z0-9]+$/;
const RE_ISO = String.raw`\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z`;
const ten = Object.values(TEN_DIEU_KIEN).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
const nguong = Object.values(NGUONG_CHU).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
const tu = TU_TIN_HIEU.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");

/** Mỗi dòng của tiêu đề và thân phải khớp trọn một regex dưới đây. */
export const KHUON_DONG = Object.freeze([
  new RegExp(String.raw`^\[canh-bao\] (?:${ten})(?: — S\d{2})?$`),
  new RegExp(String.raw`^canh-bao-khoa: ${RE_KHOA}$`),
  new RegExp(String.raw`^Việc: (?:${Object.values(VIEC_CHU).map((s) => s.replace(/[()]/g, "\\$&")).join("|")})$`),
  new RegExp(String.raw`^Điều kiện: (?:${ten})(?: — nguồn S\d{2})?$`),
  new RegExp(String.raw`^Lúc: \d{2}:\d{2} \d{2}/\d{2}/\d{4} giờ VN \(${RE_ISO}\)$`),
  new RegExp(String.raw`^Ngưỡng: (?:${nguong})$`),
  new RegExp(String.raw`^Tín hiệu: (?:(?:${tu})(?:, (?:${tu}))*|—)$`),
  new RegExp(String.raw`^Lý do heartbeat: (?:session|stopped|unknown)$`),
  /^Mã lỗi: [A-Z0-9]+$/,
  new RegExp(String.raw`^Runbook: ${RUNBOOK.replace(/[.§]/g, "\\$&")}$`),
  /^$/,
]);

function gioVN(iso) {
  const d = new Date(new Date(iso).getTime() + 7 * 3600 * 1000);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getUTCHours())}:${p(d.getUTCMinutes())} ${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

/** @param {import('./so-viec.mjs').Viec} viec */
export function soan(viec) {
  const g = goc(viec.khoa);
  const nhan = TEN_DIEU_KIEN[g];
  const sx = viec.nguon && /^S\d{2}$/.test(viec.nguon) && g !== "s03" ? viec.nguon : null;
  const tieu_de = `[canh-bao] ${nhan}${sx ? ` — ${sx}` : ""}`;
  const tinHieu = (viec.tinHieu ?? []).filter((x) => TU_TIN_HIEU.includes(x));
  const than = [
    `canh-bao-khoa: ${viec.khoa}`,
    `Việc: ${VIEC_CHU[viec.viec]}`,
    `Điều kiện: ${nhan}${sx ? ` — nguồn ${sx}` : ""}`,
    `Lúc: ${gioVN(viec.luc)} giờ VN (${new Date(viec.luc).toISOString()})`,
    `Ngưỡng: ${NGUONG_CHU[g]}`,
    `Tín hiệu: ${tinHieu.length ? tinHieu.join(", ") : "—"}`,
    ...(viec.reason && /^(session|stopped|unknown)$/.test(viec.reason) ? [`Lý do heartbeat: ${viec.reason}`] : []),
    ...(viec.ma && RE_MA_LOI.test(viec.ma) ? [`Mã lỗi: ${viec.ma}`] : []),
    `Runbook: ${RUNBOOK}`,
  ].join("\n");
  return { tieu_de, than };
}
