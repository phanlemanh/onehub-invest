// soan.mjs — nội dung issue chỉ từ KHUÔN ĐÓNG (AC-4): mã điều kiện, tên điều kiện, mã S0x, giờ VN + UTC, ngưỡng, lý do
// heartbeat, tín hiệu (từ vựng cố định), dòng runbook. Không bao giờ chép dòng log thô.
import { BANG_CLOUD } from "./bang-cloud.mjs";
import { NGUONG } from "./dieu-kien.mjs";
import { BANG_JOB, BUOC_MODEL, TEN_CHAN_XOA, TEN_JOB } from "./job.mjs";

export const TEN_DIEU_KIEN = Object.freeze({
  s03: "Kênh S03 đứt",
  "l5b-db": "Postgres máy thu không nghe",
  "facts-cu": "Facts vận hành không đẩy lên cloud",
  "model-hong": "Lời gọi model hỏng hàng loạt",
  "auth-fail": "Nguồn hỏng đăng nhập",
  "job-fail": "Job nền thất bại",
  "khoa-luot-hong": "Khoá lượt bộ đẩy cảnh báo hỏng",
  "tran-tien-80-ngay": "Tiền model tới 80% trần ngày",
  "tran-tien-80-thang": "Tiền model tới 80% trần tháng",
  "tran-tien-dung-ngay": "Tiền model chạm trần ngày",
  "tran-tien-dung-thang": "Tiền model chạm trần tháng",
});

const NGUONG_CHU = Object.freeze({
  s03: `L6 a/b/d, hoặc heartbeat DOWN liền ≥ ${NGUONG.s03NgayPhut}′ ban ngày (07–22 giờ VN) / ≥ ${NGUONG.s03DemPhut}′ ban đêm`,
  "l5b-db": `dòng L5b trong ${NGUONG.l5bPhut}′ gần nhất`,
  "facts-cu": `lần đẩy facts thành công cuối quá ${NGUONG.factsPhut}′`,
  "model-hong": `≥ ${NGUONG.modelSanGoi} lời gọi và ≥ ${NGUONG.modelTiLeMo * 100}% lỗi trong ${NGUONG.modelCuaSoPhut}′`,
  "auth-fail": `dòng AUTH FAIL [S0x] trong ${NGUONG.authHoiGio} giờ gần nhất`,
  "job-fail": "dòng JOB FAIL mới của job đã bật cảnh báo",
  "khoa-luot-hong": "khoá lượt không mở được vì lỗi khác «đã có lượt khác»",
  "tran-tien-80-ngay": `tổng trong ngày từ ${NGUONG.tienTiLe * 100}% trần`,
  "tran-tien-80-thang": `tổng trong tháng từ ${NGUONG.tienTiLe * 100}% trần`,
  "tran-tien-dung-ngay": "có lời gọi bị từ chối vì trần ngày",
  "tran-tien-dung-thang": "có lời gọi bị từ chối vì trần tháng",
});

/** HT111: lượt thử điện thoại (--thu-dien-thoai) — khoá riêng, không phải điều kiện nào của bộ đẩy. */
export const KHOA_THU = "thu-dien-thoai";
export const CHU_THU = "Thử điện thoại, không có sự cố";
export const RUNBOOK_DIEN_THOAI = "docs/ops/canh-bao-day.md §Cảnh báo tới điện thoại";
const VIEC_THU = Object.freeze({ mo: "thử mở", nhac: "thử nhắc", dong: "thử đóng" });

const VIEC_CHU = Object.freeze({ mo: "mở", nhac: `nhắc (còn đỏ sau ${NGUONG.nhacGio} giờ)`, dong: "đã hồi — đóng" });
export const TU_TIN_HIEU = Object.freeze([
  "L6(a)",
  "L6(b)",
  "L6(d)",
  "heartbeat-DOWN",
  "L5b",
  "facts",
  "ai_calls",
  "ai_spend",
  "AUTH-FAIL",
  "JOB-FAIL",
  "KHOA-LUOT",
  // VH5: kết cục launchd, deadlock trong lượt, thước Đồng bộ cloud (HT27), bước đọc model kéo dài.
  "LAUNCHD",
  "DEADLOCK",
  "DONG-BO-CLOUD",
  "BUOC-MODEL",
  // HT85: đồng bộ cloud dừng vì một bảng mất quá nửa số khoá.
  "CHAN-XOA",
]);

