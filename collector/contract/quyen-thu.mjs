// quyen-thu.mjs — BT12 nấc 1 (claudedp-2612-4): NGƯỜI ĐỌC quyền thu qua tệp do
// đường ống phát (~/.oneinvest/quyen-thu.json, thiết kế 2026-12-25). Cùng chỗ với
// hợp đồng thu BT3; không pg, không cần build, không mạng.
//
//   node quyen-thu.mjs <S0x> [--don-vi <khoá>] [--don-vi-chay]
// In MỘT dòng JSON {code, run, ly_do, tuoi_giay}; thoát 0 được thu, 3 không được
// thu, 2 không đọc được quyền. `--don-vi-chay` in [{khoa, tham_so}] các đơn vị
// được thu theo thứ tự trong tệp (cho bộ thu S05, S06). QUYEN_THU_TEP đổi đường.
// Không in khóa đơn vị, trừ --don-vi-chay. Chạy trực tiếp thì so
// realpathSync(process.argv[1]) với fileURLToPath(import.meta.url); import
// không chạy gì.
import { readFileSync, existsSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

export const TEP_MAC_DINH = `${homedir()}/.oneinvest/quyen-thu.json`;
/** Hạn tuổi bản quyền (Hỏi-1, khuyên 24 giờ — hằng giây theo kế hoạch Task 5). */
export const HAN_GIAY = 24 * 3600;
const HAN_MS = HAN_GIAY * 1000;
/** Ngưỡng in dòng «quyền cũ» (thiết kế: quá 10 phút). */
export const NGUONG_CU_GIAY = 10 * 60;
/** Giờ phát lệch tương lai quá lề này mới tính là «giờ tương lai» (lề chống lệch đồng hồ). */
const LE_TUONG_LAI_MS = 60 * 1000;

/** Đường tệp quyền: QUYEN_THU_TEP thắng, thiếu thì mặc định. */
export function tepQuyen(env = process.env) {
  return env.QUYEN_THU_TEP || TEP_MAC_DINH;
}

/**
 * Thuần: phân tích nội dung tệp quyền → quyết định cho một nguồn hay một đơn vị.
 * Trả {code, run, ly_do, tuoi_giay} — code 0 được thu, 3 không được thu, 2 không đọc được.
 * (E5 — 13 ca: tệp vắng/JSON hỏng/phiên bản lạ/giờ tương lai/quá hạn là 2; nguồn vắng
 * hay đơn vị vắng là 3.)
 */
export function docQuyen(noiDung, { nguon, donVi, now = Date.now() } = {}) {
  let m;
  try {
    m = JSON.parse(noiDung);
  } catch {
    return { code: 2, run: false, ly_do: "quyen-hong", tuoi_giay: -1 };
  }
  if (!m || typeof m !== "object" || m.schemaVersion !== 1) {
    return { code: 2, run: false, ly_do: "phien-ban-la", tuoi_giay: -1 };
  }
  const luc = Date.parse(m.phat_luc);
  if (!Number.isFinite(luc)) return { code: 2, run: false, ly_do: "quyen-hong", tuoi_giay: -1 };
  if (luc - now > LE_TUONG_LAI_MS) return { code: 2, run: false, ly_do: "gio-tuong-lai", tuoi_giay: -1 };
  const tuoiMs = now - luc;
  if (tuoiMs > HAN_MS) return { code: 2, run: false, ly_do: "quyen-qua-han", tuoi_giay: Math.floor(tuoiMs / 1000) };
  const tuoi_giay = Math.max(0, Math.floor(tuoiMs / 1000));

  // BT12 (2612-17): tệp sai khuôn là KHÔNG ĐỌC ĐƯỢC (mã 2, quyen-hong) — không được
  // lẫn thành «nguồn tạm dừng» (mã 3, thoát 0): bên phát đổi tên một trường thì mọi
  // nguồn ngừng thu mà không ai biết.
  const quyenHong = () => ({ code: 2, run: false, ly_do: "quyen-hong", tuoi_giay: -1 });
  if (!m.nguon || typeof m.nguon !== "object" || Array.isArray(m.nguon)) return quyenHong();
  const n = m.nguon[nguon ?? ""];
  if (n !== undefined && (n === null || typeof n !== "object" || Array.isArray(n))) return quyenHong();
  if (!n || typeof n !== "object") return { code: 3, run: false, ly_do: "nguon-khong-co", tuoi_giay };
  if (typeof n.chay !== "boolean") return quyenHong();
  if (n.don_vi !== undefined && !Array.isArray(n.don_vi)) return quyenHong();
  for (const d of n.don_vi ?? []) {
    if (!d || typeof d !== "object" || typeof d.khoa !== "string" || !d.khoa || typeof d.chay !== "boolean") return quyenHong();
  }
  if (donVi === undefined) {
    return n.chay === true
      ? { code: 0, run: true, ly_do: n.ly_do ?? "", tuoi_giay }
      : { code: 3, run: false, ly_do: n.ly_do ?? "", tuoi_giay };
  }
  const dv = (n.don_vi ?? []).find((d) => d && d.khoa === donVi);
  if (!dv) return { code: 3, run: false, ly_do: "don-vi-khong-co", tuoi_giay };
  return dv.chay === true
    ? { code: 0, run: true, ly_do: dv.ly_do ?? "", tuoi_giay }
    : { code: 3, run: false, ly_do: dv.ly_do ?? "", tuoi_giay };
}

/** Danh sách đơn vị được thu của một nguồn: [{khoa, tham_so}] theo thứ tự trong tệp.
 *  tham_so chỉ giữ ba khóa đã khai (tệp đã sạch — cắt lại để chắc). */
export function donViChay(noiDung, { nguon, now = Date.now() } = {}) {
  const q = docQuyen(noiDung, { nguon, now });
  if (q.code !== 0) return { code: q.code, ly_do: q.ly_do, ds: null };
  const n = (JSON.parse(noiDung).nguon ?? {})[nguon] ?? {};
  const ds = (n.don_vi ?? [])
    .filter((d) => d && d.chay === true)
    .map((d) => ({ khoa: d.khoa, tham_so: cleanThamSo(d.tham_so) }));
  return { code: 0, ly_do: "", ds };
}

function cleanThamSo(ts) {
  const ra = {};
  for (const k of ["cityCode", "region", "region_v2"]) if (ts && ts[k] !== undefined) ra[k] = ts[k];
  return ra;
}

function inMotDong(o) {
  console.log(JSON.stringify(o));
}

function chay() {
  const args = process.argv.slice(2);
  const nguon = args.find((a) => /^S\d\d$/.test(a));
  const viDonVi = args.indexOf("--don-vi");
  const donVi = viDonVi > -1 ? args[viDonVi + 1] : undefined;
  const liet = args.includes("--don-vi-chay");
  if (!nguon || (viDonVi > -1 && !donVi) || (liet && viDonVi > -1)) {
    console.error("dùng: node quyen-thu.mjs <S0x> [--don-vi <khoá>] [--don-vi-chay]");
    process.exit(2);
  }
  const tep = tepQuyen(process.env);
  if (!existsSync(tep)) {
    inMotDong({ code: 2, run: false, ly_do: "quyen-vang", tuoi_giay: -1 });
    process.exit(2);
  }
  let noiDung;
  try {
    noiDung = readFileSync(tep, "utf8");
  } catch {
    inMotDong({ code: 2, run: false, ly_do: "quyen-vang", tuoi_giay: -1 });
    process.exit(2);
  }
  if (liet) {
    const kq = donViChay(noiDung, { nguon });
    if (kq.code !== 0) {
      inMotDong({ code: kq.code, run: false, ly_do: kq.ly_do, tuoi_giay: -1 });
      process.exit(kq.code);
    }
    console.log(JSON.stringify(kq.ds));
    process.exit(0);
  }
  const kq = docQuyen(noiDung, { nguon, donVi });
  if (kq.code === 0 && kq.tuoi_giay >= NGUONG_CU_GIAY) {
    // quá 10 phút: một dòng ra stderr kèm tuổi — không mang khóa đơn vị
    console.error(`quyền cũ ${kq.tuoi_giay}`);
  }
  inMotDong(kq);
  process.exit(kq.code);
}

const LA_SCRIPT =
  process.argv[1] &&
  (() => {
    try {
      return realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
    } catch {
      return false;
    }
  })();
if (LA_SCRIPT) chay();
