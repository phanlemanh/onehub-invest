/**
 * nhip-song.mjs — nhịp sống kênh S03 (hồ sơ nhip-song-tach-slo, VH2): kênh còn gửi bản thu không. Khác SLO 72 giờ của freshness.mjs
 * («dữ liệu có cũ không»): 13/11 kênh đứt 34,1 giờ mà SLO vẫn «tươi».
 *
 * Luật (giờ VN = UTC+7 cố định, không đọc múi giờ của máy):
 *   ban ngày 07:00:00–21:59:59: tuổi bản thu mới nhất ≥ 1.800 giây là `dut`;
 *   đêm: tuổi ≥ 10.800 giây là `dut`, TRỪ khi lúc 22:00 gần nhất tuổi đã ≥ 1.800 giây (kênh đứt từ ban ngày): giữ đỏ (`held`, ngưỡng 1.800)
 *   tới khi có bản thu mới. Không nhớ trạng thái: chỉ tính từ `now` và giờ bản thu mới nhất.
 * Bản thu có giờ ở tương lai: tuổi 0, `song` (như L6(a) của scripts/lib/s03-song.sh).
 * Tuổi đọc từ thư mục bản thu như lệnh find của L6(a) (scripts/zalo-watchdog.sh, dòng SONG_MTIME=): mtime lớn nhất của thư mục tên khớp
 * `*__zalo-agent__*`, mọi tầng con, giây nguyên. Hai bản được đo bằng nhau ở scripts/nhip-song.test.mjs (AC-3), không dùng chung tệp vì
 * s03-song.sh thuộc làn thu.
 */
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

export const NGUONG_NGAY = 1_800;
export const NGUONG_DEM = 10_800;
const LECH_VN_MS = 7 * 3_600_000;
const NGAY_MS = 86_400_000;
const KHUON_THU_MUC = "__zalo-agent__";

/** Giờ VN (0–23) của một mốc. */
function gioVn(ms) {
  return new Date(ms + LECH_VN_MS).getUTCHours();
}

/** Mốc 22:00 giờ VN gần nhất không sau `ms`. */
function moc22GanNhat(ms) {
  const dauNgayVn = Math.floor((ms + LECH_VN_MS) / NGAY_MS) * NGAY_MS - LECH_VN_MS;
  const moc = dauNgayVn + 22 * 3_600_000;
  return moc <= ms ? moc : moc - NGAY_MS;
}

/**
 * Xét nhịp sống từ giờ hiện tại và giờ bản thu mới nhất.
 * @param {{ now: Date, moiNhat: Date }} p
 * @returns {{ status: "song"|"dut", ageSeconds: number, thresholdSeconds: number, held: boolean, frame: "day"|"night", last: string }}
 */
export function xetNhip({ now, moiNhat }) {
  const n = now.getTime();
  const m = moiNhat.getTime();
  const tuoi = (ms) => Math.max(0, Math.floor((ms - m) / 1000));
  const ageSeconds = tuoi(n);
  const gio = gioVn(n);
  const frame = gio >= 7 && gio < 22 ? "day" : "night";
  let thresholdSeconds = NGUONG_NGAY;
  let held = false;
  if (frame === "night") {
    const moc22 = moc22GanNhat(n);
    held = m < moc22 && tuoi(moc22) >= NGUONG_NGAY;
    thresholdSeconds = held ? NGUONG_NGAY : NGUONG_DEM;
  }
  return { status: ageSeconds >= thresholdSeconds ? "dut" : "song", ageSeconds, thresholdSeconds, held, frame, last: moiNhat.toISOString() };
}

/** Lỗi đo được gọi tên bằng mã; thông điệp không mang đường dẫn máy (khối facts lên cloud). */
export class LoiNhip extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

/**
 * Giờ bản thu S03 mới nhất trong `thuMuc`: mtime lớn nhất (giây nguyên) của thư mục tên chứa `__zalo-agent__`, ở mọi tầng.
 * Ném LoiNhip `KHONG_CO` (không có thư mục) · `KHONG_DOC` (không đọc được) · `TRONG` (không có bản thu S03 nào).
 * Thư mục con không đọc được thì bỏ qua như `find … 2>/dev/null`.
 */
export function docBanThuMoiNhat(thuMuc) {
  let goc;
  try {
    goc = readdirSync(thuMuc, { withFileTypes: true });
  } catch (e) {
    if (e.code === "ENOENT" || e.code === "ENOTDIR") throw new LoiNhip("KHONG_CO", "không có thư mục bản thu");
    throw new LoiNhip("KHONG_DOC", `không đọc được thư mục bản thu (${e.code ?? "lỗi"})`);
  }
  let max = -1;
  const ngan = [[thuMuc, goc]];
  while (ngan.length > 0) {
    const [dir, muc] = ngan.pop();
    for (const d of muc) {
      if (!d.isDirectory()) continue;
      const p = join(dir, d.name);
      if (d.name.includes(KHUON_THU_MUC)) {
        try {
          const s = Math.floor(statSync(p).mtimeMs / 1000);
          if (s > max) max = s;
        } catch { /* như stat … 2>/dev/null */ }
      }
      try {
        ngan.push([p, readdirSync(p, { withFileTypes: true })]);
      } catch { /* như find … 2>/dev/null */ }
    }
  }
  if (max < 0) throw new LoiNhip("TRONG", "chưa có bản thu S03 nào");
  return new Date(max * 1000);
}

/** Thư mục bản thu: NHIP_SONG_THU_MUC, vắng thì <gốc kho>/collector/snapshots. */
export function thuMucBanThu() {
  return process.env.NHIP_SONG_THU_MUC || join(import.meta.dirname, "../../collector/snapshots");
}

/**
 * Đo nhịp sống S03 lúc `now`: `{ code: "S03", ...xetNhip }`, hoặc `{ code: "S03", status: "khong-do-duoc", reason, error }` khi không đọc
 * được — không bao giờ rơi về `song`.
 */
export function doNhipS03({ now = new Date(), thuMuc = thuMucBanThu() } = {}) {
  try {
    return { code: "S03", ...xetNhip({ now, moiNhat: docBanThuMoiNhat(thuMuc) }) };
  } catch (e) {
    if (!(e instanceof LoiNhip)) throw e;
    return { code: "S03", status: "khong-do-duoc", reason: e.message, error: e.code };
  }
}
