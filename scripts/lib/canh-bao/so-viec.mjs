// so-viec.mjs — từ các khoá đang đỏ + trạng thái cũ + issue đang mở → danh sách việc mo/nhac/dong (AC-2, AC-3).
// Khử trùng dựa trên CẢ tệp trạng thái lẫn issue đang mở (mất tệp trạng thái vẫn không mở trùng).
import { existsSync, readFileSync, renameSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

import { NGUONG } from "./dieu-kien.mjs";

/**
 * @typedef {{khoa: string, trang_thai: 'do'|'hoi', nguon: string|null, viec: 'mo'|'nhac'|'dong', tinHieu: string[], reason?: string, ma?: string, luc: string, job?: {ma: number|null, biDung: boolean, tinHieu: number|null, lien: number, tu: string}, tien?: {chi: number, tran: number, dung: string[]}, canNguoi?: boolean, goiNgay?: boolean, tu?: string}} Viec
 */

/** @returns {{viec: Viec[], trangThaiMoi: object}} */
export function lapViec({ do: doMap, khongXet = new Set(), trangThaiCu = {}, issueMo = new Set(), bayGio, phaThu = null }) {
  const viec = [];
  const moi = {};
  const luc = bayGio.toISOString();
  // HT111: `canNguoi` — chỉ người xử được, kho cảnh báo sẽ gọi người nhận; `tu` — giờ hỏng.
  const them = (v, canNguoi) => ({ ...(v.tu ? { tu: v.tu } : {}), ...(canNguoi ? { canNguoi: true } : {}) });
  const nhacMs = NGUONG.nhacGio * 3600 * 1000;
  const cu = phaThu === "bo-khu-trung" ? {} : trangThaiCu;
  const dangMoIssue = phaThu === "bo-khu-trung" ? new Set() : issueMo;

  for (const [khoa, v] of doMap) {
    const s = cu[khoa];
    if (!s && !dangMoIssue.has(khoa)) {
      viec.push({ khoa, trang_thai: "do", nguon: v.nguon, viec: "mo", tinHieu: v.tinHieu, ...(v.reason ? { reason: v.reason } : {}), ...(v.ma ? { ma: v.ma } : {}), ...(v.job ? { job: v.job } : {}), ...(v.tien ? { tien: v.tien } : {}), ...them(v, v.canNguoi), luc });
      moi[khoa] = { mo: true, moLuc: luc, baoCuoi: luc, hoiLien: 0, nguon: v.nguon, ...(v.muc ? { muc: v.muc } : {}), ...(v.canNguoi ? { canNguoi: true } : {}) };
      continue;
    }
    const st = s ?? { mo: true, moLuc: luc, baoCuoi: luc, hoiLien: 0, nguon: v.nguon };
    // HT85: `muc` là các mục issue đã nêu (bảng bị chặn). Có mục chưa nêu thì nhắc ngay, không chờ nhịp nhắc; chỉ đổi số thì chờ.
    const mucMoi = (v.muc ?? []).some((m) => !(st.muc ?? []).includes(m));
    // HT111: đã cần người thì giữ tới khi đóng, dù lý do đổi qua lại. Vừa thành cần người (hay tệp cũ chưa có dấu) thì gọi ngay một lần.
    const canNguoi = Boolean(st.canNguoi || v.canNguoi);
    // Dấu "chua-goi" (canh-bao-day.mjs ghi khi gửi hỏng) cũng là chưa gọi.
    const vuaCanNguoi = canNguoi && st.canNguoi !== true;
    const toiHan = bayGio.getTime() - new Date(st.baoCuoi).getTime() >= nhacMs;
    if (mucMoi || vuaCanNguoi || toiHan) {
      viec.push({ khoa, trang_thai: "do", nguon: v.nguon, viec: "nhac", tinHieu: v.tinHieu, ...(v.reason ? { reason: v.reason } : {}), ...(v.ma ? { ma: v.ma } : {}), ...(v.job ? { job: v.job } : {}), ...(v.tien ? { tien: v.tien } : {}), ...them(v, canNguoi), ...(vuaCanNguoi && !toiHan ? { goiNgay: true } : {}), luc });
      moi[khoa] = { ...st, baoCuoi: luc, hoiLien: 0, ...(v.muc ? { muc: v.muc } : {}), ...(canNguoi ? { canNguoi } : {}) };
    } else moi[khoa] = { ...st, hoiLien: 0 };
  }

  for (const [khoa, st] of Object.entries(cu)) {
    if (doMap.has(khoa)) continue;
    if (khongXet.has(khoa)) {
      moi[khoa] = { ...st }; // nguồn vắng: không biết đã hồi chưa — giữ nguyên, không đóng
      continue;
    }
    const hoiLien = (st.hoiLien ?? 0) + 1;
    if (hoiLien >= NGUONG.hoiLuotLien) viec.push({ khoa, trang_thai: "hoi", nguon: st.nguon ?? null, viec: "dong", tinHieu: [], luc });
    else moi[khoa] = { ...st, hoiLien };
  }
  return { viec, trangThaiMoi: moi };
}

/**
 * Tệp trạng thái hỏng JSON → coi như trống + warn (không chết lượt). `kho` (VH17): kho đích lúc ghi; tệp ghi trước VH17 → null.
 * `job` (VH5): trạng thái job nền (số lượt đã xong, chuỗi đỏ, vạch nhật ký); tệp ghi trước VH5 thiếu khoá → null, đọc như trống.
 */
export function docTrangThai(tep) {
  if (!existsSync(tep)) return { trangThai: { dieuKien: {}, vach: {}, kho: null, job: null } };
  try {
    const x = JSON.parse(readFileSync(tep, "utf8"));
    const job = x.job && typeof x.job === "object" ? x.job : null;
    return { trangThai: { dieuKien: x.dieuKien ?? {}, vach: x.vach ?? {}, kho: typeof x.kho === "string" ? x.kho : null, job } };
  } catch {
    return { trangThai: { dieuKien: {}, vach: {}, kho: null, job: null }, warn: `WARN canh-bao: tệp trạng thái ${tep} hỏng — coi như trống, khử trùng dựa vào issue đang mở` };
  }
}

export function ghiTrangThai(tep, trangThai) {
  try {
    mkdirSync(path.dirname(tep), { recursive: true });
  } catch {
    // mkdir trên đường có đoạn là tệp trả EEXIST — bỏ để writeFileSync trả mã gốc (ENOTDIR) cho dòng lỗi của lượt (VH1c)
  }
  const tam = `${tep}.tam-${process.pid}`;
  writeFileSync(tam, `${JSON.stringify(trangThai, null, 1)}\n`);
  renameSync(tam, tep);
}
