// khoa-luot.mjs — khoá lượt của bộ đẩy cảnh báo (VH1c canh-bao-day-khong-cam, design.md «Cách sửa»).
// Một lượt giữ khoá bằng `openSync(tep, "wx")`. Khoá cũ (≥ 15′, lượt chết) chỉ được chiếm lại trong khoá chiếm riêng
// `<tep>.chiem` — không lượt nào xoá mù hay dời khoá đang có của lượt khác. Lượt trả khoá chỉ khi tệp khoá còn đúng
// inode mình giữ. Lỗi khác EEXIST (ENOTDIR, EACCES, EROFS…) không bị đọc thành «có lượt khác»: trả `ly_do: "loi"` kèm mã.
import { closeSync, fstatSync, mkdirSync, openSync, statSync, unlinkSync, writeSync } from "node:fs";
import path from "node:path";

/** Tuổi từ đó khoá là của lượt chết (so `>=`). */
export const KHOA_CU_MS = 15 * 60000;

const NHUONG = Object.freeze({ giu: false, ly_do: "dang-chay" });
const loi = (e) => ({ giu: false, ly_do: "loi", ma: e?.code ?? "UNKNOWN", loi: e?.message ?? String(e) });

function mo(tep) {
  const fd = openSync(tep, "wx");
  try {
    writeSync(fd, `${process.pid} ${new Date().toISOString()}\n`);
  } catch {
    // nội dung chỉ để người đọc; không ghi được vẫn giữ khoá
  }
  return { giu: true, fd, ino: fstatSync(fd).ino };
}

/** Mở khoá trên chỗ trống: EEXIST → nhường (một lượt khác vừa mở), lỗi khác → `loi`. */
function moHoacNhuong(tep) {
  try {
    return mo(tep);
  } catch (e) {
    return e.code === "EEXIST" ? NHUONG : loi(e);
  }
}

/**
 * Lấy khoá lượt.
 * @param {string} tep
 * @param {{bayMs?: number, sauXetCu?: () => void, trongChiem?: () => void}} [o] — `bayMs` để test đo ô biên; hai móc chỉ
 *   test truyền, để xen kẽ tất định (AC-5).
 * @returns {{giu: true, fd: number, ino: number} | {giu: false, ly_do: "dang-chay"} | {giu: false, ly_do: "loi", ma: string, loi: string}}
 */
export function layKhoa(tep, o = {}) {
  const bay = () => o.bayMs ?? Date.now();
  // Thư mục thiếu thì tạo. Lỗi của mkdir bỏ qua: openSync ngay sau trả mã gốc (mkdir trên đường là tệp trả EEXIST,
  // dễ đọc nhầm thành «có lượt khác»).
  try {
    mkdirSync(path.dirname(tep), { recursive: true });
  } catch {
    // xem chú thích trên
  }
  try {
    return mo(tep);
  } catch (e) {
    if (e.code !== "EEXIST") return loi(e);
  }

  let cu;
  try {
    cu = statSync(tep);
  } catch (e) {
    return e.code === "ENOENT" ? moHoacNhuong(tep) : loi(e);
  }
  if (bay() - cu.mtimeMs < KHOA_CU_MS) return NHUONG;

  o.sauXetCu?.();
  const tepChiem = `${tep}.chiem`;
  let fdChiem;
  try {
    fdChiem = openSync(tepChiem, "wx");
  } catch (e) {
    if (e.code !== "EEXIST") return loi(e);
    // Khoá chiếm của lượt khác. Cũ ≥ 15′ là của lượt chiếm đã chết: xoá để lượt kế chiếm; lượt này vẫn nhường.
    try {
      if (bay() - statSync(tepChiem).mtimeMs >= KHOA_CU_MS) unlinkSync(tepChiem);
    } catch {
      // lượt khác vừa trả khoá chiếm — nhường như thường
    }
    return NHUONG;
  }
  try {
    o.trongChiem?.();
    let lai = null;
    try {
      lai = statSync(tep);
    } catch (e) {
      if (e.code !== "ENOENT") return loi(e);
    }
    if (lai) {
      // Khoá đã đổi (lượt khác lấy khoá mới) hoặc vừa được làm mới → nhường, không đụng.
      if (lai.ino !== cu.ino || bay() - lai.mtimeMs < KHOA_CU_MS) return NHUONG;
      unlinkSync(tep);
    }
    return moHoacNhuong(tep);
  } catch (e) {
    return loi(e);
  } finally {
    closeSync(fdChiem);
    try {
      unlinkSync(tepChiem);
    } catch {
      // đã mất — không sao
    }
  }
}

/** Trả khoá: đóng fd; chỉ xoá tệp khoá khi nó còn đúng inode lượt này giữ (khoá của lượt khác để nguyên — AC-6). */
export function traKhoa(tep, k) {
  if (!k?.giu) return;
  try {
    closeSync(k.fd);
  } catch {
    // fd đã đóng
  }
  try {
    if (statSync(tep).ino === k.ino) unlinkSync(tep);
  } catch {
    // tệp khoá đã mất — không có gì để trả
  }
}
