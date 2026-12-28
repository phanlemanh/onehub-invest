#!/usr/bin/env node
// canh-bao-day.mjs — VH1 bộ đẩy cảnh báo tới người (canh-bao-day-toi-nguoi). Chạy mỗi 5′ trên máy thu (lịch là bước
// triển khai VH1b, cần lời riêng của Mạnh). Một lượt: đọc log làn thu (chỉ đọc) → xét bảng điều kiện → sổ việc → soạn
// khuôn đóng → soát tầng A → gửi repository_dispatch tới kho riêng tư.
//
//   node scripts/canh-bao-day.mjs [--thu] [--gio-gia <ISO>] [--goc <dir>] [--home <dir>] [--trang-thai <tệp>] [--kho <o/r>]
//   VH5: lượt thật (không --gio-gia) xét thêm kết cục job nền qua launchctl và thước «Đồng bộ cloud» (scripts/canh-bao-day/goi-lenh.mjs).
//   node scripts/canh-bao-day.mjs --thu-dien-thoai <mo|nhac|dong> [--kho <o/r>]   (HT111: gửi một cảnh báo thử, gọi điện thoại người nhận)
//   node scripts/canh-bao-day.mjs --kiem-quyen | --kiem-thu-hoi [--kho <o/r>]   (VH17: phép thử quyền token, chạy qua bọc token)
//
// Mã thoát: 0 bình thường · 3 soát tầng A chặn (không gửi gì) · 4 gửi hỏng / kho không riêng tư / kho điều phối bị cấm / gh lỗi ·
// 5 khoá lượt hỏng (vẫn chạy không khoá) hoặc ghi trạng thái hỏng · 6 phép thử quyền lệch hay không kiểm được.
import { realpathSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { taoGoiLenh } from "./canh-bao-day/goi-lenh.mjs";
import { ganCanNguoi } from "./lib/canh-bao/can-nguoi.mjs";
import { KHOA_LUOT_HONG, xet } from "./lib/canh-bao/dieu-kien.mjs";
import { NGUON_MAC_DINH, docAiCallsPg, docAiSpendPg, docTinHieu } from "./lib/canh-bao/doc-nguon.mjs";
import { dongGoi, KHO_MAC_DINH, LoiGui, taoBoGui } from "./lib/canh-bao/gui.mjs";
import { layKhoa, traKhoa } from "./lib/canh-bao/khoa-luot.mjs";
import { KHOA_THU, soan, soanThu } from "./lib/canh-bao/soan.mjs";
import { docEntries, soat } from "./lib/canh-bao/soat.mjs";
import { docTrangThai, ghiTrangThai, lapViec } from "./lib/canh-bao/so-viec.mjs";
import { laKhoaVH5, xetJob } from "./lib/canh-bao/xet-job.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Đường JOB FAIL cũ của VH1: để rỗng. Job nền báo qua launchd theo bảng của VH5 (lib/canh-bao/job.mjs), không qua danh sách này. */
export const JOB_BAT = Object.freeze([]);
/** Mã thoát khi khoá lượt hỏng (lượt vẫn chạy không khoá) hoặc không ghi được trạng thái — VH1c AC-2. */
export const MA_KHOA_HONG = 5;
/** Mã thoát khi phép thử quyền lệch kỳ vọng hay không kiểm được — VH17 AC-3. */
export const MA_KIEM_LECH = 6;

/** VH17: `--kiem-quyen` / `--kiem-thu-hoi`. Không khoá lượt, không đọc nguồn, không ghi trạng thái, không gửi gói canh-bao. */
export function chayKiem(o = {}) {
  const dong = [];
  let boGui;
  try {
    boGui = taoBoGui({ kho: o.kho ?? KHO_MAC_DINH, ghBin: o.ghBin, ...(o.tranGiay ? { tranGiay: o.tranGiay } : {}) });
  } catch (e) {
    if (!(e instanceof LoiGui)) throw e;
    return { ma: 4, dong: [`canh-bao: ${e.message}`] };
  }
  if (o.kiemThuHoi) {
    const r = boGui.kiemThuHoi();
    dong.push(r.dong);
    return { ma: r.dat ? 0 : MA_KIEM_LECH, dong };
  }
  const r = boGui.kiemQuyen();
  for (const k of r.ket) dong.push(k.dong);
  dong.push(r.dat ? "kiem-quyen: ĐẠT" : `kiem-quyen: LỆCH — ${r.ket.filter((k) => !k.dat).map((k) => k.dong.split(" — ").pop()).join("; ")}`);
  return { ma: r.dat ? 0 : MA_KIEM_LECH, dong };
}

/** HT111: `--thu-dien-thoai`. Một gói khoá riêng; không khoá lượt, không đọc nguồn, không đọc hay ghi trạng thái. */
function chayThuDienThoai({ thuDienThoai: viec, thu, kho = KHO_MAC_DINH, ghBin, tranGiay, bayGio = new Date(), entries }) {
  const v = { khoa: KHOA_THU, trang_thai: viec === "dong" ? "hoi" : "do", nguon: null, viec, canNguoi: viec !== "dong", luc: bayGio.toISOString() };
  const goi = dongGoi(v, soanThu(v));
  const { chan } = soat([goi], entries ?? docEntries(ROOT));
  if (chan.length) return { ma: 3, dong: chan.map((c) => `CHẶN [tầng A] ${c.path || "(gói tin)"} ${c.code}`) };
  if (thu) return { ma: 0, dong: [`thu: ${viec} ${KHOA_THU}`] };
  try {
    const boGui = taoBoGui({ kho, ghBin, ...(tranGiay ? { tranGiay } : {}) });
    if (!boGui.kiemRiengTu()) return { ma: 4, dong: [`canh-bao: kho ${kho} KHÔNG riêng tư — từ chối gửi`] };
    boGui.gui(goi);
    return { ma: 0, dong: [`gửi: ${viec} ${KHOA_THU}`] };
  } catch (e) {
    if (!(e instanceof LoiGui)) throw e;
    return { ma: 4, dong: [`canh-bao: LỖI GỬI — ${e.message}`] };
  }
}
const NHUONG = "canh-bao: lượt trước còn chạy — bỏ lượt này";
/** URL DB của lượt: biến môi trường, vắng thì DB máy thu mặc định — không bao giờ tắt im model-hong. */
export const dbUrlCuaLuot = (env) => env.DATABASE_URL || DB_MAC_DINH;
/** DB máy thu mặc định — cùng giá trị rơi về của scripts/check-freshness.mjs và pipeline/push-ops-facts.mjs (launchd không khai DATABASE_URL). */
export const DB_MAC_DINH = "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

/**
 * Một lượt. Trả `{ma, dong}` — không process.exit, để harness gọi trong tiến trình.
 * @param {object} o
 */
export async function chayLuot(o = {}) {
  if (o.kiemQuyen || o.kiemThuHoi) return chayKiem(o);
  if (o.thuDienThoai) return chayThuDienThoai(o);
  const goc = o.goc ?? ROOT;
  const home = o.home ?? os.homedir();
  const bayGio = o.bayGio ?? new Date();
  const tepTrangThai = o.trangThai ?? path.join(goc, "state/canh-bao-day.json");
  const dong = [];
  const tepKhoa = `${tepTrangThai}.lock`;

  // Khoá lượt (VH1c): «đã có lượt khác» (khoá dưới 15′) → nhường như VH1; lỗi khác → chạy không khoá và báo thành điều
  // kiện khoa-luot-hong — dừng lượt là câm đúng lúc máy đang hỏng. Khoá cũ ≥ 15′ chiếm lại qua khoá chiếm (khoa-luot.mjs).
  const k = o.boQuaKhoa ? null : layKhoa(tepKhoa);
  if (k && !k.giu && k.ly_do === "dang-chay") return { ma: 0, dong: [NHUONG] };
  const loiKhoa = k && !k.giu ? k.ma : null;
  if (loiKhoa) dong.push(`canh-bao: LỖI KHOÁ ${loiKhoa} — chạy không khoá`);
  try {
    const r = await luot({ ...o, goc, home, bayGio, tepTrangThai, dong, khoaLuot: { loi: loiKhoa } });
    if (loiKhoa && r.ma === 0) r.ma = MA_KHOA_HONG;
    return r;
  } finally {
    traKhoa(tepKhoa, k);
  }
}

async function luot(o) {
  const { goc, home, bayGio, tepTrangThai, dong, nguon, thu = false, kho = KHO_MAC_DINH, ghBin, tranGiay, docAiCalls, docAiSpend, entries, phaThu = null } = o;
  const { trangThai, warn: warnTT } = docTrangThai(tepTrangThai);
  if (warnTT) dong.push(warnTT);

  let boGui = null;
  if (!thu) {
    try {
      boGui = taoBoGui({ kho, ghBin, ...(tranGiay ? { tranGiay } : {}) });
    } catch (e) {
      if (!(e instanceof LoiGui)) throw e;
      dong.push(`canh-bao: ${e.message}`);
      return { ma: 4, dong };
    }
  }
  // VH17 §2.3: trạng thái ghi cho kho khác (hay ghi trước VH17, khi đã có điều kiện) thì bỏ phần điều kiện — issue cũ nằm ở kho
  // kia, giữ lại thì sự cố đang mở không được gửi lại tới kho mới. Giữ vạch đọc log. Lượt khô không đổi gì.
  if (!thu && trangThai.kho !== kho && (trangThai.kho !== null || Object.keys(trangThai.dieuKien).length)) {
    dong.push(`canh-bao: đổi kho ${trangThai.kho ?? "(chưa ghi)"} → ${kho} — gửi lại mọi điều kiện đang đỏ`);
    trangThai.dieuKien = {};
  }
  let issueMo = new Set();
  if (boGui) {
    try {
      if (!boGui.kiemRiengTu()) {
        dong.push(`canh-bao: kho ${kho} KHÔNG riêng tư — từ chối gửi`);
        return { ma: 4, dong };
      }
      issueMo = boGui.issueMo();
    } catch (e) {
      if (!(e instanceof LoiGui)) throw e;
      dong.push(`canh-bao: LỖI GỬI — ${e.message}`);
      return { ma: 4, dong };
    }
  }

  const n = nguon ?? NGUON_MAC_DINH(goc, home);
  const dbUrl = dbUrlCuaLuot(process.env);
  const doc = docAiCalls === undefined ? () => docAiCallsPg(dbUrl, goc) : docAiCalls;
  // Test tiêm docAiCalls mà không nói gì về tiền thì không đọc DB lần hai.
  const docTien = docAiSpend === undefined && docAiCalls === undefined ? () => docAiSpendPg(dbUrl, goc, bayGio) : docAiSpend;
  const { tinHieu, vachNuocMoi } = await docTinHieu(n, { bayGio, vachNuoc: trangThai.vach, docAiCalls: doc ?? undefined, docAiSpend: docTien ?? undefined });
  tinHieu.khoaLuot = o.khoaLuot ?? { loi: null };
  for (const v of tinHieu.vang) dong.push(`WARN canh-bao: nguồn «${v}» vắng hoặc không đọc được — bỏ qua điều kiện dựa trên nó`);

  const dangMo = new Set([...Object.keys(trangThai.dieuKien), ...issueMo]);
  const { do: doMap, warn, khongXet } = xet(tinHieu, bayGio, { jobBat: JOB_BAT, dangMo, phaThu });
  dong.push(...warn);
  ganCanNguoi(doMap, tinHieu.heartbeat);
  // VH5: kết cục job nền do launchd khởi. Vắng goiLenh (mọi test cũ, lượt đồng hồ giả) thì không đọc job.
  let jobMoi = trangThai.job;
  if (o.goiLenh) {
    // o.bangJob, o.chuaBat: chỗ tiêm của test (nhãn giả thay nhãn mang tên nguồn) — lượt thật không truyền.
    const bang = o.bangJob ? { bang: o.bangJob, chuaBat: o.chuaBat ?? [] } : {};
    const j = xetJob({ goiLenh: o.goiLenh, trangThai: trangThai.job, dangMo, bayGio, thuMucLog: o.thuMucLog ?? path.join(goc, "pipeline/logs"), cloudSyncLog: o.cloudSyncLog, ...bang });
    for (const [khoa, v] of j.do) doMap.set(khoa, v);
    for (const khoa of j.khongXet) khongXet.add(khoa);
    dong.push(...j.warn);
    if (thu) for (const t of j.tomTat) dong.push(`thu: job ${t.ten} — ${t.chu}`);
    jobMoi = j.trangThaiMoi;
  }
  // Lượt lỗi khoá thường không ghi được trạng thái → issue khoa-luot-hong chỉ còn trong issueMo. Gieo nó vào trạng thái
  // cũ để khi khoá lành, luật hồi hai lượt vẫn đóng được (Review Focus 1 của kế hoạch). Chỉ khoá này: mồ côi chung là OOS.
  const cuDieuKien = { ...trangThai.dieuKien };
  if (issueMo.has(KHOA_LUOT_HONG) && !cuDieuKien[KHOA_LUOT_HONG]) {
    const luc = bayGio.toISOString();
    cuDieuKien[KHOA_LUOT_HONG] = { mo: true, moLuc: luc, baoCuoi: luc, hoiLien: 0, nguon: null };
  }
  // VH5: khoá job của bảng chỉ còn trong issueMo (mất tệp trạng thái) — gieo như trên để job hồi thì đóng được.
  if (o.goiLenh) {
    for (const khoa of issueMo) {
      if (!laKhoaVH5(khoa) || cuDieuKien[khoa]) continue;
      const luc = bayGio.toISOString();
      cuDieuKien[khoa] = { mo: true, moLuc: luc, baoCuoi: luc, hoiLien: 0, nguon: null };
    }
  }
  const { viec: viecLap, trangThaiMoi } = lapViec({ do: doMap, khongXet, trangThaiCu: cuDieuKien, issueMo, bayGio, phaThu });
  // HT111: không ghi được trạng thái thì lượt 5 phút nào cũng tưởng mình là lần đầu, và điện thoại rung mãi. Nên ghi thử trước khi
  // nhắc tên; hỏng thì lượt gọi ngay bỏ hẳn, lượt nhắc tới hạn vẫn vào nhưng không gọi tên. Lúc mở issue thì vẫn gọi: chỉ có một lần.
  const nhacNguoi = viecLap.filter((v) => v.canNguoi && v.viec === "nhac");
  let viec = viecLap;
  if (!thu && nhacNguoi.length) {
    try {
      ghiTrangThai(tepTrangThai, { ...trangThai, kho });
    } catch {
      viec = viecLap.flatMap((v) => (!nhacNguoi.includes(v) ? [v] : v.goiNgay ? [] : [{ ...v, canNguoi: false }]));
      for (const v of nhacNguoi) dong.push(`WARN canh-bao: không ghi được trạng thái — chưa gọi người cho ${v.khoa}`);
    }
  }

  const soanViec = o.soanThu ?? soan; // o.soanThu: chỗ tiêm của test AC-5 (nội dung cấy), lượt thật không truyền
  const goi = viec.map((v) => ({ v, goi: dongGoi(v, soanViec(v)) }));
  const { chan } = soat(goi.map((x) => x.goi), entries ?? docEntries(ROOT));
  if (chan.length) {
    for (const c of chan) dong.push(`CHẶN [tầng A] ${c.path || "(gói tin)"} ${c.code}`);
    return { ma: 3, dong };
  }

  const moi = { ...trangThaiMoi };
  let ma = 0;
  for (const { v, goi: g } of goi) {
    if (thu) {
      dong.push(`thu: ${v.viec} ${v.khoa}`);
      continue;
    }
    try {
      boGui.gui(g);
      dong.push(`gửi: ${v.viec} ${v.khoa}`);
    } catch (e) {
      if (!(e instanceof LoiGui)) throw e;
      ma = 4;
      dong.push(`canh-bao: LỖI GỬI ${v.viec} ${v.khoa} — ${e.message}`);
      // Không ghi «đã gửi»: lượt sau làm lại đúng việc này.
      if (v.viec === "mo") delete moi[v.khoa];
      else if (cuDieuKien[v.khoa]) moi[v.khoa] = { ...cuDieuKien[v.khoa], ...(v.goiNgay ? { canNguoi: "chua-goi" } : {}) }; // HT111: giữ dấu cần người dù lượt sau đổi lý do
      else delete moi[v.khoa]; // HT111: lượt gọi ngay khi tệp trạng thái đã mất — giữ dấu thì lượt sau không gọi lại
    }
  }
  if (!thu) {
    try {
      ghiTrangThai(tepTrangThai, { kho, dieuKien: moi, vach: vachNuocMoi, ...(jobMoi ? { job: jobMoi } : {}) });
    } catch (e) {
      // Không để lượt chết vì ngoại lệ sau khi đã gửi (VH1c AC-2): nói ra mã lỗi, mã thoát 5.
      dong.push(`canh-bao: LỖI GHI TRẠNG THÁI ${e?.code ?? "UNKNOWN"}`);
      if (ma === 0) ma = MA_KHOA_HONG;
    }
  }
  return { ma, dong };
}

function thamSo(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--thu") o.thu = true;
    else if (a === "--gio-gia") o.bayGio = new Date(argv[++i]);
    else if (a === "--goc") o.goc = argv[++i];
    else if (a === "--home") o.home = argv[++i];
    else if (a === "--trang-thai") o.trangThai = argv[++i];
    else if (a === "--kho") o.kho = argv[++i];
    else if (a === "--kiem-quyen") o.kiemQuyen = true;
    else if (a === "--kiem-thu-hoi") o.kiemThuHoi = true;
    else if (a === "--thu-dien-thoai") {
      o.thuDienThoai = argv[++i];
      if (!["mo", "nhac", "dong"].includes(o.thuDienThoai)) throw new Error("--thu-dien-thoai nhận mo, nhac hay dong");
    } else throw new Error(`canh-bao-day: tham số lạ ${a}`);
  }
  if (o.bayGio && Number.isNaN(o.bayGio.getTime())) throw new Error("canh-bao-day: --gio-gia không phải ISO");
  // Chiều đỏ của harness chỉ mở khi chạy đồng hồ giả — lượt thật không bao giờ đọc biến này.
  if (o.bayGio && process.env.CANH_BAO_PHA_THU) o.phaThu = process.env.CANH_BAO_PHA_THU;
  // VH5: lượt thật đọc launchd; đồng hồ giả không đi với kết cục thật (mọi test cũ gọi CLI đều truyền --gio-gia).
  if (!o.kiemQuyen && !o.kiemThuHoi && !o.thuDienThoai && !o.bayGio) o.goiLenh = taoGoiLenh();
  return o;
}

// launchd gọi qua symlink ~/dev/one-invest: so bằng realpath (khuôn của entrypoint-symlink.test.mjs), không thì main câm.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { ma, dong } = await chayLuot(thamSo(process.argv.slice(2)));
    for (const l of dong) console.log(l);
    process.exit(ma);
  } catch (e) {
    console.error(`canh-bao-day: ${e.message}`);
    process.exit(4);
  }
}
