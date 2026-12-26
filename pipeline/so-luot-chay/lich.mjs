// lich.mjs — BT6 so-luot-chay-moi-job: tìm log của từng mục qua tệp lịch đang cài, và khớp chữ trong log với khai báo ghi băm.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const DAU_BAM = "sha256:";
const GHIM = Buffer.from("JOB STEP [");

export const bam = (chu) => createHash("sha256").update(chu).digest("hex");
/** Tám ký tự đầu của băm: gọi tên một chữ có thể mang tên nguồn mà không in nó. */
export const bamNgan = (chu) => bam(chu).slice(0, 8);

/** `khai` là chữ thường, hoặc `sha256:<64 hex>` khi chữ thật mang tên nguồn. */
export const khopTen = (chu, khai) => (khai.startsWith(DAU_BAM) ? DAU_BAM + bam(chu) === khai : chu === khai);

/** Đổi bước ghi băm thành tên thật đã thấy trong `thay`; chưa thấy thì giữ băm, không khớp bước nào. */
export const giaiTen = (steps, thay) => steps.map((khai) => thay.find((chu) => khopTen(chu, khai)) ?? khai);

/** Mọi tên tác vụ trong dòng ghim của log, mỗi tên một lần, theo thứ tự xuất hiện. */
export function tenTrongLog(buf) {
  const ten = new Set();
  for (let i = buf.indexOf(GHIM); i !== -1; i = buf.indexOf(GHIM, i + GHIM.length)) {
    const dau = i + GHIM.length;
    const cuoi = buf.indexOf(0x5d, dau); // «]»
    const xuong = buf.indexOf(0x0a, dau);
    if (cuoi !== -1 && (xuong === -1 || cuoi < xuong)) ten.add(buf.toString("utf8", dau, cuoi));
  }
  return [...ten];
}

/** Tên tác vụ ở dòng ghim cuối cùng của log; log không có dòng ghim thì `null`. */
export function tenCuoi(buf) {
  for (let i = buf.lastIndexOf(GHIM); i !== -1; i = i === 0 ? -1 : buf.lastIndexOf(GHIM, i - 1)) {
    const [ten] = tenTrongLog(buf.subarray(i, buf.indexOf(0x0a, i) === -1 ? buf.length : buf.indexOf(0x0a, i)));
    if (ten !== undefined) return ten;
  }
  return null;
}

/** Tên thật của tác vụ khai bằng `khai`, đọc từ dòng ghim; log không có thì `null`. */
export const tenThat = (buf, khai) => tenTrongLog(buf).find((chu) => khopTen(chu, khai)) ?? null;

const o = (xml, khoa) => new RegExp(`<key>${khoa}</key>\\s*<string>([^<]*)</string>`).exec(xml)?.[1].replaceAll("&amp;", "&") ?? null;

/** Lịch `com.oneinvest.*` đang cài ở `dir`. Tệp không đọc được (dạng nhị phân, thiếu nhãn) mang `loi`, không làm hỏng tệp khác. */
export function docLich(dir) {
  let tep;
  try {
    tep = readdirSync(dir);
  } catch (e) {
    if (e.code === "ENOENT") return [];
    throw e;
  }
  return tep.filter((f) => f.startsWith("com.oneinvest.") && f.endsWith(".plist")).sort().map((f) => {
    let label = null;
    let log = null;
    try {
      const xml = readFileSync(path.join(dir, f), "utf8");
      label = o(xml, "Label");
      log = o(xml, "StandardOutPath");
    } catch {
      // Đọc hỏng thì nhãn trống, rơi vào nhánh lỗi bên dưới.
    }
    return label ? { label, log } : { label: null, log: null, loi: `lịch không đọc được: ${bamNgan(f)}` };
  });
}

/** Đường log của một mục: theo lịch đang cài, không có thì theo `log` khai ở mục (tính từ gốc kho), không có nữa thì `null`. */
export function logCua(muc, lich, goc) {
  const cai = muc.label && lich.find((l) => l.label && khopTen(l.label, muc.label));
  return cai?.log ?? (muc.log ? path.join(goc, muc.log) : null);
}
