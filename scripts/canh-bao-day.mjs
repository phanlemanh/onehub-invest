#!/usr/bin/env node
// canh-bao-day.mjs — VH1 bộ đẩy cảnh báo tới người (canh-bao-day-toi-nguoi). Chạy mỗi 5′ trên máy thu (lịch là bước
// triển khai VH1b, cần lời riêng của Mạnh). Một lượt: đọc log làn thu (chỉ đọc) → xét bảng điều kiện → sổ việc → soạn
// khuôn đóng → soát tầng A → gửi repository_dispatch tới kho riêng tư.
//
//   node scripts/canh-bao-day.mjs [--thu] [--gio-gia <ISO>] [--goc <dir>] [--home <dir>] [--trang-thai <tệp>] [--kho <o/r>]
//
// Mã thoát: 0 bình thường · 3 soát tầng A chặn (không gửi gì) · 4 gửi hỏng / kho không riêng tư / gh lỗi.
import { closeSync, existsSync, openSync, realpathSync, rmSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { xet } from "./lib/canh-bao/dieu-kien.mjs";
import { NGUON_MAC_DINH, docAiCallsPg, docTinHieu } from "./lib/canh-bao/doc-nguon.mjs";
import { dongGoi, KHO_MAC_DINH, LoiGui, taoBoGui } from "./lib/canh-bao/gui.mjs";
import { soan } from "./lib/canh-bao/soan.mjs";
import { docEntries, soat } from "./lib/canh-bao/soat.mjs";
import { docTrangThai, ghiTrangThai, lapViec } from "./lib/canh-bao/so-viec.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Job bật cảnh báo issue — RỖNG tới khi VH5 dọn báo động giả (sổ quyết định VH1). */
export const JOB_BAT = Object.freeze([]);
const KHOA_CU_PHUT = 15;
/** URL DB của lượt: biến môi trường, vắng thì DB máy thu mặc định — không bao giờ tắt im model-hong. */
export const dbUrlCuaLuot = (env) => env.DATABASE_URL || DB_MAC_DINH;
/** DB máy thu mặc định — cùng giá trị rơi về của scripts/check-freshness.mjs và pipeline/push-ops-facts.mjs (launchd không khai DATABASE_URL). */
export const DB_MAC_DINH = "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

/**
 * Một lượt. Trả `{ma, dong}` — không process.exit, để harness gọi trong tiến trình.
 * @param {object} o
 */
export async function chayLuot(o = {}) {
  const goc = o.goc ?? ROOT;
  const home = o.home ?? os.homedir();
  const bayGio = o.bayGio ?? new Date();
  const tepTrangThai = o.trangThai ?? path.join(goc, "state/canh-bao-day.json");
  const dong = [];
  const tepKhoa = `${tepTrangThai}.lock`;

  // Hai lượt chồng nhau → lượt sau nhường (Review Focus 4). Khoá cũ hơn 15′ là lượt chết — lấy lại.
  if (existsSync(tepKhoa) && Date.now() - statSync(tepKhoa).mtimeMs < KHOA_CU_PHUT * 60000 && !o.boQuaKhoa) {
    return { ma: 0, dong: ["canh-bao: lượt trước còn chạy — bỏ lượt này"] };
  }
  let fd = null;
  try {
    rmSync(tepKhoa, { force: true });
    fd = openSync(tepKhoa, "wx");
  } catch {
    if (!o.boQuaKhoa) return { ma: 0, dong: ["canh-bao: lượt trước còn chạy — bỏ lượt này"] };
  }
  try {
    return await luot({ ...o, goc, home, bayGio, tepTrangThai, dong });
  } finally {
    if (fd !== null) closeSync(fd);
    rmSync(tepKhoa, { force: true });
  }
}

async function luot(o) {
  const { goc, home, bayGio, tepTrangThai, dong, nguon, thu = false, kho = KHO_MAC_DINH, ghBin, tranGiay, docAiCalls, entries, phaThu = null } = o;
  const { trangThai, warn: warnTT } = docTrangThai(tepTrangThai);
  if (warnTT) dong.push(warnTT);

  const boGui = thu ? null : taoBoGui({ kho, ghBin, ...(tranGiay ? { tranGiay } : {}) });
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
  const { tinHieu, vachNuocMoi } = await docTinHieu(n, { bayGio, vachNuoc: trangThai.vach, docAiCalls: doc ?? undefined });
  for (const v of tinHieu.vang) dong.push(`WARN canh-bao: nguồn «${v}» vắng hoặc không đọc được — bỏ qua điều kiện dựa trên nó`);

  const dangMo = new Set([...Object.keys(trangThai.dieuKien), ...issueMo]);
  const { do: doMap, warn, khongXet } = xet(tinHieu, bayGio, { jobBat: JOB_BAT, dangMo, phaThu });
  dong.push(...warn);
  const { viec, trangThaiMoi } = lapViec({ do: doMap, khongXet, trangThaiCu: trangThai.dieuKien, issueMo, bayGio, phaThu });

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
      else if (trangThai.dieuKien[v.khoa]) moi[v.khoa] = trangThai.dieuKien[v.khoa];
    }
  }
  if (!thu) ghiTrangThai(tepTrangThai, { dieuKien: moi, vach: vachNuocMoi });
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
    else throw new Error(`canh-bao-day: tham số lạ ${a}`);
  }
  if (o.bayGio && Number.isNaN(o.bayGio.getTime())) throw new Error("canh-bao-day: --gio-gia không phải ISO");
  // Chiều đỏ của harness chỉ mở khi chạy đồng hồ giả — lượt thật không bao giờ đọc biến này.
  if (o.bayGio && process.env.CANH_BAO_PHA_THU) o.phaThu = process.env.CANH_BAO_PHA_THU;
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