// VH5: khoá job-fail:<tên> của bảng job — tên chỉ lấy từ TEN_JOB (không bao giờ từ nhật ký hay nhãn launchd).
const tenJobCua = (khoa) => {
  const t = khoa.startsWith("job-fail:") ? khoa.slice("job-fail:".length) : null;
  return t && TEN_JOB.includes(t) ? t : null;
};
const DOC_NHAT_KY = new Set(BANG_JOB.filter((j) => j.nhatKy).map((j) => j.ten));
/** Ngưỡng của một tên job VH5, bằng chữ. */
export function nguongJob(t) {
  if (BUOC_MODEL.includes(t)) return `hỏng từ hai lần, lần đầu và lần gần nhất cách nhau từ 20 giờ`;
  if (t === TEN_CHAN_XOA) return "một lượt đồng bộ cloud dừng vì một bảng mất quá nửa số khoá";
  const j = BANG_JOB.find((x) => x.ten === t);
  return `${j.nguong} lượt đỏ liền${DOC_NHAT_KY.has(t) ? ", hoặc một lượt có deadlock" : ""}${t === "cloud-sync" ? ", hoặc thước Đồng bộ cloud đỏ" : ""}`;
}
const maThoat = (j) =>
  j.biDung ? `bị hệ thống dừng${Number.isInteger(j.tinHieu) ? ` (tín hiệu ${j.tinHieu})` : ""}` : Number.isInteger(j.ma) ? String(j.ma) : "chưa có";
/** HT85: hai dòng cho mỗi bảng bị chặn. Tên chỉ lấy từ danh sách đóng; tên lạ thì không có lệnh mở để chép. */
const dongBangChan = ({ bang, xoa }) =>
  !Number.isInteger(xoa) || xoa < 0
    ? []
    : BANG_CLOUD.includes(bang)
      ? [`Bảng bị chặn: ${bang}, ${xoa} khoá`, `Lệnh mở: node scripts/cloud-sync-kieu.mjs mo-chan --bang ${bang} --xoa ${xoa} --ly-do "<vì sao>"`]
      : [`Bảng bị chặn: bảng khác, ${xoa} khoá`];
export const RUNBOOK = "docs/ops/de-xuat-van-hanh-on-dinh-1411.md §6";
/** VH5: mục «Job hỏng» của runbook bộ đẩy — bảng tên trong issue → job → việc cần làm. */
export const RUNBOOK_JOB = "docs/ops/canh-bao-day.md §Job hỏng";

/** HT87: mục «Tiền model» của runbook bộ đẩy. */
export const RUNBOOK_TIEN = "docs/ops/canh-bao-day.md §Tiền model";
/** Tên nhóm việc của lớp trần (agent/config/tran-chung.json) bằng chữ; nhóm lạ không lên issue. */
export const TEN_NHOM_TIEN = Object.freeze({ doc_lan_mot: "đọc lần một", viec_khac: "việc khác", doc_lan_hai: "đọc lần hai" });
const soTien = (x) => x.toFixed(2).replace(".", ",");
/** Hai dòng số của việc tiền model; số không đúng kiểu thì bỏ dòng. */
function dongTien({ chi, tran, dung }) {
  const nhom = (dung ?? []).filter((n) => Object.hasOwn(TEN_NHOM_TIEN, n)).map((n) => TEN_NHOM_TIEN[n]);
  return [
    ...(Number.isFinite(chi) && chi >= 0 && Number.isInteger(tran) ? [`Đã chi: ${soTien(chi)} / ${tran} USD`] : []),
    ...(nhom.length ? [`Nhóm đã dừng: ${nhom.join(", ")}`] : []),
  ];
}

export const goc = (khoa) => (khoa.startsWith("auth-fail-") ? "auth-fail" : khoa.startsWith("job-fail:") ? "job-fail" : khoa);

const RE_KHOA = String.raw`(?:s03|l5b-db|facts-cu|model-hong|auth-fail-S\d{2}|job-fail:[a-z0-9-]+|khoa-luot-hong|tran-tien-(?:80|dung)-(?:ngay|thang)|${KHOA_THU})`;
const RE_MA_LOI = /^[A-Z0-9]+$/;
const RE_TEN_JOB = TEN_JOB.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
const nguongVH5 = TEN_JOB.map((t) => nguongJob(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
const RE_NHOM = Object.values(TEN_NHOM_TIEN).join("|");
const RE_ISO = String.raw`\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z`;
const ten = Object.values(TEN_DIEU_KIEN).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
const nguong = Object.values(NGUONG_CHU).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
const tu = TU_TIN_HIEU.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");

/** Mỗi dòng của tiêu đề và thân phải khớp trọn một regex dưới đây. */
export const KHUON_DONG = Object.freeze([
  new RegExp(String.raw`^\[canh-bao\] (?:${ten})(?: — S\d{2})?$`),
  new RegExp(String.raw`^\[canh-bao\] Job nền thất bại — (?:${RE_TEN_JOB})$`),
  new RegExp(String.raw`^Điều kiện: Job nền thất bại — (?:${RE_TEN_JOB})$`),
  new RegExp(String.raw`^Ngưỡng: (?:${nguongVH5})$`),
  /^Mã thoát: (?:-?\d+|bị hệ thống dừng(?: \(tín hiệu \d+\))?|chưa có)$/,
  /^Lượt đỏ liền: \d+$/,
  new RegExp(String.raw`^Bảng bị chặn: (?:${BANG_CLOUD.join("|")}|bảng khác), \d+ khoá$`),
  new RegExp(String.raw`^Lệnh mở: node scripts/cloud-sync-kieu\.mjs mo-chan --bang (?:${BANG_CLOUD.join("|")}) --xoa \d+ --ly-do "<vì sao>"$`),
  new RegExp(String.raw`^Đỏ từ: \d{2}:\d{2} \d{2}/\d{2}/\d{4} giờ VN \(${RE_ISO}\)$`),
  new RegExp(String.raw`^canh-bao-khoa: ${RE_KHOA}$`),
  new RegExp(String.raw`^Việc: (?:${Object.values(VIEC_CHU).map((s) => s.replace(/[()]/g, "\\$&")).join("|")})$`),
  new RegExp(String.raw`^Điều kiện: (?:${ten})(?: — nguồn S\d{2})?$`),
  new RegExp(String.raw`^Lúc: \d{2}:\d{2} \d{2}/\d{2}/\d{4} giờ VN \(${RE_ISO}\)$`),
  new RegExp(String.raw`^Ngưỡng: (?:${nguong})$`),
  new RegExp(String.raw`^Tín hiệu: (?:(?:${tu})(?:, (?:${tu}))*|—)$`),
  new RegExp(String.raw`^Lý do heartbeat: (?:session|stopped|unknown)$`),
  /^Mã lỗi: [A-Z0-9]+$/,
  /^Đã chi: \d+,\d{2} \/ \d+ USD$/,
  new RegExp(String.raw`^Nhóm đã dừng: (?:${RE_NHOM})(?:, (?:${RE_NHOM}))*$`),
  new RegExp(String.raw`^Runbook: ${RUNBOOK_TIEN.replace(/[.§]/g, "\\$&")}$`),
  new RegExp(String.raw`^Runbook: ${RUNBOOK.replace(/[.§]/g, "\\$&")}$`),
  new RegExp(String.raw`^Runbook: ${RUNBOOK_JOB.replace(/[.§]/g, "\\$&")}$`),
  new RegExp(String.raw`^\[canh-bao\] ${CHU_THU}$`),
  new RegExp(String.raw`^Việc: (?:${Object.values(VIEC_THU).join("|")})$`),
  new RegExp(String.raw`^Điều kiện: ${CHU_THU}$`),
  new RegExp(String.raw`^Runbook: ${RUNBOOK_DIEN_THOAI.replace(/[.§]/g, "\\$&")}$`),
  /^$/,
]);

function gioVN(iso) {
  const d = new Date(new Date(iso).getTime() + 7 * 3600 * 1000);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getUTCHours())}:${p(d.getUTCMinutes())} ${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

const dongLuc = (nhan, iso) => `${nhan}: ${gioVN(iso)} giờ VN (${new Date(iso).toISOString()})`;

/** HT111: nội dung một lượt thử điện thoại. */
export function soanThu({ viec, luc }) {
  const than = [`canh-bao-khoa: ${KHOA_THU}`, `Việc: ${VIEC_THU[viec]}`, `Điều kiện: ${CHU_THU}`, dongLuc("Lúc", luc), `Runbook: ${RUNBOOK_DIEN_THOAI}`].join("\n");
  return { tieu_de: `[canh-bao] ${CHU_THU}`, than };
}

/** @param {import('./so-viec.mjs').Viec} viec */
export function soan(viec) {
  const g = goc(viec.khoa);
  const nhan = TEN_DIEU_KIEN[g];
  const tj = tenJobCua(viec.khoa);
  if (tj) return soanJob(viec, tj);
  const sx = viec.nguon && /^S\d{2}$/.test(viec.nguon) && g !== "s03" ? viec.nguon : null;
  const tieu_de = `[canh-bao] ${nhan}${sx ? ` — ${sx}` : ""}`;
  const tinHieu = (viec.tinHieu ?? []).filter((x) => TU_TIN_HIEU.includes(x));
  const than = [
    `canh-bao-khoa: ${viec.khoa}`,
    `Việc: ${VIEC_CHU[viec.viec]}`,
    `Điều kiện: ${nhan}${sx ? ` — nguồn ${sx}` : ""}`,
    `Lúc: ${gioVN(viec.luc)} giờ VN (${new Date(viec.luc).toISOString()})`,
    `Ngưỡng: ${NGUONG_CHU[g]}`,
    ...(viec.tu ? [dongLuc("Đỏ từ", viec.tu)] : []),
    `Tín hiệu: ${tinHieu.length ? tinHieu.join(", ") : "—"}`,
    ...(viec.reason && /^(session|stopped|unknown)$/.test(viec.reason) ? [`Lý do heartbeat: ${viec.reason}`] : []),
    ...(viec.ma && RE_MA_LOI.test(viec.ma) ? [`Mã lỗi: ${viec.ma}`] : []),
    ...(viec.tien ? dongTien(viec.tien) : []),
    `Runbook: ${g.startsWith("tran-tien-") ? RUNBOOK_TIEN : RUNBOOK}`,
  ].join("\n");
  return { tieu_de, than };
}

/** VH5: issue của một job trong bảng. Chữ chỉ từ TEN_JOB, ngưỡng của bảng và các số của `viec.job`. */
function soanJob(viec, tj) {
  const tinHieu = (viec.tinHieu ?? []).filter((x) => TU_TIN_HIEU.includes(x));
  const j = viec.job;
  const coSo = j && (viec.viec === "mo" || viec.viec === "nhac");
  const than = [
    `canh-bao-khoa: ${viec.khoa}`,
    `Việc: ${VIEC_CHU[viec.viec]}`,
    `Điều kiện: Job nền thất bại — ${tj}`,
    `Lúc: ${gioVN(viec.luc)} giờ VN (${new Date(viec.luc).toISOString()})`,
    `Ngưỡng: ${nguongJob(tj)}`,
    ...(coSo ? [`Mã thoát: ${maThoat(j)}`, `Lượt đỏ liền: ${Number.isInteger(j.lien) && j.lien >= 0 ? j.lien : 0}`] : []),
    ...(coSo && j.tu && !Number.isNaN(new Date(j.tu).getTime()) ? [`Đỏ từ: ${gioVN(j.tu)} giờ VN (${new Date(j.tu).toISOString()})`] : []),
    ...(coSo && tj === TEN_CHAN_XOA ? (Array.isArray(j.chan) ? j.chan : []).flatMap(dongBangChan) : []),
    `Tín hiệu: ${tinHieu.length ? tinHieu.join(", ") : "—"}`,
    `Runbook: ${RUNBOOK_JOB}`,
  ].join("\n");
  return { tieu_de: `[canh-bao] Job nền thất bại — ${tj}`, than };
}
